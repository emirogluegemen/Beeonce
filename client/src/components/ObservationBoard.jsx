import { useEffect, useState } from 'react';
import { request } from '../lib/api';
import { useAuth } from '../lib/auth';
import { dateLocal, DEVELOPMENT_AREAS } from '../lib/dates';
import { Empty, Notice, Panel } from './Layout';

const empty = () => ({observedOn:dateLocal(),developmentArea:'language',title:'',notes:''});
export function ObservationBoard({childId,token,weekStart,role,onChanged=()=>{}}) {
  const { user } = useAuth();
  const [observations,setObservations] = useState([]);
  const [form,setForm] = useState(empty);
  const [editing,setEditing] = useState(null);
  const [revision,setRevision] = useState(0);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    let active=true; setError('');
    request(`/children/${childId}/observations?weekStart=${weekStart}`,{token})
      .then(data=>{if(active)setObservations(data.observations);})
      .catch(err=>{if(active)setError(err.message);});
    return ()=>{active=false;};
  },[childId,token,weekStart,revision]);
  function update(field,value){setForm(old=>({...old,[field]:value}));}
  function edit(item){ setEditing(item.id);setForm({observedOn:item.observedOn,developmentArea:item.developmentArea,title:item.title,notes:item.notes});setMessage(''); }
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');setMessage('');
    try {
      await request(editing ? `/children/${childId}/observations/${editing}` : `/children/${childId}/observations`,{
        token,method:editing?'PATCH':'POST',body:form
      });
      setEditing(null);setForm(empty());setMessage('Observation saved.');setRevision(x=>x+1);onChanged();
    } catch(err){setError(err.message);} finally{setBusy(false);}
  }
  return <div id="observations"><Panel title="Specialist observations" eyebrow="M5 · Dated entries and edited flag">
    <Notice>{error}</Notice><Notice type="success">{message}</Notice>
    {observations.length ? <ul className="record-list">{observations.map(item=><li key={item.id} id={`observation-record-${item.id}`} className="record-item">
      <div className="record-title"><strong>{item.title}</strong>{item.edited && <span className="status-badge">Edited</span>}</div>
      <small>{item.observedOn} · {DEVELOPMENT_AREAS[item.developmentArea]} · {item.specialistName}</small>
      <p className="record-notes">{item.notes}</p>
      {role==='specialist' && item.specialistUserId===user.id && <button className="button button-quiet" onClick={()=>edit(item)}>Edit observation: {item.title}</button>}
    </li>)}</ul> : <Empty>No specialist observations in the selected week.</Empty>}
    {role==='specialist' && <div className="section-divider"><form className="form-stack" aria-label="Specialist observation form" onSubmit={submit}>
      <h3>{editing?'Edit observation':'Add observation'}</h3>
      <div className="form-grid"><label>Observation date<input required type="date" value={form.observedOn} onChange={e=>update('observedOn',e.target.value)}/></label>
      <label>Observation area<select value={form.developmentArea} onChange={e=>update('developmentArea',e.target.value)}>{Object.entries(DEVELOPMENT_AREAS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
      <label>Observation title<input required maxLength={120} value={form.title} onChange={e=>update('title',e.target.value)}/></label>
      <label>Observation notes<textarea required maxLength={3000} rows={3} value={form.notes} onChange={e=>update('notes',e.target.value)}/></label>
      <div className="actions"><button className="button button-primary" disabled={busy}>{busy?'Saving…':editing?'Save observation changes':'Add observation'}</button>
        {editing && <button className="button button-secondary" type="button" onClick={()=>{setEditing(null);setForm(empty());}}>Cancel edit</button>}</div>
    </form></div>}
  </Panel></div>;
}
