
'use strict';
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { authenticate, requireRole, childAccess } = require('./authorization');
const { requiredString, choice, validDateOnly, weekBounds, AREAS } = require('./validation');
const { createSummary } = require('./ai');

const FILE_LIMIT = 5 * 1024 * 1024;
const TYPE_EXT = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp'
};

function detectedMime(buffer) {
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'image/jpeg';
  if (/^GIF8[79]a$/.test(buffer.subarray(0,6).toString('ascii'))) return 'image/gif';
  if (buffer.length >= 12 && buffer.subarray(0,4).toString('ascii') === 'RIFF' && buffer.subarray(8,12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

function requireAdult(req,res,next) {
  return req.user.role === 'child'
    ? res.status(403).json({error: 'Children cannot access observations, documents, statistics or AI summaries'})
    : next();
}

function rowId(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function fileName(header) {
  if (typeof header !== 'string') return null;
  try {
    const name = decodeURIComponent(header);
    if (!name || name.length > 160 || /[\\/\x00-\x1f\x7f]/.test(name) || name === '.' || name === '..') return null;
    return name;
  } catch {
    return null;
  }
}

function listObservations(db, childId, bounds) {
  const params = [childId];
  let where = 'o.child_id = ?';

  if (bounds) {
    where += ' AND o.observed_on >= ? AND o.observed_on < ?';
    params.push(bounds.startDate, bounds.endDate);
  }

  return db.prepare(`SELECT o.id,o.child_id AS childId, o.specialist_user_id AS specialistUserId,
     u.display_name AS specialistName,o.observed_on AS observedOn,o.development_area AS developmentArea,
     o.title,o.notes,o.edited,o.created_at AS createdAt,o.updated_at AS updatedAt
     FROM observations o JOIN users u ON u.id = o.specialist_user_id WHERE ${where}
     ORDER BY o.observed_on DESC,o.id DESC`)
    .all(...params).map(r => ({...r, edited: Boolean(r.edited)}));
}

function listDocuments(db, childId) {
  return db.prepare(`SELECT d.id,d.child_id AS childId,d.uploaded_by_user_id AS uploadedByUserId,
   u.display_name AS uploadedByName,d.original_name AS originalName,d.mime_type AS mimeType,
   d.size_bytes AS sizeBytes,d.uploaded_at AS uploadedAt FROM documents d JOIN users u ON d.uploaded_by_user_id=u.id
   WHERE d.child_id=? ORDER BY d.uploaded_at DESC,d.id DESC`).all(childId);
}

function readDocument(db, id) {
  return db.prepare(`SELECT id,child_id AS childId,stored_name AS storedName,original_name AS originalName,
      mime_type AS mimeType,size_bytes AS sizeBytes FROM documents WHERE id=?`).get(id);
}

function recordsForWeek(db, childId, bounds) {
  const tasks = db.prepare(`SELECT id,title,status,development_area AS area,due_at AS date
    FROM tasks WHERE child_id=? AND due_at>=? AND due_at<? ORDER BY due_at,id`).all(childId,bounds.startDate,bounds.endDate);

  const events = db.prepare(`SELECT id,title,description,starts_at AS date FROM events
    WHERE child_id=? AND starts_at<? AND ends_at>? ORDER BY starts_at,id`).all(childId,bounds.end,bounds.start);

  const observations = listObservations(db,childId,bounds);

  const documents = db.prepare(`SELECT id,original_name AS title,uploaded_at AS date FROM documents
    WHERE child_id=? AND uploaded_at>=? AND uploaded_at<? ORDER BY uploaded_at,id`).all(childId,bounds.start,bounds.end);

  return [
    ...tasks.map(t => ({ type:'task', id:t.id, title:t.title, status:t.status, area:t.area, date:t.date })),
    ...events.map(e => ({ type:'event', id:e.id, title:e.title, date:e.date, description:e.description })),
    ...observations.map(o => ({ type:'observation', id:o.id, title:o.title, date:o.observedOn, area:o.developmentArea, notes:o.notes })),
    ...documents.map(d => ({ type:'document', id:d.id, title:d.title, date:d.date }))
  ];
}

function registerV02Routes(app, db, options = {}) {
  const auth = authenticate(db);
  const read = childAccess(db,'read');
  const write = childAccess(db,'write');
  const uploadDir = path.resolve(options.uploadDir || process.env.UPLOAD_DIR || './data/uploads');

  app.get('/api/children/:childId/observations', auth, requireAdult, read, (req,res) => {
    const bounds = req.query.weekStart ? weekBounds(req.query.weekStart) : null;
    res.json({ observations: listObservations(db,req.child.id,bounds) });
  });

  app.post('/api/children/:childId/observations', auth, requireRole('specialist'), write, (req,res) => {
    const observedOn = validDateOnly(req.body?.observedOn,'observedOn');
    const developmentArea = choice(req.body?.developmentArea,AREAS,'developmentArea');
    const title = requiredString(req.body?.title,'title',120);
    const notes = requiredString(req.body?.notes,'notes',3000);
    const stamp = new Date().toISOString();

    const result = db.prepare(`INSERT INTO observations
      (child_id,specialist_user_id,observed_on,development_area,title,notes,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?)`).run(req.child.id,req.user.id,observedOn,developmentArea,title,notes,stamp,stamp);

    const observation = listObservations(db,req.child.id).find(o => o.id === Number(result.lastInsertRowid));
    res.status(201).json({ observation });
  });

  app.patch('/api/children/:childId/observations/:observationId', auth, requireRole('specialist'), write, (req,res) => {
    const id = rowId(req.params.observationId);

    if (!id) return res.status(404).json({error:'Observation not found'});

    const original = db.prepare('SELECT * FROM observations WHERE id=? AND child_id=?').get(id,req.child.id);

    if (!original) return res.status(404).json({error:'Observation not found'});
    if (original.specialist_user_id !== req.user.id) return res.status(403).json({error:'Only the author may edit this observation'});

    const observedOn = validDateOnly(req.body?.observedOn,'observedOn');
    const developmentArea = choice(req.body?.developmentArea,AREAS,'developmentArea');
    const title = requiredString(req.body?.title,'title',120);
    const notes = requiredString(req.body?.notes,'notes',3000);

    db.prepare(`UPDATE observations SET observed_on=?,development_area=?,title=?,notes=?,
      edited=1,updated_at=? WHERE id=?`).run(observedOn,developmentArea,title,notes,new Date().toISOString(),id);

    res.json({ observation: listObservations(db,req.child.id).find(o=>o.id===id) });
  });

  app.get('/api/children/:childId/documents', auth, requireAdult, read, (req,res) => {
    res.json({documents:listDocuments(db,req.child.id)});
  });

  app.post('/api/children/:childId/documents', auth, requireAdult, write,
    express.raw({type:'application/octet-stream',limit:FILE_LIMIT}), (req,res) => {
      const originalName = fileName(req.get('x-file-name'));

      if (!originalName) return res.status(400).json({error:'Missing or invalid X-File-Name'});
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({error:'An image or PDF file is required'});

      const mimeType = detectedMime(req.body);

      if (!mimeType) return res.status(415).json({error:'Only PDF, PNG, JPEG, GIF and WebP files are supported'});

      const storedName = `${randomUUID()}${TYPE_EXT[mimeType]}`;

      fs.mkdirSync(uploadDir,{recursive:true});

      const filePath = path.join(uploadDir,storedName);
      fs.writeFileSync(filePath,req.body,{flag:'wx'});

      try {
        const result = db.prepare(`INSERT INTO documents
          (child_id,uploaded_by_user_id,original_name,stored_name,mime_type,size_bytes,uploaded_at)
          VALUES (?,?,?,?,?,?,?)`).run(req.child.id,req.user.id,originalName,storedName,mimeType,req.body.length,new Date().toISOString());

        res.status(201).json({document:listDocuments(db,req.child.id).find(x=>x.id===Number(result.lastInsertRowid))});
      } catch (error) {
        fs.rmSync(filePath,{force:true});
        throw error;
      }
    }
  );

  app.get('/api/children/:childId/documents/:documentId/content', auth, requireAdult, read, (req,res) => {
    const id = rowId(req.params.documentId);
    const document = id ? readDocument(db,id) : null;

    if (!document || document.childId !== req.child.id) return res.status(404).json({error:'Document not found'});

    const safePath = path.join(uploadDir,document.storedName);

    if (!fs.existsSync(safePath)) return res.status(404).json({error:'Document file is unavailable'});

    const disposition = req.query.disposition === 'inline' ? 'inline' : 'attachment';
    const normalizedName = document.originalName.replace(/["\\\r\n]/g,'_');

    res.set({
      'Content-Type':document.mimeType,
      'Content-Length':String(document.sizeBytes),
      'Content-Disposition':`${disposition}; filename="${normalizedName.replace(/[^\x20-\x7E]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':'sandbox'
    });

    res.sendFile(safePath);
  });

  app.get('/api/children/:childId/statistics', auth, requireAdult, read, (req,res) => {
    const bounds = weekBounds(req.query.weekStart);

    const counts = db.prepare(`SELECT development_area AS area,COUNT(*) AS total,
      SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed
      FROM tasks WHERE child_id=? AND due_at>=? AND due_at<? GROUP BY development_area`).all(req.child.id,bounds.startDate,bounds.endDate);

    const byArea = AREAS.map(area=>{
      const found = counts.find(row=>row.area===area);
      const total = found?.total || 0;
      const completed = found?.completed || 0;

      return {area,total,completed,rate:total ? Math.round(completed*100/total) : null};
    });

    const total = byArea.reduce((sum,row)=>sum+row.total,0);
    const completed = byArea.reduce((sum,row)=>sum+row.completed,0);

    res.json({
      weekStart:bounds.startDate,
      total,
      completed,
      rate:total ? Math.round(completed*100/total):null,
      byArea
    });
  });

  app.get('/api/children/:childId/ai-summary', auth, requireAdult, read, async (req,res,next) => {
    try {
      const bounds = weekBounds(req.query.weekStart);
      const records = recordsForWeek(db,req.child.id,bounds);
      const answer = await createSummary(req.user.role,bounds.startDate,records);

      // Persist generated summary and authorized source records.
      let summaryId;
      db.exec('BEGIN IMMEDIATE');

      try {
        const result = db.prepare(`INSERT INTO ai_summaries
          (child_id,requested_by_user_id,reader_role,week_start,summary_text,provider_mode,generated_at)
          VALUES (?,?,?,?,?,?,?)`).run(
            req.child.id,
            req.user.id,
            req.user.role,
            bounds.startDate,
            answer.text,
            answer.mode,
            new Date().toISOString()
          );

        summaryId = Number(result.lastInsertRowid);

        const insertSource = db.prepare(
          'INSERT INTO ai_summary_sources (summary_id,record_type,record_id) VALUES (?,?,?)'
        );

        for (const record of records) {
          insertSource.run(summaryId,record.type,record.id);
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      res.set('Cache-Control','no-store');

      res.json({
        summaryId,
        label:'AI-generated',
        weekStart:bounds.startDate,
        readerRole:req.user.role,
        mode:answer.mode,
        summary:answer.text,
        sourceRecords:records.map(({type,id,title,date})=>({type,id,title,date})),
        disclaimer:'Informational recap only. A human makes all decisions; not a diagnosis or treatment suggestion.'
      });

    } catch (error) {
      next(error);
    }
  });

  // Save or update feedback from the parent who requested the summary.
  app.post('/api/ai-summaries/:summaryId/feedback', auth, requireRole('parent'), (req,res) => {
    const id = rowId(req.params.summaryId);

    const summary = id ? db.prepare(`SELECT s.id,s.requested_by_user_id,c.parent_user_id
      FROM ai_summaries s JOIN children c ON c.id=s.child_id
      WHERE s.id=?`).get(id) : null;

    if (!summary) {
      return res.status(404).json({error:'Summary not found'});
    }

    if (summary.requested_by_user_id !== req.user.id || summary.parent_user_id !== req.user.id) {
      return res.status(403).json({
        error:'Only the parent who requested the summary may rate it'
      });
    }

    const rating = choice(req.body?.rating,['helpful','incorrect'],'rating');

    db.prepare(`INSERT INTO ai_feedback (summary_id,user_id,rating,created_at)
      VALUES (?,?,?,?)
      ON CONFLICT(summary_id,user_id) DO UPDATE SET
      rating=excluded.rating,created_at=excluded.created_at`)
      .run(id,req.user.id,rating,new Date().toISOString());

    res.set('Cache-Control','no-store');
    res.json({summaryId:id,rating});
  });
}

module.exports = { registerV02Routes, detectedMime, recordsForWeek };
