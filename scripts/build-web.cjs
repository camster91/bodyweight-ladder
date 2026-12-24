// Builds dist/, the only folder that goes on the public website.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'dist'), web = path.join(root, 'web');
const read = file => fs.readFileSync(path.join(web, file), 'utf8');

fs.rmSync(out, { recursive: true, force: true }); // Only this generated folder.
fs.mkdirSync(out);
for (const name of ['manifest.webmanifest', 'privacy.html', 'support.html', 'img', 'assets/brand']) fs.cpSync(path.join(root, name), path.join(out, name), { recursive: true });
fs.copyFileSync(path.join(web, '_headers'), path.join(out, '_headers'));

const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (source.split('</body>').length !== 2) throw Error('Expected one </body> in index.html');
const html = source.replace('</body>', () => `<style>\n${read('web-app.css')}</style>\n<script>\n${read('web-app.js')}</script>\n</body>`);
fs.writeFileSync(path.join(out, 'index.html'), html);

const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.webmanifest'), 'utf8'));
const shell = ['manifest.webmanifest', 'img/icon.webp', 'assets/brand/ladder-mark-v3.svg', 'assets/brand/apple-touch-v3.png', ...manifest.icons.map(icon => icon.src)];
const pictures = [...new Set(html.match(/(?:assets\/brand|img)\/[\w./-]+\.(?:webp|png|svg|jpg)/g))].filter(file => !shell.includes(file) && !file.includes('social-card')).sort();
const version = (files, extra = '') => {
  const hash = crypto.createHash('sha256').update(extra);
  for (const file of files) hash.update(file).update(fs.readFileSync(path.join(out, file))); // Throws when a listed file is missing.
  return hash.digest('hex').slice(0, 12);
};
const fill = { SHELL_VERSION: version(['index.html', ...shell], read('sw.js')), PICTURES_VERSION: version(pictures), SHELL_FILES: JSON.stringify(['./', ...shell]), PICTURE_FILES: JSON.stringify(pictures) };
fs.writeFileSync(path.join(out, 'sw.js'), read('sw.js').replace(/__([A-Z_]+?)__/g, (_, key) => fill[key]));
console.log(`Built dist/ with ${pictures.length} pictures for offline use`);
