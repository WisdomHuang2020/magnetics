/* ============================================================
 * site.js —— 站内公共交互（首页 / 口径页 / 404 共用）
 * 零依赖 ES module；主题切换器由 theme.js 单独挂载。
 * ============================================================ */
import './theme.js';
import { MATERIALS } from './data/materials.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* 导航活动态：按当前文件名匹配 */
function markNav() {
  const seg = location.pathname.split('/').pop() || '';
  const here = seg || 'index.html';
  $$('.nav a').forEach(a => {
    const href = (a.getAttribute('href') || '').split('#')[0].split('?')[0];
    if (!href) { a.classList.remove('on'); a.removeAttribute('aria-current'); return; }
    let target = href.split('/').pop();
    if (!target) target = 'index.html';
    const active = target === here;
    a.classList.toggle('on', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/* 页内目录：滚动高亮当前章节 */
function initSideToc() {
  const links = $$('.side-toc a[href^="#"]');
  if (!links.length) return;
  const targets = links.map(a => ({ a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
    .filter(x => x.el);
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('on'));
      const hit = targets.find(t => t.el === e.target);
      if (hit) hit.a.classList.add('on');
    });
  }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 });
  targets.forEach(t => observer.observe(t.el));
}

/* 材料对照：表格由 data/materials.js 唯一口径渲染，避免三处硬编码漂移 */
function initMaterialSwitch() {
  const btns = $$('.mat-switch button[data-mat]');
  if (!btns.length) return;

  $$('.mat-panel[data-mat]').forEach(panel => {
    const m = MATERIALS[panel.dataset.mat];
    const host = $('.mat-table', panel);
    if (!m || !host) return;
    const muiNote = m.name === 'PC44' ? '当前设计的匝数与气隙按此值计算' : '换料后需按新 μi 重算匝数与气隙';
    const temps = [25, 100, 120, ...(m.pcv140 != null ? [140] : [])];
    const pcvRows = temps.map(t => {
      const extra = t === 120 && m.pcvExtra ? '；' + m.pcvExtra : '';
      const tail = t === 140 ? '；宽温规格上限' : '';
      return ['损耗 Pcv @' + t + '℃', m['pcv' + t] + ' mW/cm³', m.pcvCond + extra + tail];
    });
    const rows = [
      ['厂商 / 牌号', m.vendor + ' · ' + m.name, m.role],
      ['初始磁导率 μi', m.mui, muiNote],
      ['饱和磁密 Bs（25 / 100℃）', m.bs, m.bsCond + '；ΔB 目标 0.300 T 留有余量'],
      ['居里温度 Tc', m.tc, 'Class B / 130℃ 绝缘系统内'],
      ...pcvRows,
      ['适用场景', m.fit, m.note],
      ['数据来源', m.source, 'Typ. 值；量产以规格书 / 承认书为准']
    ];
    host.innerHTML = '<div class="table-scroll"><table><thead><tr><th>项目</th><th>' + m.name +
      '</th><th>说明</th></tr></thead><tbody>' + rows.map(r =>
        '<tr><td>' + r[0] + '</td><td class="num">' + r[1] + '</td><td>' + r[2] + '</td></tr>'
      ).join('') + '</tbody></table></div>';
  });

  const select = (id) => {
    btns.forEach(b => {
      const on = b.dataset.mat === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.mat-panel').forEach(p => p.classList.toggle('on', p.dataset.mat === id));
  };
  btns.forEach(b => b.addEventListener('click', () => select(b.dataset.mat)));
  select(btns.find(b => b.classList.contains('on'))?.dataset.mat || btns[0].dataset.mat);
}

/* 一键复制（data-copy 指向选择器，或 data-copy-text 直接给文本） */
function initCopy() {
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const src = $(btn.dataset.copy);
      const text = btn.dataset.copyText || src?.innerText?.trim() || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = '已复制 ✓';
        setTimeout(() => { btn.textContent = old; }, 1600);
      } catch (_) { /* 非安全上下文下 clipboard 不可用，静默降级 */ }
    });
  });
}

/* 年份与构建标记 */
function initMeta() {
  $$('[data-year]').forEach(el => { el.textContent = String(new Date().getFullYear()); });
}

/* 主题变化后重绘依赖配色的 canvas（工具页会自行监听 wd:theme，这里只做兜底广播） */
function initThemeBridge() {
  window.addEventListener('wd:theme', () => {
    document.documentElement.dataset.themeApplied = String(Date.now());
  });
}

markNav();
initSideToc();
initMaterialSwitch();
initCopy();
initMeta();
initThemeBridge();
