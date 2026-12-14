import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { WeeklyStatistics, AISummary } from '../src/components/WeeklyInsights';
import { request } from '../src/lib/api';

vi.mock('../src/lib/api', () => ({ request: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
afterEach(() => cleanup());

describe('M7 weekly statistics display', () => {
  it('shows total completion rate and development-area counts', async () => {
    request.mockResolvedValue({total:3,completed:2,rate:67,byArea:[
      {area:'cognitive',total:1,completed:1,rate:100},
      {area:'social_emotional',total:0,completed:0,rate:null},
      {area:'language',total:2,completed:1,rate:50},
      {area:'motor',total:0,completed:0,rate:null},
      {area:'self_care',total:0,completed:0,rate:null}
    ]});
    render(<WeeklyStatistics childId={1} token="test" weekStart="2026-11-16" />);
    expect(await screen.findByText('67%')).toBeInTheDocument();
    expect(screen.getByText('2 of 3 tasks completed')).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith('/children/1/statistics?weekStart=2026-11-16',{token:'test'});
  });
  it('shows a dash instead of 0% for a week with no tasks', async () => {
    request.mockResolvedValue({total:0,completed:0,rate:null,byArea:[]});
    render(<WeeklyStatistics childId={1} token="test" weekStart="2027-02-01" />);
    expect(await screen.findByText('—')).toBeInTheDocument();
  });
});

describe('M8 sourced AI summaries', () => {
  it('shows AI-generated label, parent role and link to actual source record', async () => {
    request.mockResolvedValue({label:'AI-generated',readerRole:'parent',mode:'mock',summary:'Parent weekly recap.',
      disclaimer:'Human makes decisions.',sourceRecords:[{type:'task',id:5,title:'Read story',date:'2026-11-17'}]});
    render(<AISummary childId={1} token="test" weekStart="2026-11-16" />);
    expect(await screen.findByText('AI-generated')).toBeInTheDocument();
    expect(screen.getByText('Parent weekly recap.')).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'task: Read story'})).toHaveAttribute('href','#task-record-5');
    await waitFor(()=>expect(request).toHaveBeenCalledTimes(1));
  });
});
