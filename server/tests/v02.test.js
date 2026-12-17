
'use strict';
process.env.JWT_SECRET = 'test_only_this_secret_is_at_least_32_characters_long';
process.env.AI_MODE = 'mock';

const request = require('supertest');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { initSchema } = require('../src/db');
const { seedDemo } = require('../src/fixtures');
const { createApp } = require('../src/app');
const { detectedMime, recordsForWeek } = require('../src/v02-routes');
const { mockSummary, ROLE_PROMPTS } = require('../src/ai');

let db, app, dir;
const week = '2026-11-16';
const url = '/api/children/1';
const pdf = Buffer.from('%PDF-1.4\n1 0 obj <</Type/Catalog>> endobj\n%%EOF');
const png = Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0,0]);

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function login(email){
  const response = await request(app).post('/api/auth/login')
    .send({email,password:'Demo1234!'});

  expect(response.status).toBe(200);
  return response.body.token;
}

async function postFile(token, name='report.pdf', content=pdf){
  return request(app).post(`${url}/documents`).set(auth(token))
    .set('Content-Type','application/octet-stream')
    .set('X-File-Name',encodeURIComponent(name)).send(content);
}

beforeEach(()=>{
  dir=fs.mkdtempSync(path.join(os.tmpdir(),'seng383-v02-'));
  db=new DatabaseSync(':memory:');
  initSchema(db);
  seedDemo(db,new Date('2026-11-18T08:00:00Z'));
  app=createApp(db,{uploadDir:dir});
});

afterEach(()=>{
  db.close();
  fs.rmSync(dir,{recursive:true,force:true});
});

// M5 – Specialist observations
describe('M5 dated observations and author-controlled editing',()=>{

  const body={
    observedOn:'2026-11-17',
    developmentArea:'motor',
    title:'Coordination practice',
    notes:'Used paper shapes during an activity.'
  };

  test('linked specialist creates and edits, parent sees edited flag and child cannot see entries',async()=>{
    const teacher=await login('teacher@demo.test');
    const parent=await login('parent@demo.test');
    const child=await login('child@demo.test');

    const created=await request(app).post(`${url}/observations`)
      .set(auth(teacher)).send(body);

    expect(created.status).toBe(201);
    expect(created.body.observation.edited).toBe(false);

    const id=created.body.observation.id;

    const edited=await request(app).patch(`${url}/observations/${id}`)
      .set(auth(teacher))
      .send({...body,notes:'Revised notes for the same fictional session.'});

    expect(edited.status).toBe(200);
    expect(edited.body.observation.edited).toBe(true);

    const parentList=await request(app).get(`${url}/observations?weekStart=${week}`)
      .set(auth(parent));

    expect(parentList.status).toBe(200);
    expect(parentList.body.observations.find(o=>o.id===id))
      .toMatchObject({edited:true,notes:'Revised notes for the same fictional session.'});

    expect((await request(app).get(`${url}/observations`).set(auth(child))).status).toBe(403);
    expect((await request(app).post(`${url}/observations`).set(auth(child)).send(body)).status).toBe(403);
    expect((await request(app).post(`${url}/observations`).set(auth(parent)).send(body)).status).toBe(403);
  });

  test('unlinked and unrelated users cannot read or edit any observations',async()=>{
    const teacher=await login('teacher@demo.test');
    const doctor=await login('doctor@demo.test');
    const other=await login('otherparent@demo.test');

    expect((await request(app).get(`${url}/observations`).set(auth(doctor))).status).toBe(403);
    expect((await request(app).get(`${url}/observations`).set(auth(other))).status).toBe(403);

    const created=await request(app).post(`${url}/observations`)
      .set(auth(teacher)).send(body);

    expect((await request(app).patch(`${url}/observations/${created.body.observation.id}`)
      .set(auth(doctor)).send(body)).status).toBe(403);

    const parent=await login('parent@demo.test');

    await request(app).post(`${url}/specialists`)
      .set(auth(parent))
      .send({email:'doctor@demo.test',specialistType:'doctor'});

    expect((await request(app).patch(`${url}/observations/${created.body.observation.id}`)
      .set(auth(doctor)).send(body)).status).toBe(403);

    await request(app).delete(`${url}/specialists/3`).set(auth(parent));

    expect((await request(app).get(`${url}/observations`).set(auth(teacher))).status).toBe(403);
  });

  test('invalid entries and updates are rejected',async()=>{
    const teacher=await login('teacher@demo.test');

    expect((await request(app).post(`${url}/observations`)
      .set(auth(teacher)).send({...body,observedOn:'not-a-date'})).status).toBe(400);

    expect((await request(app).post(`${url}/observations`)
      .set(auth(teacher)).send({...body,developmentArea:'invalid'})).status).toBe(400);

    expect((await request(app).post(`${url}/observations`)
      .set(auth(teacher)).send({...body,notes:'  '})).status).toBe(400);

    expect((await request(app).patch(`${url}/observations/999`)
      .set(auth(teacher)).send(body)).status).toBe(404);
  });
});

// M6 – Documents
describe('M6 private document upload, download, and validation',()=>{

  test('parent uploads PDF; linked specialist downloads; child and unlinked users are denied',async()=>{
    const parent=await login('parent@demo.test');
    const teacher=await login('teacher@demo.test');
    const child=await login('child@demo.test');
    const doctor=await login('doctor@demo.test');

    const uploaded=await postFile(parent,'weekly report.pdf');

    expect(uploaded.status).toBe(201);
    expect(uploaded.body.document.mimeType).toBe('application/pdf');

    const id=uploaded.body.document.id;

    const listing=await request(app).get(`${url}/documents`).set(auth(teacher));

    expect(listing.status).toBe(200);
    expect(listing.body.documents.some(doc=>doc.id===id)).toBe(true);

    const content=await request(app)
      .get(`${url}/documents/${id}/content?disposition=inline`)
      .set(auth(teacher));

    expect(content.status).toBe(200);
    expect(content.headers['content-type']).toMatch(/pdf/);
    expect(content.headers['content-disposition']).toMatch(/inline/);

    expect((await request(app).get(`${url}/documents`).set(auth(child))).status).toBe(403);

    expect((await request(app).get(`${url}/documents/${id}/content`)
      .set(auth(child))).status).toBe(403);

    expect((await request(app).get(`${url}/documents/${id}/content`)
      .set(auth(doctor))).status).toBe(403);

    await request(app).delete(`${url}/specialists/3`).set(auth(parent));

    expect((await request(app).get(`${url}/documents/${id}/content`)
      .set(auth(teacher))).status).toBe(403);
  });

  test('accepts an image and blocks non-image, invalid filename, empty, oversized uploads',async()=>{
    const parent=await login('parent@demo.test');

    expect((await postFile(parent,'drawing.png',png)).status).toBe(201);
    expect((await postFile(parent,'bad.txt',Buffer.from('not an image'))).status).toBe(415);
    expect((await postFile(parent,'../outside.pdf',pdf)).status).toBe(400);
    expect((await postFile(parent,'empty.pdf',Buffer.alloc(0))).status).toBe(400);

    expect((await postFile(parent,'big.pdf',
      Buffer.concat([pdf,Buffer.alloc(5*1024*1024)]))).status).toBe(413);

    expect((await request(app).get(`${url}/documents/999/content`)
      .set(auth(parent))).status).toBe(404);
  });

  test('bytes are identified by magic signatures, not client filename',()=>{
    expect(detectedMime(pdf)).toBe('application/pdf');
    expect(detectedMime(png)).toBe('image/png');
    expect(detectedMime(Buffer.from([255,216,255,0]))).toBe('image/jpeg');
    expect(detectedMime(Buffer.from('GIF89a'))).toBe('image/gif');
    expect(detectedMime(Buffer.from('RIFFxxxxWEBP'))).toBe('image/webp');
    expect(detectedMime(Buffer.from('not supported'))).toBeNull();
  });
});

// M7 – Weekly Statistics
describe('M7 selected-week completion rates',()=>{

  test('overall rate and five development areas are calculated from tasks due that week',async()=>{
    const parent=await login('parent@demo.test');
    const child=await login('child@demo.test');

    const result=await request(app)
      .get(`${url}/statistics?weekStart=${week}`).set(auth(parent));

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({total:3,completed:1,rate:33});
    expect(result.body.byArea).toHaveLength(5);

    expect(result.body.byArea.find(r=>r.area==='self_care'))
      .toMatchObject({total:1,completed:1,rate:100});

    expect(result.body.byArea.find(r=>r.area==='cognitive'))
      .toMatchObject({total:0,rate:null});

    expect((await request(app).get(`${url}/statistics?weekStart=${week}`)
      .set(auth(child))).status).toBe(403);

    const tasks=await request(app).get(`${url}/tasks`).set(auth(child));
    const incomplete=tasks.body.tasks.find(t=>t.status==='pending');

    await request(app).patch(`/api/tasks/${incomplete.id}/completion`)
      .set(auth(child)).send({completed:true});

    const after=await request(app)
      .get(`${url}/statistics?weekStart=${week}`).set(auth(parent));

    expect(after.body.rate).toBe(67);
  });

  test('empty week produces null rather than misleading 0%; invalid week denied',async()=>{
    const parent=await login('parent@demo.test');

    const result=await request(app)
      .get(`${url}/statistics?weekStart=2027-02-01`).set(auth(parent));

    expect(result.body).toMatchObject({total:0,completed:0,rate:null});

    expect((await request(app).get(`${url}/statistics?weekStart=2026-11-17`)
      .set(auth(parent))).status).toBe(400);

    expect((await request(app).get(`${url}/statistics`)
      .set(auth(parent))).status).toBe(400);
  });
});

// M8 – Role-based AI Summary
describe('M8 role-specific AI summary with verified record provenance',()=>{

  test('parent and specialist see different mock summaries, source records, clear label',async()=>{
    const parent=await login('parent@demo.test');
    const teacher=await login('teacher@demo.test');
    const child=await login('child@demo.test');

    const a=await request(app).get(`${url}/ai-summary?weekStart=${week}`).set(auth(parent));
    const b=await request(app).get(`${url}/ai-summary?weekStart=${week}`).set(auth(teacher));

    expect(a.status).toBe(200);
    expect(b.status).toBe(200);

    expect(a.body).toMatchObject({label:'AI-generated',readerRole:'parent',mode:'mock'});
    expect(a.body.summary).toMatch(/Parent weekly recap/);
    expect(b.body.summary).toMatch(/Specialist weekly recap/);
    expect(a.body.sourceRecords.some(s=>s.type==='observation')).toBe(true);
    expect(a.body.sourceRecords.some(s=>s.type==='task')).toBe(true);
    expect(a.body.sourceRecords.some(s=>s.type==='event')).toBe(true);
    expect(a.body.disclaimer).toMatch(/human/);

    expect((await request(app).get(`${url}/ai-summary?weekStart=${week}`)
      .set(auth(child))).status).toBe(403);
  });

  test('permission check applies to AI source records after unlink; nobody sees another family',async()=>{
    const parent=await login('parent@demo.test');
    const teacher=await login('teacher@demo.test');
    const other=await login('otherparent@demo.test');

    expect((await request(app).get(`${url}/ai-summary?weekStart=${week}`)
      .set(auth(other))).status).toBe(403);

    expect((await request(app).get('/api/children/2/ai-summary?weekStart='+week)
      .set(auth(teacher))).status).toBe(403);

    await request(app).delete(`${url}/specialists/3`).set(auth(parent));

    expect((await request(app).get(`${url}/ai-summary?weekStart=${week}`)
      .set(auth(teacher))).status).toBe(403);
  });

  test('helper produces only approved source types and deterministic mock; role prompts differ',()=>{
    const bounds={
      start:'2026-11-16T00:00:00.000Z',
      end:'2026-11-23T00:00:00.000Z',
      startDate:week,
      endDate:'2026-11-23'
    };

    const sources=recordsForWeek(db,1,bounds);

    expect(sources.some(x=>x.type==='observation')).toBe(true);
    expect(sources.every(x=>['task','event','observation','document'].includes(x.type))).toBe(true);
    expect(mockSummary('parent',sources,week)).not.toBe(mockSummary('specialist',sources,week));
    expect(ROLE_PROMPTS.parent).not.toBe(ROLE_PROMPTS.specialist);
  });
});

// M8-06 – Parent feedback functionality
describe('M8-06 parent feedback',()=>{

  test('parent rates a persisted summary and can revise the rating',async()=>{
    const parent=await login('parent@demo.test');

    const summary=await request(app)
      .get(`${url}/ai-summary?weekStart=${week}`)
      .set(auth(parent));

    expect(summary.status).toBe(200);

    const id=summary.body.summaryId;

    expect(
      db.prepare('SELECT summary_text FROM ai_summaries WHERE id=?')
        .get(id).summary_text
    ).toBe(summary.body.summary);

    expect(
      db.prepare('SELECT COUNT(*) AS count FROM ai_summary_sources WHERE summary_id=?')
        .get(id).count
    ).toBe(summary.body.sourceRecords.length);

    const endpoint=`/api/ai-summaries/${id}/feedback`;

    const helpful=await request(app).post(endpoint)
      .set(auth(parent)).send({rating:'helpful'});

    expect(helpful.status).toBe(200);
    expect(helpful.body).toEqual({summaryId:id,rating:'helpful'});

    const incorrect=await request(app).post(endpoint)
      .set(auth(parent)).send({rating:'incorrect'});

    expect(incorrect.status).toBe(200);

    expect(
      db.prepare('SELECT rating FROM ai_feedback WHERE summary_id=?').all(id)
    ).toEqual([{rating:'incorrect'}]);
  });

  test('rejects unauthorized users, invalid ratings and nonexistent summaries',async()=>{
    const parent=await login('parent@demo.test');
    const other=await login('otherparent@demo.test');
    const teacher=await login('teacher@demo.test');
    const child=await login('child@demo.test');

    const summary=await request(app)
      .get(`${url}/ai-summary?weekStart=${week}`).set(auth(parent));

    const endpoint=`/api/ai-summaries/${summary.body.summaryId}/feedback`;

    expect((await request(app).post(endpoint)
      .send({rating:'helpful'})).status).toBe(401);

    for(const token of [other,teacher,child]){
      expect((await request(app).post(endpoint)
        .set(auth(token)).send({rating:'helpful'})).status).toBe(403);
    }

    expect((await request(app).post(endpoint)
      .set(auth(parent)).send({rating:'invalid'})).status).toBe(400);

    expect((await request(app).post('/api/ai-summaries/99999/feedback')
      .set(auth(parent)).send({rating:'helpful'})).status).toBe(404);

    expect(
      db.prepare('SELECT COUNT(*) AS count FROM ai_feedback').get().count
    ).toBe(0);
  });
});
