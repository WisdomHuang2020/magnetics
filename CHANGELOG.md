# Changelog

遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

## [0.5.0] - 2026-12-20

### 新增
- 磁材库由 2 个牌号扩为 8 个：PC44、PC95、PC47（TDK）、TP4A（天通）、DMR44 / DMR95 / DMR96（东磁）、Fi395（SUMIDA），`src/scripts/data/materials.js` 作为唯一口径源；工具下拉、首页对照与口径页联动。
- 材料卡统一展示 **25 / 100 / 120℃ 三点 Pcv**（100 kHz / 200 mT 正弦，Typ.），DMR96 按规格书另列 **140℃ = 370 mW/cm³**（正式字段 `pcv140`）。
- 口径页第 6 节新增跨厂候选对照表、TP4C 低温优化料警示与数据来源说明。
- `docs/vendor-materials-benchmark-20261220.md` 与配套 CSV：四家厂商公开资料地图与 15 行对标数据。

### 修复
- 材料牌号纳入状态持久化与分享链接恢复（`state.mat`、旧存档按 μi / Bsat 反推），PC95 / DMR96 等在保存、刷新、分享后不再回退为 PC44。
- PC44 的 Pcv 统一为多源一致的 300 mW/cm³（@100℃），清除 340 / 400 口径漂移。
- 首页与工具页导航活动态修复；补充 `label for`、canvas `role`/`aria-label` 与动态控件可访问名；页脚标题层级修正；`sitemap.xml` lastmod 更新。

### 工程
- `package.json` 增加 `engines.node >= 20`。
- 新增 GitHub Actions CI（`npm ci` → `npm run build` → `npm run check`）。

## [0.4.0] - 2026-12-19

### 新增
- 工程化改造为 Vite 6 多页静态工程，四个页面 URL 保持不变。
- 接入 8 套主题令牌；页面注入点与 `#topbarActions` 挂载点保留，兼容外部账号菜单注入。
- 工具计算与 3D 内核逐行迁移进 `src/scripts/tool/app.js`，新增 `window.MagTool` 桥接与 `enhance.js` 分享/快捷键能力。
- 构建自检脚本 `npm run check`。

## [0.3.0] - 2026-11-08

### 初始上线
- 概览页、计算口径页、绕组设计与 3D 可视化工具页、404 页。
