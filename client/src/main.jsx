import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style.css';
import { Home, Auth } from './Public';
import { Profile, Resume } from './Account';
import { Jobs, Dashboard } from './Matching';

function App() {
  const go = useNavigate();
  useLocation(); // re-render on navigation
  const logged = !!localStorage.getItem('token');
  const guard = (page) => logged ? page : <Navigate to="/login" />;
  const links = [['/', 'Home'], ['/jobs', 'Jobs'], ...(logged
    ? [['/dashboard', 'Dashboard'], ['/profile', 'Profile'], ['/resume', 'Resume']]
    : [['/login', 'Login'], ['/register', 'Register']])];
  return (<>
    <nav className="navbar navbar-expand"><div className="container flex-wrap">
      <Link className="navbar-brand fw-bold" to="/">JobMatch</Link>
      <div className="navbar-nav flex-wrap">
        {links.map(([to, label]) => <NavLink key={to} to={to} className="nav-link">{label}</NavLink>)}
        {logged && <button className="btn nav-link" onClick={() => { localStorage.removeItem('token'); go('/login'); }}>Logout</button>}
      </div>
    </div></nav>
    <main><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/login" element={<Auth key="l" />} />
      <Route path="/register" element={<Auth key="r" register />} />
      <Route path="/dashboard" element={guard(<Dashboard />)} />
      <Route path="/profile" element={guard(<Profile />)} />
      <Route path="/resume" element={guard(<Resume />)} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes></main>
    <footer>AI-Based Resume and Job Matching System</footer>
  </>);
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);