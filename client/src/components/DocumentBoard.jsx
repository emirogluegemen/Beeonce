import { useEffect, useState } from 'react';
import { request, uploadFile, readDocument } from '../lib/api';
import { Empty, Notice, Panel } from './Layout';

export function DocumentBoard({childId,token,onChanged=()=>{}}){
  const [documents,setDocuments] = useState([]);
  const [selected,setSelected] = useState(null);
  const [revision,setRevision] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  useEffect(()=>{
    let active=true;setError('');
    request(`/children/${childId}/documents`,{token}).then(data=>{if(active)setDocuments(data.documents);}).catch(err=>{if(active)setError(err.message);});
    return ()=>{active=false;};
  },[childId,token,revision]);
  async function submit(e){
    e.preventDefault();if(!selected)return;const formElement=e.currentTarget;setBusy(true);setError('');setMessage('');
    try {
      await uploadFile(`/children/${childId}/documents`,{token,file:selected});
      setSelected(null);formElement.reset();setMessage('Document uploaded.');setRevision(x=>x+1);onChanged();
    }catch(err){setError(err.message);}finally{setBusy(false);}
  }
  async function retrieve(doc,disposition){
    setError('');
    try {
      const blob = await readDocument(`/children/${childId}/documents/${doc.id}/content?disposition=${disposition}`,token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');link.href=url;
      if(disposition==='attachment')link.download=doc.originalName;
      else link.target='_blank';
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(err){setError(err.message);}
  }
  return <div id="documents"><Panel title="Documents" eyebrow="M6 · PDF and images">
    <Notice>{error}</Notice><Notice type="success">{message}</Notice>
    {documents.length ? <ul className="record-list">{documents.map(doc=><li key={doc.id} id={`document-record-${doc.id}`} className="record-item">
      <div className="record-title"><strong>{doc.originalName}</strong><span className="status-badge">{doc.mimeType}</span></div>
      <small>Uploaded by {doc.uploadedByName} · {new Date(doc.uploadedAt).toLocaleDateString()} · {(doc.sizeBytes/1024).toFixed(1)} KB</small>
      <div className="actions"><button className="button button-quiet" onClick={()=>retrieve(doc,'inline')}>View {doc.originalName}</button>
        <button className="button button-quiet" onClick={()=>retrieve(doc,'attachment')}>Download {doc.originalName}</button></div>
    </li>)}</ul> : <Empty>No documents uploaded for this child.</Empty>}
    <div className="section-divider"><form className="form-stack" aria-label="Upload document" onSubmit={submit}>
      <h3>Upload a document</h3><p className="muted">PDF, JPEG, PNG, GIF or WebP. Maximum 5 MB. Fictional data only.</p>
      <label>Choose document<input type="file" required accept="application/pdf,image/jpeg,image/png,image/gif,image/webp" onChange={e=>setSelected(e.target.files?.[0]||null)}/></label>
      <button className="button button-primary" disabled={busy||!selected}>{busy?'Uploading…':'Upload document'}</button>
    </form></div>
  </Panel></div>;
}
