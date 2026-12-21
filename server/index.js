require('dotenv').config();
const express = require('express'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const multer = require('multer'), mammoth = require('mammoth');
const { Pool } = require('pg'), { SKILLS } = require('./data'), { analyze, match, extractSkills } = require('./nlp');
const { DATABASE_URL, JWT_SECRET, PORT = 5000 } = process.env;
if (!DATABASE_URL || !JWT_SECRET) throw new Error('Create server/.env from .env.example');
const db = new Pool({ connectionString: DATABASE_URL });
const q = async (sql, p) => (await db.query(sql, p)).rows;
const app = express();
const allowedOrigin = process.env.CLIENT_URL || '*';
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
const fail = (res, error, code = 400) => res.status(code).json({ error });
const token = (id) => ({ token: jwt.sign({ id }, JWT_SECRET, { expiresIn: '1d' }) });

app.post('/api/auth/register', async (req, res) => {
  const { name = '', email = '', password = '' } = req.body;
  if (name.trim().length < 3) return fail(res, 'Name must be at least 3 characters.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 'Enter a valid email.');
  if (password.length < 6 || !/\d/.test(password)) return fail(res, 'Password needs 6+ characters and a number.');
  const [u] = await q('INSERT INTO users(name,email,password) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',
    [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10)]);
  u ? res.json(token(u.id)) : fail(res, 'This email is already registered.');
});
app.post('/api/auth/login', async (req, res) => {
  const [u] = await q('SELECT * FROM users WHERE email=$1', [String(req.body.email).toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(req.body.password), u.password))) return fail(res, 'Incorrect email or password.', 401);
  res.json(token(u.id));
});
app.get('/api/stats', async (req, res) => {
  const [s] = await q('SELECT (SELECT count(*) FROM jobs) jobs, (SELECT count(*) FROM users) users');
  res.json({ ...s, skills: SKILLS.length });
});
app.get('/api/jobs', async (req, res) => res.json(await q('SELECT * FROM jobs ORDER BY id')));

// Everything below needs a valid token. Logout = client deletes it.
app.use('/api', (req, res, next) => {
  try { req.uid = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET).id; next(); }
  catch { fail(res, 'Please log in again.', 401); }
});
const getUser = async (id) => (await q('SELECT id,name,email,phone,bio,skills FROM users WHERE id=$1', [id]))[0];
const getResume = async (id) => (await q('SELECT filename,text,skills FROM resumes WHERE user_id=$1', [id]))[0];

app.get('/api/profile', async (req, res) => {
  const list = (t) => q(`SELECT id,a,b,c FROM ${t} WHERE user_id=$1 ORDER BY id`, [req.uid]);
  res.json({ ...(await getUser(req.uid)), education: await list('education'), experience: await list('experience') });
});
app.put('/api/profile', async (req, res) => {
  const { name = '', phone = '', bio = '', skills = [] } = req.body;
  if (name.trim().length < 3) return fail(res, 'Name must be at least 3 characters.');
  if (phone && !/^(\+92|0)?3\d{2}-?\d{7}$/.test(phone)) return fail(res, 'Phone format: 03XX-XXXXXXX');
  if (bio.length > 300) return fail(res, 'Bio must be under 300 characters.');
  await q('UPDATE users SET name=$1,phone=$2,bio=$3,skills=$4 WHERE id=$5',
    [name.trim(), phone, bio, skills.map((s) => String(s).toLowerCase()), req.uid]);
  res.json({});
});
for (const t of ['education', 'experience']) {
  const values = (b) => [b.a, b.b, b.c].map((v) => String(v || '').trim());
  const check = (v) => v.some((x) => !x) ? 'Please fill in all fields.'
    : t === 'education' && !/^(19|20)\d\d$/.test(v[2]) ? 'Enter a valid year.' : '';
  const save = (sql, extra) => async (req, res) => {
    const v = values(req.body);
    if (check(v)) return fail(res, check(v));
    await q(sql, [...v, req.uid, ...extra(req)]);
    res.json({});
  };
  app.post(`/api/${t}`, save(`INSERT INTO ${t}(a,b,c,user_id) VALUES($1,$2,$3,$4)`, () => []));
  app.put(`/api/${t}/:id`, save(`UPDATE ${t} SET a=$1,b=$2,c=$3 WHERE user_id=$4 AND id=$5`, (r) => [r.params.id]));
  app.delete(`/api/${t}/:id`, async (req, res) => {
    await q(`DELETE FROM ${t} WHERE id=$1 AND user_id=$2`, [req.params.id, req.uid]);
    res.json({});
  });
}

const upload = multer({ limits: { fileSize: 2 * 1024 * 1024 } });
app.post('/api/resume', upload.single('file'), async (req, res) => {
  const f = req.file;
  let text = req.body?.text || '';
  if (f) {
    const ext = f.originalname.split('.').pop().toLowerCase();
    if (ext === 'pdf') {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const doc = await getDocumentProxy(new Uint8Array(Buffer.from(f.buffer)));
      text = (await extractText(doc, { mergePages: false })).text.join('\n');
    }
    else if (ext === 'docx') text = (await mammoth.extractRawText({ buffer: f.buffer })).value;
    else if (ext === 'txt') text = f.buffer.toString('utf8');
    else return fail(res, 'Upload a PDF, DOCX or TXT file.');
  }
  text = text.replace(/\0/g, '').trim();
  if (text.length < 50) return fail(res, 'Could not read enough text (50+ characters). Scanned PDFs are not supported.');
  await q(`INSERT INTO resumes VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id)
    DO UPDATE SET filename=$2,file=$3,text=$4,skills=$5`,
    [req.uid, f?.originalname || 'pasted-resume.txt', f?.buffer || Buffer.from(text), text, extractSkills(text)]);
  res.json({});
});
app.get('/api/resume', async (req, res) => {
  const r = await getResume(req.uid);
  res.json(r ? { ...r, ...analyze(r.text) } : null);
});
app.get('/api/resume/file', async (req, res) => {
  const [r] = await q('SELECT filename,file FROM resumes WHERE user_id=$1', [req.uid]);
  r ? res.attachment(r.filename).send(r.file) : fail(res, 'No resume', 404);
});
app.delete('/api/resume', async (req, res) => { await q('DELETE FROM resumes WHERE user_id=$1', [req.uid]); res.json({}); });

// Matching and recommendations
app.get('/api/matches', async (req, res) => {
  const resume = await getResume(req.uid);
  const list = match(await getUser(req.uid), resume, await q('SELECT * FROM jobs ORDER BY id'));
  for (const j of list)
    await q(`INSERT INTO match_results(user_id,job_id,score) VALUES($1,$2,$3)
      ON CONFLICT(user_id,job_id) DO UPDATE SET score=$3, created_at=now()`, [req.uid, j.id, j.score]);
  res.json(list.sort((a, b) => b.score - a.score));
});
app.use((err, req, res, next) => { console.error(err); fail(res, err.code === 'LIMIT_FILE_SIZE' ? 'File must be under 2MB.' : 'Something went wrong.', 500); });
if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log('API on http://localhost:' + PORT));
}
module.exports = app;