require('dotenv').config();
const fs = require('fs'), { Pool } = require('pg'), { JOBS } = require('./data');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
(async () => {
  await db.query(fs.readFileSync(__dirname + '/schema.sql', 'utf8'));
  for (const j of JOBS)
    await db.query('INSERT INTO jobs VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',
      [j.id, j.title, j.company, j.category, j.city, j.desc, j.skills]);
  console.log('Database ready');
  await db.end();
})();
