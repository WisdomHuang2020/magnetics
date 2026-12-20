/* ============================================================
 * enhance.js —— 工具页增强层（不改 app.js 的计算与绘制逻辑）
 * ------------------------------------------------------------
 *  · 主题切换器挂载 + 切换后重绘 canvas
 *  · 参数分享链接（URL hash 内嵌状态，兑付后自动恢复）
 *  · 设计摘要复制 / 快捷键 / 页内跳转提示
 * ============================================================ */
import '../theme.js';

const $ = (id) => document.getElementById(id);
const tool = () => window.MagTool;
const KEY_HASH = 's';

/* ---------- 主题切换后重绘（canvas 用固定色，需按新令牌重新画） ---------- */
window.addEventListener('wd:theme', () => {
  const t = tool();
  if (!t) return;
  requestAnimationFrame(() => { t.renderStack(); t.renderSection(); t.render3D(); });
});

/* ---------- 状态编解码：只带 state，不带派生计算，链接短且可复核 ---------- */
function encodeState(s) {
  const json = JSON.stringify(s);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeState(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function readHashState() {
  const m = location.hash.match(new RegExp('(?:^#|&)s=([A-Za-z0-9_\\-]+)'));
  if (!m) return null;
  try { return decodeState(m[1]); } catch (_) { return null; }
}

/* ---------- 分享 / 摘要 ---------- */
function notify(msg) {
  const n = $('notif');
  if (!n) return;
  n.textContent = msg; n.classList.add('show');
  clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('show'), 1900);
}

function summaryText(t) {
  const c = t.calc || {};
  return [
    'MAGNETICS · 变压器绕组设计摘要',
    '版本：' + (t.state?.code || '-'),
    '磁芯：EE1610 / ' + (t.state?.mat === 'custom' ? '自定义' : (t.state?.mat || 'PC44')),
    '原边 Np：' + (c.Np ?? '-') + ' T',
    '副边 Ns：' + (c.Ns ?? '-') + ' T',
    '匝比 n：' + (c.n ?? '-'),
    '气隙 g：' + (c.gap ?? '-') + ' mm',
    '径向堆叠：' + (c.stack ?? '-') + ' mm',
    '窗口径向占用：' + (c.fillR ?? '-') + ' %',
    '—— 一阶工程估算，以实测为准'
  ].join('\n');
}

function initShare() {
  const btn = $('btnShare');
  if (btn) btn.addEventListener('click', async () => {
    const t = tool(); if (!t) return;
    const url = location.origin + location.pathname + '#s=' + encodeState(t.state);
    try {
      await navigator.clipboard.writeText(url);
      notify('带参数的链接已复制');
      history.replaceState(null, '', url);
    } catch (_) {
      prompt('复制这个链接分享当前参数：', url);
    }
  });

  const sum = $('btnSummary');
  if (sum) sum.addEventListener('click', async () => {
    const t = tool(); if (!t) return;
    try {
      await navigator.clipboard.writeText(summaryText(t));
      notify('设计摘要已复制');
    } catch (_) { notify('当前环境不支持剪贴板'); }
  });

  const state = readHashState();
  if (state && state.wind && state.code) {
    try { tool().setState(state); notify('已从分享链接恢复参数'); } catch (_) { /* 状态不合法则忽略 */ }
  }
}

/* ---------- 快捷键 ---------- */
function initKeys() {
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    const t = tool(); if (!t) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const btns = [...document.querySelectorAll('.tab-btn')];
      const idx = Number(e.key) - 1;
      if (btns[idx]) { btns[idx].click(); notify('已切换视图 ' + e.key); }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      $('btnSave')?.click();
    }
  });
}

/* ---------- 主题切换器需要挂载点；工具页 #topbarActions 已被账号菜单使用 ---------- */
function ensureThemeSlot() {
  if (document.querySelector('[data-wd-theme-slot]')) return;
  const bar = document.querySelector('.global-bar');
  if (!bar) return;
  const slot = document.createElement('span');
  slot.setAttribute('data-wd-theme-slot', '');
  slot.style.cssText = 'display:inline-flex;align-items:center';
  bar.appendChild(slot);
}

ensureThemeSlot();
initShare();
initKeys();
