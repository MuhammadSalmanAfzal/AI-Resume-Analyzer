const { SKILLS } = require('./data');
const STOP = new Set('a an and are as at be by for from in is it of on or the to with will you your our their this that'.split(' '));

// Preprocessing: lowercase, tokenize, remove stop words
const tokens = (t) => (t.toLowerCase().match(/[a-z][a-z0-9+#.]*/g) || [])
  .map((w) => w.replace(/\.+$/, '')).filter((w) => !STOP.has(w));

// Skill extraction: whole-word keyword match
const extractSkills = (text) => SKILLS.filter((s) =>
  new RegExp('(?<![a-z0-9])' + s.replace(/[.+]/g, '\\$&') + '(?![a-z0-9+#])').test(text.toLowerCase()));

const findLines = (text, re) => text.split('\n').map((l) => l.trim()).filter((l) => re.test(l)).slice(0, 5);

function analyze(text) {
  const skills = extractSkills(text);
  const tips = [
    [!/\S+@\S+\.\S+/.test(text), 'Add an email address.'],
    [!/\d{4}[-\s]?\d{7}/.test(text), 'Add a phone number.'],
    [!/github|linkedin/i.test(text), 'Add your GitHub or LinkedIn link.'],
    [!/\d{4}/.test(text), 'Include years with your education or experience.'],
    [!/project/i.test(text), 'Add a projects section.'],
    [!/intern|experience|work/i.test(text), 'Add internship or work experience.'],
    [!/\b(developed|built|designed|implemented|created|managed|led)\b/i.test(text), 'Describe your work with action verbs such as "built" or "developed".'],
    [tokens(text).length < 150, 'Your resume is short. Add more detail about your projects and responsibilities.'],
    [skills.length < 5, `Add more technical skills (only ${skills.length} detected).`],
  ].filter((x) => x[0]).map((x) => x[1]);
  return {
    skills, tips, words: tokens(text).length,
    education: findLines(text, /\b(bachelor|master|bs|bse|bscs|ms|university|college|intermediate|matric)\b/i),
    experience: findLines(text, /\b(intern|internship|developer|engineer|worked|experience|freelance)/i),
  };
}

// TF-IDF vectors + cosine similarity
function similarity(resume, jobTexts) {
  const docs = [resume, ...jobTexts].map(tokens), df = {};
  docs.forEach((d) => new Set(d).forEach((w) => (df[w] = (df[w] || 0) + 1)));
  const vec = (d) => d.reduce((v, w) => v.set(w, (v.get(w) || 0) + Math.log((docs.length + 1) / (df[w] + 1)) + 1), new Map());
  const norm = (v) => Math.hypot(...v.values()) || 1;
  const [r, ...js] = docs.map(vec);
  return js.map((j) => [...j].reduce((s, [w, x]) => s + x * (r.get(w) || 0), 0) / (norm(r) * norm(j)));
}

// Score = 70% skill match + 30% text similarity (skills only when there is no resume)
function match(user, resume, jobs) {
  const have = new Set([...user.skills, ...(resume?.skills || [])]);
  const sim = resume && similarity(resume.text, jobs.map((j) => `${j.title} ${j.description} ${j.skills.join(' ')}`));
  return jobs.map((j, i) => {
    const matched = j.skills.filter((s) => have.has(s)), missing = j.skills.filter((s) => !have.has(s));
    const skill = matched.length / j.skills.length;
    return { ...j, matched, missing, score: Math.round(100 * (sim ? 0.7 * skill + 0.3 * sim[i] : skill)) };
  });
}
module.exports = { analyze, match, extractSkills };