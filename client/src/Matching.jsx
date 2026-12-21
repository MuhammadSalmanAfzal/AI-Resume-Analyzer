import { useState } from 'react';
import { useApi, Alert, Bar, Card, Chips } from './ui';

const Ring = ({ value, big }) => (
  <div className={'ring' + (big ? ' big' : '')} style={{ '--v': value, '--c': value >= 70 ? 'var(--green)' : value >= 40 ? '#e39a2d' : 'var(--red)' }}><b>{value}%</b></div>
);

export function Jobs() {
  const logged = !!localStorage.getItem('token');
  const [jobs, , error] = useApi(logged ? '/matches' : '/jobs');
  const [f, setF] = useState({ q: '', category: '', skill: '' }), [open, setOpen] = useState();
  if (!jobs) return <p className="container my-4">{error || 'Loading...'}</p>;
  const list = jobs.filter((j) => `${j.title} ${j.company}`.toLowerCase().includes(f.q.toLowerCase())
    && (!f.category || j.category === f.category) && (!f.skill || j.skills.includes(f.skill)));
  const select = (key, label, values) => <div className="col-md-3">
    <select className="form-select" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
      <option value="">{label}</option>{[...new Set(values)].sort().map((v) => <option key={v}>{v}</option>)}
    </select></div>;
  return (
    <div className="container my-4">
      <div className="row g-2 mb-3">
        <div className="col-md-6"><input className="form-control" placeholder="Search title or company" onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        {select('category', 'All categories', jobs.map((j) => j.category))}
        {select('skill', 'All skills', jobs.flatMap((j) => j.skills))}
      </div>
      <p className="text-muted">{list.length} jobs found</p>
      <div className="row">{list.map((j) => <div className="col-md-6 col-lg-4" key={j.id}>
        <Card>
          <div className="d-flex justify-content-between gap-3 mb-3">
            <div><h5 className="mb-1">{j.title}</h5><div className="text-muted">{j.company}, {j.city}</div></div>
            {logged && <Ring value={j.score} />}
          </div>
          <div className="mb-2"><Chips list={j.skills} /></div>
          {open === j.id && <div><p>{j.description}</p>{logged && <><p>Matched: <Chips list={j.matched} type="ok" /></p><p>Missing: <Chips list={j.missing} type="miss" /></p></>}</div>}
          <button className="btn btn-sm btn-primary" onClick={() => setOpen(open === j.id ? null : j.id)}>{open === j.id ? 'Hide details' : 'View details'}</button>
        </Card></div>)}</div>
    </div>
  );
}

export function Dashboard() {
  const [jobs, , error] = useApi('/matches');
  const [user] = useApi('/profile');
  const [resume] = useApi('/resume');
  if (!jobs || !user || resume === undefined) return <p className="container my-4">{error || 'Loading...'}</p>;
  const top = jobs.slice(0, 5);
  const overall = Math.round(top.reduce((s, j) => s + j.score, 0) / (top.length || 1));
  const have = [...new Set([...user.skills, ...(resume?.skills || [])])];
  const gap = {};
  jobs.forEach((j) => j.missing.forEach((s) => (gap[s] = (gap[s] || 0) + 1)));
  const missing = Object.entries(gap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const stats = [['Your skills', have.length], ['Jobs compared', jobs.length], ['Strong matches (70% or more)', jobs.filter((j) => j.score >= 70).length]];
  const best = top[0];
  const advice = [
    ...(best?.missing.length ? [`To raise your match for ${best.title} (${best.score}%), learn: ${best.missing.join(', ')}.`] : []),
    ...(resume?.tips || []),
  ];
  return (
    <div className="container my-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div><h3 className="mb-0">Summary report for {user.name}</h3><span className="text-muted">{new Date().toLocaleDateString()}</span></div>
        <button className="btn btn-outline-primary no-print" onClick={() => print()}>Print or save as PDF</button>
      </div>
      {!resume && <Alert text="Upload a resume to get a more accurate score." />}
      <div className="row">{stats.map(([t, n]) => <div className="col-md-4" key={t}><Card><div className="stat">{n}</div><div className="text-muted">{t}</div></Card></div>)}</div>
      <div className="row">
        <div className="col-lg-4"><Card title="Overall match, top 5 jobs"><div className="mx-auto my-2"><Ring value={overall} big /></div></Card></div>
        <div className="col-lg-8"><Card title="Recommended jobs">{top.map((j) => <div key={j.id} className="mb-3"><div className="d-flex justify-content-between"><span><b>{j.title}</b> <span className="text-muted">at {j.company}</span></span><b>{j.score}%</b></div><Bar value={j.score} /></div>)}</Card></div>
      </div>
      <div className="row">
        <div className="col-lg-6"><Card title="Your skills"><div><Chips list={have} type="ok" /></div></Card></div>
        <div className="col-lg-6"><Card title="Skills to learn next"><div><Chips list={missing.map(([s, n]) => `${s} (${n} jobs)`)} type="miss" /></div></Card></div>
      </div>
      <Card title="Suggestions"><ul className="mb-0">{(advice.length ? advice : [resume ? 'Your resume covers the basics.' : 'No resume uploaded yet.']).map((t) => <li key={t}>{t}</li>)}</ul></Card>
    </div>
  );
}