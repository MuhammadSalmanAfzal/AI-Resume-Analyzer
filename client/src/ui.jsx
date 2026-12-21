import { useEffect, useState } from 'react';

export const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function api(path, method = 'GET', body) {
  const isForm = body instanceof FormData;
  const res = await fetch(API_BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token'), ...(body && !isForm && { 'Content-Type': 'application/json' }) },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Server is not reachable.' }));
  if (res.status === 401 && !path.startsWith('/auth')) { localStorage.removeItem('token'); location.href = '/login'; }
  if (!res.ok) throw new Error(data.error);
  return data;
}
export function useApi(path) {
  const [data, setData] = useState(), [error, setError] = useState('');
  const load = () => api(path).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [path]);
  return [data, load, error];
}
export const Chips = ({ list, type = '' }) => list.length
  ? list.map((s) => <span key={s} className={'chip ' + type}>{s}</span>) : <span className="text-muted">None</span>;
export const Bar = ({ value }) => (
  <div className="progress mb-2" style={{ height: 20 }}>
    <div className={'progress-bar bg-' + (value >= 70 ? 'success' : value >= 40 ? 'warning' : 'danger')} style={{ width: Math.max(value, 8) + '%' }}>{value}%</div>
  </div>
);
export const Card = ({ title, children }) => <div className="card p-3 mb-3">{title && <h5>{title}</h5>}{children}</div>;
export const Alert = ({ text }) => text ? <div className="alert alert-info py-2">{text}</div> : null;
