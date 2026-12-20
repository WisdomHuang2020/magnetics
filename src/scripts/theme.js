/* ============================================================
 * wd-theme.js —— 8 套主题切换器（零依赖，站内通用）
 * ------------------------------------------------------------
 * 用法：
 *   1) <html data-theme="sea-salt"> 给默认值；
 *   2) head 里放一行防闪：
 *      <script>document.documentElement.dataset.theme=localStorage.getItem("wd.theme")||document.documentElement.dataset.theme;</script>
 *   3) body 末尾引入本文件；按钮会插到 [data-wd-theme-slot] → #topbarActions
 *      → .topbar-actions → .top-actions，都没有就浮在右下角。
 *
 * 选择存在 localStorage 的 wd.theme（同浏览器同站点记忆）。
 * 切换时派发 window 事件 wd:theme，方便页面响应（如重绘 canvas）。
 * ============================================================ */
/* ES module 版：逻辑与 assets/wd-theme.js 一致，额外导出 THEMES / apply / current */
"use strict";

var KEY = "wd.theme";
export var DEFAULT = "sea-salt";

export var THEMES = [
  { id: "sea-salt", name: "海盐青", dot: "#0e7490" },
  { id: "dark-teal", name: "深墨 teal", dot: "#14b8a6" },
  { id: "blue", name: "蓝调浅色", dot: "#0070c0" },
  { id: "navy-tech", name: "深蓝科技", dot: "#3aa0e8" },
  { id: "graphite", name: "石墨灰", dot: "#3f4855" },
  { id: "warm-paper", name: "米白手册", dot: "#9a5b13" },
  { id: "forest", name: "森林墨绿", dot: "#3fbf7f" },
  { id: "indigo", name: "靛紫柔光", dot: "#5b4bd6" }
];

var root = document.documentElement;

function known(id) {
  for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return true;
  return false;
}


/* 同一浏览器内跨子域共享选择：cookie 为准，localStorage 作本地缓存 */
function readCookie() {
  var m = document.cookie.match(/(?:^|;\s*)wd_theme=([a-z-]+)/);
  return m && known(m[1]) ? m[1] : null;
}

function writeCookie(id) {
  var h = location.hostname;
  if (/^[0-9.]+$/.test(h) || h === "localhost") return;   /* IP / 本地预览不写 */
  var parts = h.split(".");
  if (parts.length < 3) return;
  var domain = parts.slice(-2).join(".");
  document.cookie =
    "wd_theme=" + id + "; Domain=." + domain + "; Path=/; Max-Age=31536000; SameSite=Lax";
}

export function current() {
  var id = readCookie() || root.getAttribute("data-theme");
  return known(id) ? id : DEFAULT;
}

export function apply(id, silent) {
  if (!known(id)) id = DEFAULT;
  root.setAttribute("data-theme", id);
  root.style.colorScheme = /dark-teal|navy-tech|forest/.test(id) ? "dark" : "light";
  try { localStorage.setItem(KEY, id); } catch (e) {}
  writeCookie(id);
  document.querySelectorAll(".wd-theme-item").forEach(function (b) {
    b.setAttribute("aria-checked", b.getAttribute("data-theme-id") === id ? "true" : "false");
  });
  if (!silent) window.dispatchEvent(new CustomEvent("wd:theme", { detail: { theme: id } }));
}

function el(tag, cls, html) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

function build() {
  var wrap = el("div", "wd-theme");
  var btn = el(
    "button",
    "wd-theme-btn",
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="9.6" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="14.4" cy="15.2" r="1.2" fill="currentColor" stroke="none"/></svg>' +
      "<span>配色</span>"
  );
  btn.type = "button";
  btn.setAttribute("aria-haspopup", "true");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", "切换页面配色");

  var pop = el("div", "wd-theme-pop");
  pop.setAttribute("role", "menu");
  pop.appendChild(el("div", "wd-theme-hd", "页面配色 · 8 套"));

  THEMES.forEach(function (t) {
    var item = el("button", "wd-theme-item");
    item.type = "button";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("data-theme-id", t.id);
    item.setAttribute("aria-checked", t.id === current() ? "true" : "false");
    item.innerHTML =
      '<span class="wd-theme-dot" style="background:' + t.dot + '"></span>' +
      '<span class="wd-theme-name">' + t.name + "</span>" +
      '<span class="wd-theme-tick">✓</span>';
    item.addEventListener("click", function () {
      apply(t.id);
      close();
    });
    pop.appendChild(item);
  });

  wrap.appendChild(btn);
  wrap.appendChild(pop);

  function open() {
    wrap.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    document.addEventListener("click", onDoc, true);
    document.addEventListener("keydown", onKey);
  }
  function close() {
    wrap.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", onDoc, true);
    document.removeEventListener("keydown", onKey);
  }
  function onDoc(e) { if (!wrap.contains(e.target)) close(); }
  function onKey(e) {
    if (e.key === "Escape") { close(); btn.focus(); }
  }

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    wrap.classList.contains("open") ? close() : open();
  });

  return wrap;
}

function mount() {
  var slot =
    document.querySelector("[data-wd-theme-slot]") ||
    document.getElementById("topbarActions") ||
    document.querySelector(".topbar-actions") ||
    document.querySelector(".top-actions");

  var node = build();
  if (slot) {
    slot.appendChild(node);
  } else {
    node.style.position = "fixed";
    node.style.right = "14px";
    node.style.bottom = "14px";
    node.style.zIndex = "80";
    document.body.appendChild(node);
  }
}

apply(current(), true);
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
