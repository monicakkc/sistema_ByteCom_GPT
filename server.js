const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const CREDENTIALS_FILE = path.join(DATA, 'admin.json');
const PRODUCTS_FILE = path.join(DATA, 'products.json');
const PORT = Number(process.env.PORT || 3000);
const SESSION_TTL = 12 * 60 * 60 * 1000;
const sessions = new Map();
const loginFailures = new Map();
const seedProducts = [
  { id: 'demo-dell', name: 'Notebook Dell Latitude Core i5', category: 'Notebook', condition: 'Usado', description: 'Notebook Dell Latitude em ótimo estado. Consulte configuração, valor e disponibilidade.', price: '', featured: true, demo: true },
  { id: 'demo-notebook', name: 'Notebook para trabalho e estudos', category: 'Notebook', condition: 'Usado', description: 'Uma opção prática para estudar e trabalhar. Consulte as especificações com a loja.', price: '', featured: true, demo: true },
  { id: 'demo-desktop', name: 'Computador completo', category: 'Computador', condition: 'Novo', description: 'Computador desktop para sua rotina. Consulte configurações e disponibilidade.', price: '', featured: true, demo: true }
];
const publicFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/admin.html', ['admin.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/admin.js', ['admin.js', 'text/javascript; charset=utf-8']],
  ['/logo-bytecom.svg', ['logo-bytecom.svg', 'image/svg+xml']]
]);

async function readCredentials() {
  try { return JSON.parse(await fs.readFile(CREDENTIALS_FILE, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
async function readProducts() {
  try { return JSON.parse(await fs.readFile(PRODUCTS_FILE, 'utf8')); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await fs.mkdir(DATA, { recursive: true });
    await fs.writeFile(PRODUCTS_FILE, JSON.stringify(seedProducts, null, 2));
    return seedProducts;
  }
}
async function writeProducts(products) {
  await fs.mkdir(DATA, { recursive: true });
  await fs.writeFile(PRODUCTS_FILE, JSON.stringify(products, null, 2));
}
function readCookie(request, name) {
  const cookies = (request.headers.cookie || '').split(';').map(part => part.trim());
  const cookie = cookies.find(part => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : '';
}
function authenticated(request) {
  const token = readCookie(request, 'bytecom_session');
  const expires = sessions.get(token);
  if (!expires || expires < Date.now()) { sessions.delete(token); return false; }
  sessions.set(token, Date.now() + SESSION_TTL);
  return true;
}
function setSession(response, token, request) {
  const secure = request.socket.encrypted || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  response.setHeader('Set-Cookie', `bytecom_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}${secure}`);
}
function clearSession(response, request) {
  const secure = request.socket.encrypted || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  response.setHeader('Set-Cookie', `bytecom_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}
function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(JSON.stringify(data));
}
function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = '';
    request.on('data', chunk => {
      raw += chunk;
      if (raw.length > 12 * 1024 * 1024) { reject(Object.assign(new Error('Payload muito grande'), { status: 413 })); request.destroy(); }
    });
    request.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(Object.assign(new Error('JSON inválido'), { status: 400 })); }
    });
    request.on('error', reject);
  });
}
function validCredentials(username, password) {
  return typeof username === 'string' && username.trim().length >= 3 && username.length <= 64 &&
    typeof password === 'string' && password.length >= 8 && password.length <= 200;
}
async function handleApi(request, response, pathname) {
  if (pathname === '/api/auth/status' && request.method === 'GET') {
    const credentials = await readCredentials();
    return sendJson(response, 200, { configured: Boolean(credentials), authenticated: authenticated(request) });
  }
  if (pathname === '/api/auth/setup' && request.method === 'POST') {
    const body = await readBody(request);
    if (!validCredentials(body.username, body.password)) return sendJson(response, 400, { error: 'Use um usuário com pelo menos 3 caracteres e uma senha com pelo menos 8.' });
    if (await readCredentials()) return sendJson(response, 409, { error: 'O acesso administrativo já foi configurado.' });
    const salt = crypto.randomBytes(16);
    const hash = await scrypt(body.password, salt, 64);
    await fs.mkdir(DATA, { recursive: true });
    await fs.writeFile(CREDENTIALS_FILE, JSON.stringify({ username: body.username.trim(), salt: salt.toString('hex'), hash: hash.toString('hex') }, null, 2), { flag: 'wx' });
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_TTL);
    setSession(response, token, request);
    return sendJson(response, 201, { authenticated: true });
  }
  if (pathname === '/api/auth/login' && request.method === 'POST') {
    const body = await readBody(request);
    const address = request.socket.remoteAddress || 'unknown';
    let previousFailures = loginFailures.get(address);
    if (previousFailures && previousFailures.lockedUntil > Date.now()) return sendJson(response, 429, { error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' });
    if (previousFailures?.lockedUntil && previousFailures.lockedUntil <= Date.now()) { loginFailures.delete(address); previousFailures = null; }
    const credentials = await readCredentials();
    let valid = false;
    if (credentials && typeof body.username === 'string' && typeof body.password === 'string' && body.username.trim() === credentials.username) {
      const candidate = await scrypt(body.password, Buffer.from(credentials.salt, 'hex'), 64);
      const expected = Buffer.from(credentials.hash, 'hex');
      valid = candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
    }
    if (!valid) {
      const failures = (previousFailures?.count || 0) + 1;
      loginFailures.set(address, { count: failures, lockedUntil: failures >= 8 ? Date.now() + 15 * 60 * 1000 : 0 });
      return sendJson(response, 401, { error: 'Usuário ou senha incorretos.' });
    }
    loginFailures.delete(address);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_TTL);
    setSession(response, token, request);
    return sendJson(response, 200, { authenticated: true });
  }
  if (pathname === '/api/auth/logout' && request.method === 'POST') {
    sessions.delete(readCookie(request, 'bytecom_session'));
    clearSession(response, request);
    return sendJson(response, 200, { authenticated: false });
  }
  if (pathname === '/api/products' && request.method === 'GET') return sendJson(response, 200, await readProducts());
  if (pathname.startsWith('/api/products') && !authenticated(request)) return sendJson(response, 401, { error: 'Faça login para gerenciar produtos.' });
  if (pathname === '/api/products' && request.method === 'POST') {
    const product = await readBody(request);
    if (!product || typeof product.name !== 'string' || !product.name.trim()) return sendJson(response, 400, { error: 'Informe o nome do produto.' });
    const products = await readProducts();
    const item = { ...product, id: crypto.randomUUID(), name: product.name.trim(), demo: false };
    products.unshift(item);
    await writeProducts(products);
    return sendJson(response, 201, item);
  }
  const itemMatch = pathname.match(/^\/api\/products\/([\w-]+)$/);
  if (itemMatch && request.method === 'PUT') {
    const product = await readBody(request);
    const products = await readProducts();
    const index = products.findIndex(item => item.id === itemMatch[1]);
    if (index < 0) return sendJson(response, 404, { error: 'Produto não encontrado.' });
    products[index] = { ...products[index], ...product, id: products[index].id, demo: false };
    await writeProducts(products);
    return sendJson(response, 200, products[index]);
  }
  if (itemMatch && request.method === 'DELETE') {
    const products = await readProducts();
    const next = products.filter(item => item.id !== itemMatch[1]);
    if (next.length === products.length) return sendJson(response, 404, { error: 'Produto não encontrado.' });
    await writeProducts(next);
    return sendJson(response, 200, { deleted: true });
  }
  return sendJson(response, 404, { error: 'Rota não encontrada.' });
}

const server = http.createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname;
    if (pathname.startsWith('/api/')) return await handleApi(request, response, pathname);
    const file = publicFiles.get(pathname);
    if (!file) { response.writeHead(404); return response.end('Não encontrado'); }
    const contents = await fs.readFile(path.join(ROOT, file[0]));
    response.writeHead(200, { 'Content-Type': file[1], 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    response.end(contents);
  } catch (error) {
    if (response.headersSent || response.destroyed) return;
    sendJson(response, error.status || 500, { error: error.status ? error.message : 'Erro interno do servidor.' });
  }
});

server.listen(PORT, () => console.log(`Byte & Com disponível em http://localhost:${PORT}`));
