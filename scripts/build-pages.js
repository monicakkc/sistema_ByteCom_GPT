const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, '.pages-build');
const files = ['index.html', 'styles.css', 'app.js', 'logo-bytecom.svg', 'products.json'];

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(output, file));

const indexPath = path.join(output, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(/<a\b(?=[^>]*\bclass="[^"]*\badmin-nav\b")[^>]*>[\s\S]*?<\/a>/g, '');
html = html.replace(/<a href="admin\.html">Acesso da loja <b>→<\/b><\/a>/g, '');
html = html.replace('<span><i></i> Estoque atualizado pela loja</span>', '<span><i></i> Vitrine demonstrativa do portfólio</span>');
fs.writeFileSync(indexPath, html);
