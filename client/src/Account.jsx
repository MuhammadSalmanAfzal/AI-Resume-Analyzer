import { useEffect, useState } from 'react';
import { api, useApi, Alert, Card, Chips, API_BASE } from './ui';

function History({ type, title, labels, items, reload, setMsg }) {
  const empty = { a: '', b: '', c: '' }, [f, setF] = useState(empty);
  const run = (p) => p.then(() => { setF(empty); setMsg(''); reload(); }).catch((e) => setMsg(e.message));
  return (
    <Card title={title}>
      {items.map((x) => <div key={x.id} className="border rounded p-2 mb-2 d-flex justify-content-between">
        <span><b>{x.a}</b><br />{x.b}, {x.c}</span>
        <span><button className="btn btn-sm btn-outline-primary me-1" onClick={() => setF(x)}>Edit</button>
          <button className="btn btn-sm btn-outline-danger" onClick={() => run(api(`/${type}/${x.id}`, 'DELETE'))}>Delete</button></span>
      </div>)}
      {['a', 'b', 'c'].map((k, i) => <input key={k} className="form-control mb-2" placeholder={labels[i]} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
      <button className="btn btn-primary" onClick={() => run(api(f.id ? `/${type}/${f.id}` : `/${type}`, f.id ? 'PUT' : 'POST', f))}>{f.id ? 'Update' : 'Add'}</button>
    </Card>
  );
}

export function Profile() {
  const [data, reload, error] = useApi('/profile');
  const [f, setF] = useState(), [skill, setSkill] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { if (data && !f) setF(data); }, [data]);
  if (!f) return <p className="container my-4">{error || 'Loading...'}</p>;
  const save = (next) => api('/profile', 'PUT', next).then(() => { setF(next); setMsg('Profile saved.'); }).catch((e) => setMsg(e.message));
  const add = () => { const s = skill.trim().toLowerCase(); if (s && !f.skills.includes(s)) save({ ...f, skills: [...f.skills, s] }); setSkill(''); };
  const shared = { reload, setMsg };
  return (
    <div className="container my-4"><Alert text={msg} /><div className="row">
      <div className="col-lg-6">
        <Card title="Basic information">
          <p className="text-muted">{f.email}</p>
          {['name', 'phone', 'bio'].map((k) => <input key={k} className="form-control mb-2" placeholder={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
          <button className="btn btn-primary" onClick={() => save(f)}>Save profile</button>
        </Card>
        <Card title="Skills">
          <div className="mb-2">{f.skills.map((s) => <button key={s} className="chip border-0" title="Remove" onClick={() => save({ ...f, skills: f.skills.filter((x) => x !== s) })}>{s} ×</button>)}</div>
          <div className="input-group"><input className="form-control" value={skill} onChange={(e) => setSkill(e.target.value)} /><button className="btn btn-primary" onClick={add}>Add skill</button></div>
        </Card>
      </div>
      <div className="col-lg-6">
        <History type="education" title="Education" labels={['Degree', 'Institute', 'Year']} items={data.education} {...shared} />
        <History type="experience" title="Experience" labels={['Job title', 'Company', 'Duration']} items={data.experience} {...shared} />
      </div>
    </div></div>
  );
}

export function Resume() {
  const [r, reload, error] = useApi('/resume');
  const [file, setFile] = useState(), [text, setText] = useState(''), [msg, setMsg] = useState('');
  const run = (p, ok) => p.then(() => { setMsg(ok); reload(); }).catch((e) => setMsg(e.message));
  function upload() {
    const body = new FormData();
    if (file) body.append('file', file); else body.append('text', text);
    run(api('/resume', 'POST', body), 'Resume saved and analyzed.');
  }
  async function download() {
    const res = await fetch(API_BASE + '/resume/file', { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } });
    if (!res.ok) return setMsg('Download failed.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await res.blob()); a.download = r.filename; a.click();
  }
  return (
    <div className="container my-4"><Alert text={msg || error} />
      <Card title={r ? 'Update resume' : 'Upload resume'}>
        <input type="file" accept=".pdf,.docx,.txt" className="form-control mb-2" onChange={(e) => setFile(e.target.files[0])} />
        <textarea className="form-control mb-2" rows="4" placeholder="Or paste resume text (used when no file is chosen)" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-primary" onClick={upload}>Save resume</button>
      </Card>
      {r && <Card title={r.filename}>
        <p><b>Skills:</b> <Chips list={r.skills} type="ok" /></p>
        {[['Education found', r.education], ['Experience found', r.experience], ['Suggestions', r.tips]].map(([t, l]) =>
          <div key={t}><b>{t}</b><ul>{(l.length ? l : ['None']).map((x, i) => <li key={i}>{x}</li>)}</ul></div>)}
        <p>{r.words} meaningful words analyzed.</p>
        <div className="resume-text mb-3">{r.text}</div>
        <div><button className="btn btn-outline-primary me-2" onClick={download}>Download</button>
          <button className="btn btn-danger" onClick={() => confirm('Delete your resume?') && run(api('/resume', 'DELETE'), 'Resume deleted.')}>Delete</button></div>
      </Card>}
    </div>
  );
}
