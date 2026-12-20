/* 构建产物自检：确保工程化后的 dist 仍能接现有发布/登录链路 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PAGES = ['index.html', 'tool.html', 'guide.html', '404.html'];
const SECRETS = /(\.pem$|\.key$|\.crt$|id_rsa|部署信息表|\.log$|\.sql$|\.htpasswd$)/i;
let bad = 0;
const ok = (m) => console.log('  ✓ ' + m);
const fail = (m) => { console.log('  ✗ ' + m); bad++; };

console.log('▶ dist 自检');
if (!existsSync(DIST)) { fail('dist 不存在，先 npm run build'); process.exit(1); }

for (const p of PAGES) {
  const f = join(DIST, p);
  if (!existsSync(f)) { fail('缺少 ' + p); continue; }
  const s = readFileSync(f, 'utf8');
  if (!s.includes('</body>')) fail(p + ' 缺少 </body>（账号菜单注入点）');
  else if (!/type="module"/.test(s)) fail(p + ' 没有构建后的 JS 入口');
  else ok(p + ' 可用，注入点保留');
}
if (PAGES.every(p => existsSync(join(DIST, p)))) {
  const idx = readFileSync(join(DIST, 'index.html'), 'utf8');
  if (idx.includes('noindex')) ok('内部站 noindex 口径保留'); else fail('首页 noindex 丢失');
  if (idx.includes('id="topbarActions"')) ok('账号菜单挂载点 #topbarActions 保留'); else fail('挂载点丢失');
}

const walk = (dir) => readdirSync(dir).flatMap(n => {
  const f = join(dir, n);
  return statSync(f).isDirectory() ? walk(f) : [f];
});
const files = walk(DIST).map(f => f.slice(DIST.length).replace(/\\/g, '/'));
const leaks = files.filter(f => SECRETS.test(f));
if (leaks.length) fail('疑似机密文件入包: ' + leaks.join(', ')); else ok('无机密文件入包');
const external = PAGES.flatMap(p => (readFileSync(join(DIST, p), 'utf8').match(/https?:\/\/[^"'\s)]+/g) || []))
  .filter(u => !u.includes('wx-seastar.cn') && !u.includes('w3.org'));
if (external.length) fail('存在外部资源引用: ' + external.slice(0, 3).join(', ')); else ok('无外部运行时依赖');

console.log(bad ? `\n结果: ${bad} 项不通过` : '\n结果: 全部通过');
process.exit(bad ? 1 : 0);
