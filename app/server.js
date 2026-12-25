const express = require('express');
const mysql = require('mysql2/promise');
const app = express();
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db', port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'top500', waitForConnections: true, connectionLimit: 10
});
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
const table = (cols, rows) => `<table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

app.get('/', (_, res) => res.type('html').send(`<!doctype html><meta charset="utf-8"><script src="https://unpkg.com/htmx.org@1.9.12"></script>
<style>body{font-family:sans-serif;max-width:960px;margin:2rem auto}table{width:100%;border-collapse:collapse;margin-top:1rem}th,td{border:1px solid #ccc;padding:6px}</style>
<h1>TOP500</h1>
<button hx-get="/q/1" hx-target="#out">1. 大洲榜單 Rpeak</button>
<button hx-get="/q/2?country=United%20States" hx-target="#out">2. 國家站點</button>
<button hx-get="/q/3" hx-target="#out">3. Segment 核心</button>
<button hx-get="/q/4?min=1&max=20" hx-target="#out">4. 排名區間</button>
<button hx-get="/q/5?name=" hx-target="#out">5. 機台搜尋</button>
<a href="/export.csv">6. CSV 匯出</a>
<div id="out"></div>`));

app.get('/q/1', async (_, res) => {
  const [r] = await pool.query(`SELECT c.continent_name, l.list_name, SUM(rk.r_peak) s FROM rankings rk JOIN lists l ON l.list_id=rk.list_id JOIN computers cp ON cp.computer_id=rk.computer_id JOIN sites st ON st.site_id=cp.site_id JOIN countries co ON co.country_id=st.country_id JOIN continents c ON c.continent_id=co.continent_id GROUP BY 1,2 ORDER BY 3 DESC LIMIT 50`);
  res.send(table(['Continent','List','Sum Rpeak'], r.map(x=>[x.continent_name,x.list_name,x.s])));
});
app.get('/q/2', async (req, res) => {
  const [r] = await pool.query(`SELECT DISTINCT st.site_name, co.country_name FROM sites st JOIN countries co ON co.country_id=st.country_id WHERE co.country_name LIKE ? LIMIT 50`, [`%${req.query.country||''}%`]);
  res.send(table(['Site','Country'], r.map(x=>[x.site_name,x.country_name])));
});
app.get('/q/3', async (_, res) => {
  const [r] = await pool.query(`SELECT sg.segment_name, SUM(rk.cores) c FROM rankings rk JOIN computers cp ON cp.computer_id=rk.computer_id JOIN segments sg ON sg.segment_id=cp.segment_id GROUP BY 1 ORDER BY 2 DESC`);
  res.send(table(['Segment','Total Cores'], r.map(x=>[x.segment_name,x.c])));
});
app.get('/q/4', async (req, res) => {
  const [r] = await pool.query(`SELECT rk.rank_num, cp.system_name, rk.r_max FROM rankings rk JOIN computers cp ON cp.computer_id=rk.computer_id WHERE rk.rank_num BETWEEN ? AND ? ORDER BY 1 LIMIT 100`, [Number(req.query.min||1), Number(req.query.max||50)]);
  res.send(table(['Rank','System','Rmax'], r.map(x=>[x.rank_num,x.system_name,x.r_max])));
});
app.get('/q/5', async (req, res) => {
  const [r] = await pool.query(`SELECT cp.system_name, rk.rank_num, rk.cores FROM rankings rk JOIN computers cp ON cp.computer_id=rk.computer_id WHERE cp.system_name LIKE ? LIMIT 50`, [`%${req.query.name||''}%`]);
  res.send(table(['System','Rank','Cores'], r.map(x=>[x.system_name,x.rank_num,x.cores])));
});
app.get('/export.csv', async (_, res) => {
  const [r] = await pool.query(`SELECT rk.rank_num, cp.system_name, rk.cores, rk.r_peak, rk.r_max FROM rankings rk JOIN computers cp ON cp.computer_id=rk.computer_id LIMIT 1000`);
  res.type('text/csv').attachment('top500.csv').send(['rank,system,cores,r_peak,r_max', ...r.map(x=>[x.rank_num,JSON.stringify(x.system_name||''),x.cores,x.r_peak,x.r_max].join(','))].join('\n'));
});
app.listen(3000);
