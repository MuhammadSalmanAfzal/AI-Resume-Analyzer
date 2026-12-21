import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useApi, Alert, Card } from './ui';

export function Home() {
  const [stats] = useApi('/stats');
  const logged = !!localStorage.getItem('token');
  const steps = [['1. Build your profile', 'Add your education, skills and experience.'], ['2. Upload your resume', 'Skills are detected automatically.'], ['3. See your match', 'Get a match score and missing skills for every job.']];
  return (<>
    <div className="hero"><div className="container"><div className="row align-items-center g-5">
      <div className="col-lg-7">
        <h1>Know how well you fit a job before you apply</h1>
        <p className="lead my-4">Upload your resume, see your match score for every job and find the skills you still need.</p>
        <Link to={logged ? '/dashboard' : '/register'} className="btn btn-primary btn-lg me-2">{logged ? 'Go to dashboard' : 'Create account'}</Link>
        <Link to="/jobs" className="btn btn-outline-primary btn-lg">Browse jobs</Link>
      </div>
      <div className="col-lg-5"><Card title="Example match">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div className="ring" style={{ '--v': 80, '--c': 'var(--green)' }}><b>80%</b></div>
          <div><b>React Developer</b><div className="text-muted">4 of 5 skills matched</div></div>
        </div>
        <div>{['javascript', 'react', 'git', 'css'].map((x) => <span className="chip ok" key={x}>{x}</span>)}<span className="chip miss">rest api</span></div>
      </Card></div>
    </div></div></div>
    <div className="container my-5">
      <div className="row">{steps.map(([t, d]) => <div className="col-md-4" key={t}><Card title={t}>{d}</Card></div>)}</div>
      {stats && <div className="row text-center mt-4">{['jobs', 'skills', 'users'].map((k) => <div className="col" key={k}><h2>{stats[k]}</h2>{k}</div>)}</div>}
    </div>
  </>);
}

export function Auth({ register }) {
  const [form, setForm] = useState({}), [msg, setMsg] = useState('');
  const go = useNavigate();
  async function submit(e) {
    e.preventDefault();
    if (register && form.password !== form.confirm) return setMsg('Passwords do not match.');
    try {
      const { token } = await api(register ? '/auth/register' : '/auth/login', 'POST', form);
      localStorage.setItem('token', token);
      go('/dashboard');
    } catch (err) { setMsg(err.message); }
  }
  const fields = register ? [['name', 'text'], ['email', 'email'], ['password', 'password'], ['confirm', 'password']] : [['email', 'email'], ['password', 'password']];
  return (
    <form className="container my-5" style={{ maxWidth: 420 }} onSubmit={submit}>
      <Card title={register ? 'Create account' : 'Login'}>
        <Alert text={msg} />
        {fields.map(([n, type]) => <input key={n} required type={type} className="form-control mb-2" placeholder={n === 'confirm' ? 'Confirm password' : n[0].toUpperCase() + n.slice(1)} onChange={(e) => setForm({ ...form, [n]: e.target.value })} />)}
        <button className="btn btn-primary">{register ? 'Register' : 'Login'}</button>
      </Card>
    </form>
  );
}