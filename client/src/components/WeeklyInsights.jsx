
import { useEffect, useState } from 'react';
import { request } from '../lib/api';
import { DEVELOPMENT_AREAS } from '../lib/dates';
import { Notice, Panel } from './Layout';

export function WeeklyStatistics({childId,token,weekStart,revision=0}){
  const [stats,setStats] = useState(null);
  const [error,setError] = useState('');

  useEffect(()=>{
    let active=true;
    setStats(null);
    setError('');

    request(`/children/${childId}/statistics?weekStart=${weekStart}`,{token})
      .then(data=>{if(active)setStats(data);})
      .catch(err=>{if(active)setError(err.message);});

    return ()=>{active=false;};
  },[childId,token,weekStart,revision]);

  return <div id="statistics">
    <Panel title="Weekly statistics" eyebrow="M7 · Tasks due in the selected week">
      <Notice>{error}</Notice>
      {stats && <>
        <div className="stat-highlight">
          <strong>{stats.rate===null?'—':`${stats.rate}%`}</strong>
          <span>{stats.completed} of {stats.total} tasks completed</span>
        </div>

        <ul className="stats-list">
          {stats.byArea.map(row=><li key={row.area}>
            <span>{DEVELOPMENT_AREAS[row.area]}</span>
            <span>{row.completed}/{row.total} · {row.rate===null?'—':`${row.rate}%`}</span>
            <progress value={row.completed} max={row.total||1}
              aria-label={`${DEVELOPMENT_AREAS[row.area]} completion`}/>
          </li>)}
        </ul>

        <small className="muted">
          Rate = completed tasks ÷ all tasks due in the week. — means no tasks in that area.
        </small>
      </>}
    </Panel>
  </div>;
}

function SummaryFeedback({summaryId,token}){
  const [rating,setRating] = useState(null);
  const [pending,setPending] = useState(false);
  const [error,setError] = useState('');

  async function submit(value){
    setPending(true);
    setError('');

    try {
      const result = await request(`/ai-summaries/${summaryId}/feedback`,{
        token,
        method:'POST',
        body:{rating:value}
      });
      setRating(result.rating);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return <div className="section-divider">
    <h3>Was this summary helpful?</h3>
    <Notice>{error}</Notice>

    <div className="form-grid" aria-label="AI summary feedback">
      <button type="button"
        className="button button-secondary"
        disabled={pending}
        aria-pressed={rating==='helpful'}
        onClick={()=>submit('helpful')}>
        Helpful
      </button>

      <button type="button"
        className="button button-quiet"
        disabled={pending}
        aria-pressed={rating==='incorrect'}
        onClick={()=>submit('incorrect')}>
        Incorrect
      </button>
    </div>

    <Notice type="success">
      {rating ? `Feedback saved: ${rating}.` : ''}
    </Notice>
  </div>;
}

export function AISummary({childId,token,weekStart,revision=0}){
  const [summary,setSummary] = useState(null);
  const [error,setError] = useState('');
  const [refreshCount,setRefreshCount] = useState(0);

  useEffect(()=>{
    let active=true;
    setSummary(null);
    setError('');

    request(`/children/${childId}/ai-summary?weekStart=${weekStart}`,{token})
      .then(data=>{if(active)setSummary(data);})
      .catch(err=>{if(active)setError(err.message);});

    return ()=>{active=false;};
  },[childId,token,weekStart,revision,refreshCount]);

  return <div id="ai-summary">
    <Panel title="Weekly AI summary"
      eyebrow="M8 · Parent / specialist tailored summary"
      right={
        <button className="button button-quiet"
          onClick={()=>setRefreshCount(x=>x+1)}>
          Refresh summary
        </button>
      }>

      <Notice>{error}</Notice>

      {summary ? <>
        <span className="ai-tag">{summary.label}</span>
        <span className="muted">
          · {summary.mode==='mock'?'Mock mode':'Gemini'} · {summary.readerRole} view
        </span>

        <p className="summary-text">{summary.summary}</p>
        <small className="muted">{summary.disclaimer}</small>

        <h3 className="source-heading">
          Source records ({summary.sourceRecords.length})
        </h3>

        {summary.sourceRecords.length ?
          <ul className="source-list">
            {summary.sourceRecords.map(source=>
              <li key={`${source.type}-${source.id}`}>
                <a href={`#${source.type}-record-${source.id}`}>
                  {source.type}: {source.title}
                </a>
                {' '}
                <small>{source.date?.slice(0,10)}</small>
              </li>
            )}
          </ul> :
          <p className="muted">There are no records for this week.</p>
        }

        {summary.readerRole==='parent' && summary.summaryId &&
          <SummaryFeedback
            key={summary.summaryId}
            summaryId={summary.summaryId}
            token={token}
          />
        }

      </> : !error && <p className="muted">Generating the weekly summary…</p>}

    </Panel>
  </div>;
}
