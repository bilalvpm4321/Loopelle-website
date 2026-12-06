// Loopelle server – backed by Neon Lakebase Postgres (with local JSON fallback when offline). Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { Pool } = require('pg');

for (const envFile of ['.env.local', '.env']) {
  const envPath = path.join(__dirname, envFile);
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
      }
    }
  }
}

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'data', 'products.json');
const GAL_FILE = path.join(__dirname, 'data', 'gallery.json');
const USER = 'Admin@Loopelle', PASS = 'Loopelle123', tokens = new Set();

const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
let useDb = false;

const readLocal = (file = DB_FILE) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []);
const writeLocal = (d, file = DB_FILE) => fs.writeFileSync(file, JSON.stringify(d));

async function initDb() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Gifts',
      price DOUBLE PRECISION NOT NULL,
      old_price DOUBLE PRECISION NOT NULL DEFAULT 0,
      image TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gallery (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  useDb = true;
}

async function listProducts() {
  if (!useDb) return readLocal(DB_FILE);
  const { rows } = await pool.query(
    'SELECT id, name, category, price, old_price AS "oldPrice", image FROM products ORDER BY created_at DESC, id DESC'
  );
  return rows;
}

async function listGallery() {
  if (!useDb) return readLocal(GAL_FILE);
  const { rows } = await pool.query(
    'SELECT id, title, image FROM gallery ORDER BY created_at DESC, id DESC'
  );
  return rows;
}

const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml', '.jpg': 'image/jpeg' };
const send = (r, c, b) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(b)); };
const body = q => new Promise(r => { let s = ''; q.on('data', c => { s += c; if (s.length > 9e6) q.destroy(); }); q.on('end', () => { try { r(JSON.parse(s)); } catch { r({}); } }); });
const auth = q => tokens.has((q.headers.authorization || '').replace('Bearer ', ''));

const server = http.createServer(async (q, r) => {
  const u = q.url.split('?')[0];
  try {
    if (u === '/api/products' && q.method === 'GET') {
      return send(r, 200, await listProducts());
    }
    if (u === '/api/gallery' && q.method === 'GET') {
      return send(r, 200, await listGallery());
    }
    if (u === '/api/login' && q.method === 'POST') {
      const b = await body(q);
      if (b.u === USER && b.p === PASS) {
        const t = crypto.randomBytes(16).toString('hex');
        tokens.add(t);
        return send(r, 200, { token: t });
      }
      return send(r, 401, { error: 'Wrong login' });
    }
    if (u === '/api/products' && q.method === 'POST') {
      if (!auth(q)) return send(r, 401, {});
      const b = await body(q);
      if (!b.name || !b.price) return send(r, 400, {});
      const id = Date.now() + '';
      const item = { id, name: String(b.name).slice(0, 80), category: b.category || 'Gifts', price: +b.price, oldPrice: +b.oldPrice || 0, image: b.image || '' };
      if (useDb) {
        await pool.query(
          'INSERT INTO products (id, name, category, price, old_price, image) VALUES ($1, $2, $3, $4, $5, $6)',
          [item.id, item.name, item.category, item.price, item.oldPrice, item.image]
        );
      } else {
        const d = readLocal(DB_FILE);
        d.unshift(item);
        writeLocal(d, DB_FILE);
      }
      return send(r, 200, await listProducts());
    }
    if (u.startsWith('/api/products/') && q.method === 'DELETE') {
      if (!auth(q)) return send(r, 401, {});
      const id = u.split('/').pop();
      if (useDb) {
        await pool.query('DELETE FROM products WHERE id = $1', [id]);
      } else {
        writeLocal(readLocal(DB_FILE).filter(p => p.id !== id), DB_FILE);
      }
      return send(r, 200, await listProducts());
    }
    if (u === '/api/gallery' && q.method === 'POST') {
      if (!auth(q)) return send(r, 401, {});
      const b = await body(q);
      if (!b.image) return send(r, 400, {});
      const id = Date.now() + '';
      const item = { id, title: String(b.title || '').slice(0, 80), image: b.image };
      if (useDb) {
        await pool.query(
          'INSERT INTO gallery (id, title, image) VALUES ($1, $2, $3)',
          [item.id, item.title, item.image]
        );
      } else {
        const d = readLocal(GAL_FILE);
        d.unshift(item);
        writeLocal(d, GAL_FILE);
      }
      return send(r, 200, await listGallery());
    }
    if (u.startsWith('/api/gallery/') && q.method === 'DELETE') {
      if (!auth(q)) return send(r, 401, {});
      const id = u.split('/').pop();
      if (useDb) {
        await pool.query('DELETE FROM gallery WHERE id = $1', [id]);
      } else {
        writeLocal(readLocal(GAL_FILE).filter(g => g.id !== id), GAL_FILE);
      }
      return send(r, 200, await listGallery());
    }
    const f = path.join(PUB, u === '/' ? 'index.html' : u === '/admin' ? 'admin.html' : u);
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      r.writeHead(404);
      return r.end('Not found');
    }
    r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  } catch (err) {
    console.error(err);
    return send(r, 500, { error: 'Server error' });
  }
});

initDb()
  .catch((err) => {
    console.warn('Neon DB unreachable (' + (err.code || err.message) + '). Running with local JSON fallback.');
  })
  .finally(() => {
    server.listen(PORT, () => console.log('Loopelle running → http://localhost:' + PORT + '  (admin: /admin)'));
  });
