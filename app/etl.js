const fs = require('fs');
const mysql = require('mysql2/promise');
const cfg = {
  host: process.env.DB_HOST || 'db', port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'top500', multipleStatements: true
};
(async () => {
  let conn;
  for (let i = 0; i < 30; i++) {
    try { conn = await mysql.createConnection(cfg); await conn.ping(); break; }
    catch { await new Promise(r => setTimeout(r, 2000)); }
  }
  const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM rankings');
  if (cnt === 0 && fs.existsSync('/app/data/data.tsv')) {
    const lines = fs.readFileSync('/app/data/data.tsv', 'utf8').split(/\r?\n/).filter(Boolean).slice(1);
    const rows = lines.map(l => { const c = l.split('\t'); return Array.from({ length: 11 }, (_, i) => c[i] ?? ''); });
    if (rows.length) {
      await conn.query('TRUNCATE TABLE staging_top500');
      await conn.query('INSERT INTO staging_top500 VALUES ?', [rows]);
    }
    await conn.query(fs.readFileSync('/app/db-init/02_etl.sql', 'utf8'));
  }
  await conn.end();
})();
