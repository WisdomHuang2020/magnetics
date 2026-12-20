# 磁性材料厂商资源调研与跨厂对标（2026-12-20）

- 调研对象：**TDK**、**TDG 天通**、**DMEGC 东磁**、**SUMIDA**（另附延伸关注名单）
- 目的：为 magnetics 站的磁材库、损耗口径与选型说明补充**一手官方资料**，并给出可落地的吸收建议
- 方法：直接访问官网资料页、下载官方 PDF 逐项抄录；每条数值标注文档版本/日期与测试条件；未在官方文档中确认的数值不入表
- 原始数据：`docs/materials-benchmark-20261220.csv`（可与 `src/scripts/data/materials.js` 对接）
- 抓取日期：2026-12-20

---

## 一、各站资源地图（能拿到什么）

### 1. TDK（product.tdk.cn / tdk-electronics.tdk.cn）

| 资源 | 内容 | 链接 |
|---|---|---|
| Mn-Zn 材质特性表（PDF，2022-05，24 页） | **PC47、PC90、PC95、PC200、PC40**（及 HS72/HS10）的完整表：μi、Pcv 25/60/100/120℃、Bs 四温度点、Br、Hc、Tc、密度、体积电阻率；每牌号附 μi-T、损耗-T、B-H 曲线 | https://product.tdk.cn/zh/system/files?file=dam/doc/product/ferrite/ferrite/ferrite-core/catalog/ferrite_mn-zn_material_characteristics_zh.pdf |
| 铁氧体产品地图与选型指南 | 按频率（≤100 kHz … ≤10 MHz）× 应用（主变/扼流/EMC）× 特性（低损耗/宽温/大功率/高 Bs）给牌号矩阵：主变低损耗 PC47/PC50/PC200，宽温 PC95/PEL95/PEM95，大功率 PEL95/PEM95、PE22/PC40，扼流高 Bs PC90 等 | https://product.tdk.cn/zh/products/selectionguide/ferrite-core.html （同页可切英文/德文） |
| 技术文章：PEL95 / PEM95 | 面向大功率/高温场景的对比：PE22、PC40、PC95、PEL95、PEM95 的 μi、Pcv（25/60/100/120℃）、Bs、Tc 同表对照，附 30 kW 变压器温升实测 | https://product.tdk.com.cn/zh/techlibrary/productoverview/pel95.html 、…/pem95.html |
| **Ferrite Magnetic Design Tool（MDT）** | 浏览器版 + Windows 版；功能：自定义磁芯参数、**Steinmetz 系数计算功率损耗**、复合磁导率/阻抗-频率、计入集肤/邻近效应的可传输功率、三次谐波失真、任意波形损耗、按 AWG 选线径、气隙-AL 计算 | 说明页：https://www.tdk-electronics.tdk.com/en/180490/design-support/design-tools/ferrite-magnetic-design-tool （入口 `tools.tdk-electronics.tdk.com/mdt/`） |
| 产品检索 | 按牌号/形状查具体磁芯的 Ae、Le、Ve、AL、损耗、Tc（例：`PC95EPC13-Z` 页给出 μi 3300±25%、Bs 410 mT@100℃、Tc≥215℃、290 kW/m³） | https://product.tdk.com/en/search/ferrite/ferrite/ferrite-core/ |

**注意点**：现行 2022 版材质表**没有 PC44**（存量牌号，产品页仍在售）；站内 PC44 数值沿用旧版目录与多源核对结果。另发现 TDK 自己不同文档对 PC40 的 Pcv/Bs 写法有差异（PEL95 页：670/500/420/490、Bs 500/380、Tc>200；旧版目录：600/410…、510/390），说明**同一厂商不同版本资料也会变，设计应以量产规格书/承认书为准**。

### 2. TDG 天通（tdgcore.com）

| 资源 | 内容 | 链接 |
|---|---|---|
| 资料下载中心 | 分区：**锰锌铁氧体**（EE/EER/EI/EM/EQ/RM/PQI/PQ/PM/EPC/ER/EFD/UY… 各形状磁芯规格书）、**锰锌高导**、**镍锌铁氧体**（TN 系列）、**锰锌材料特性表与特性曲线**、汽车电子用软磁磁心、金属磁粉心、一体成型电感、锰锌产品目录 | https://www.tdgcore.com/technical-support/data-download |
| 功率材料特性表（PDF，2022-07） | 覆盖 **TP4、TP4A、TP4C、TP5、TP5i、TP5E、TP4B/4D/4E/4F/4S、TPW30/33、TPG30/33、TPB12/16/22、TS/TSR 高导、TN 镍锌** 等；每页：μi、Bs(25/100℃)、Br、Hc、Pcv（25/100/120℃ 或频率特定）、Tc、电阻率、密度、测试磁环尺寸 + 曲线 | 例：TP4 `uploads/file/20220705/1657011085956941.pdf`；TP4A `…1657011112669296.pdf`；TP4C `…1657011155418741.pdf`；TP5 `…1657011226715835.pdf` |
| 材料独立页 | 与上述 PDF 同源的网页版（`/en/technical-support/data-download/download4/dodw-*.html`），便于检索 | 例：TP4A https://www.tdgcore.com/en/technical-support/data-download/download4/dodw-209.html |
| 其他目录 | 汽车电子用软磁磁心、金属磁粉心、一体成型电感、NFC 天线铁氧体磁片等 PDF | 同在资料下载中心 |

**注意点**：
- **TP4C 不是高温 PC95 替代**：它定位 40–50℃ 低温低损耗（45℃ 250 kW/m³），到 100℃ 升至 **660 kW/m³**；高温宽温场景应看 TP4A / TP4 或其他牌号。
- TDG 的 EE 等磁芯规格书是扫描版/图片型 PDF，选型要直接看尺寸页的 Ae/Le/AL 表；本次未逐页校对 EE16 尺寸。

### 3. DMEGC 东磁（dmegc.de / chinadmegc.com）

| 资源 | 内容 | 链接 |
|---|---|---|
| MnZn 功率铁氧体材料页 | 牌号清单：**DMR40、DMR44、DMR47、DMR91、DMR95、DMR95B、DMR96、DMR96A、DMR96H、DMR50、DMR51W、DMR51H、DMR52W、DMR53、DMR31、DMR31B、DMR32、DMR70、DMR71、DMR73** 等，逐牌号 PDF 下载；另有高频新料 DMR33、DMR59、DMR96F、DMR97、DMR97T | https://dmegc.de/product.php?id=23 |
| 官方材料特性 PDF | 例：`DMR95`（μi 3300、Bs 530/410、Pv 350/310/350、Tc>215）；`DMR96-REV.B`（μi 3300、Bs 540/430、Pv 290/280/320/370 对应 25/100/120/140℃） | DMR96：https://irp.cdn-website.com/eb58f5fe/files/uploaded/128-dmr96_material_characteristics_en.pdf |
| 软磁铁氧体产品目录 | EE/EPC 等按尺寸列出可用材料（DMR40/44/47/95…）与规格书下载 | https://chinadmegc.com/product/details/71.html?lang=en |
| 新料动态（第三方代理整理） | **DMR95A**：100 kHz/200 mT 损耗 300 kW/m³ + 100℃ Bs 450 mT；**DMR96B**：60–100℃ 损耗 <280 kW/m³、100℃ Bs 430 mT，温度平坦 | https://www.mb-electronic.de/en/technical-news/new-dmegc-ferrite-materials-for-power-applications |
| 其他产品线 | 高导 MnZn、NiZn、金属磁粉心、非晶纳米晶、磁片等 | dmegc.de / chinadmegc.com 产品区 |

**注意点**：DMR44 的 Bs(100℃)=400 mT（TDK PC44 为 390）、DMR95 的 100℃ Pv=310（TDK PC95 为 290）；同一牌号不同 revision 的 PDF 数值有更新（如 DMR96 存在两版权重不同的温度点/Tc 写法），引用时务必记录版本号与日期。

### 4. SUMIDA ferrite（ferrite.sumida.com，德国）

| 资源 | 内容 | 链接 |
|---|---|---|
| 全部材料数据表（免费 PDF） | Power：**Fi396**（μi 1800，平坦损耗至 140℃）、**Fi395**（2600，25–160℃ 恒低损）、**Fi393**（2400，温稳 -40~160℃）、Fi392/390/349/339/337/336/335/330/329/328/327/326/325/324/311s；另有 Broadband、NiZn（Fi190–Fi296）、Plastoferrite、Metal Powder（Fe 系列） | https://ferrite.sumida.com/knowledge-hub/data-sheets-flyers |
| **在线计算工具** | ① Core loss 计算；② Total core loss（含磁滞、涡流、**介电损耗、直流预磁化**）；③ Steinmetz 在线计算：`Pv = cm · f^x · B̂^y · (ct0 + ct1·T + ct2·T²)`，T ℃，Pv mW/cm³，f kHz，B̂ mT | https://ferrite.sumida.com/technical-services/calculation-tools/ 、…/steinmetz/ |
| 技术文章（2026-02） | ① 双轴应力下软磁铁氧体初始磁导率模型；② 高频应用大尺寸磁芯损耗机制；③ SiC/GaN 用下一代铁氧体材料（IEEE，2017，文档 7930801）；④ 偏磁大功率线圈模块 | https://ferrite.sumida.com/knowledge-hub/publications/ |
| 标准磁芯目录 | EE 6.3–EE80、ETD、EER、EQ、RM、PQ、PQI、EPC、EFD 等形状与材料评价指南（μi、Bmax、频率、Tc、电阻率区间） | https://ferrite.sumida.com/magnet-cores/standard-cores/ |
| 技术服务 | Material Science、定制材料、分析测试、CNC 磁芯、仿真能力、定制磁芯询价 | https://ferrite.sumida.com/technical-services/ |

**注意点**：Sumida 数据表 Bs 测试条件为 H=1200 A/m（其余多为 1194 A/m），对比时注意；Fi393 的损耗最低点在 25℃、100℃ Pv 反升至 470 mW/cm³（温稳 ≠ 低损）；Fi324 的 Bs 475/380 明显低于同 μi 的其他家（测试条件 1200 A/m）。

### 5. 延伸可看（未展开）

- **Ferroxcube**：3C90/3C94/3C95/3C96 功率铁氧体系列与数据手册、设计工具
- **Magnetics Inc**（mag-inc.com）：P 材料、Kool Mµ 等粉芯与设计软件
- **ACME 越峯**：在线设计辅助工具（电感/阻抗、气隙磁芯仿真、损耗计算）
- **Fair-Rite**：NiZn/MnZn EMI 磁芯数据库

---

## 二、跨厂材料对标表（统一口径）

> 统一口径：Pcv 为 **100 kHz / 200 mT / 正弦**，单位 **mW/cm³**（= kW/m³），列值为 25℃ / 100℃ / 120℃；Bs 为 25℃ / 100℃（H≈1194 A/m，Sumida 为 1200 A/m）；均为 **Typ. 值**。  
> “同档”只按关键参数接近度归类，**不代表可直接互换**（AL 公差、骨架配合、绝缘耐压、尺寸公差均不同）。

| 厂牌 / 牌号 | μi(25℃) | Bs 25/100℃ (mT) | Pcv 25/100/120℃（个别另列 140℃） | Tc (℃) | ρ (Ω·m) | 定位 / 频率 | 来源（文档日期） |
|---|---|---|---|---|---|---|---|
| TDK **PC44**（存量） | 2400±25% | 510 / 390 | 600 / **300** / 380 | ≥215 | — | PC44 同档基准，中频通用 | 旧版目录（25/100/120℃）+ 多源核对（2026-12-20） |
| TDK **PC47** | 2500±25% | 530 / 420 | 600 / **250** / 360 | >230 | 4 | 主变低损耗，~100–300 kHz | TDK 材质特性（2022-05） |
| TDK **PC90** | 2200±25% | 540 / 450 | 680 / 320 / 460 | >250 | 4 | 扼流 / 高 Bs | 同上 |
| TDK **PC95** | 3300±25% | 530 / 410 | 350 / **290** / 350 | >215 | 6 | 宽温主变 | 同上 |
| TDK **PC200** | 800±25% | 485 / 410 | 注：1 MHz/50 mT 145/180；2 MHz/30 mT 160/200（25/100℃） | >280 | 22 | MHz 级高频 | 同上 |
| TDG **TP4** | 2300±25% | 510 / 390 | 650 / 410 / 500 | ≥220 | 6.5 | 中频，<200 kHz，损耗谷 ~90℃ | TDG 材料特性（2022-07） |
| TDG **TP4A** | 2400±25% | 510 / 390 | 600 / **300** / 400 | ≥215 | 6.5 | 中频，<300 kHz，损耗谷 ~90℃ | 同上 |
| TDG **TP4C** | 3200±25% | 530 / 420 | 350(25)/250(45)/**660(100)** | ≥220 | 3 | 100–300 kHz，**低温 40–50℃ 优化** | 同上 |
| TDG **TP5** | 1400±25% | 470 / 380 | 500 kHz/50 mT 130/80；1 MHz/50 mT 600(60℃)/500(100℃) | ≥240 | 8 | 高频，300 kHz–1 MHz，谷 ~80℃ | 同上 |
| DMEGC **DMR44** | 2400±25% | 510 / 400 | 600 / **300** / 380 | >215 | 7.5 |  PC44 同档，中频通用 | DMEGC 承认书/材料特性 |
| DMEGC **DMR95** | 3300±25% | 530 / 410 | 350 / 310 / 350 | >215 | — | 宽温主变，PC95 同档 | DMEGC 材料特性 |
| DMEGC **DMR96**（REV.B） | 3300±25% | 540 / 430 | 290 / **280** / 320 / **370**（@140℃） | >215 | — | 宽温 -20~140℃，PC95 升级候选 | DMEGC 材料特性（2016-07） |
| SUMIDA **Fi324** | 2300±25% | 475 / 380 | 640 / 425 / — | 230 | ≥3 | 低频通用，≤0.3 MHz | SUMIDA 数据表（2018-02） |
| SUMIDA **Fi393** | 2400±25% | 500 / >360 | 340 / 470 / — | 230 | ≥10 | 温稳 -40~160℃，≤0.4 MHz（谷 25℃） | SUMIDA 数据表（2018-02） |
| SUMIDA **Fi395** | 2600±25% | ≈530 / ≈415 | ≈380 / ≈310 / — | ≥235 | ≈10 | 25–160℃ 恒低损，通用宽温 | SUMIDA 数据表（2022-11） |

**从表里读出的几个结论（对本站有用）**
1. **本站默认 55 kHz、ΔB 0.30 T、约 100℃ 工况**：若保持 PC44 的 μi 档（2400），PC44 的 100℃ Pcv=300 属该档中位；TDG TP4A、DMEGC DMR44 数据几乎一致（300/300），可做二供；**TDK PC47 在 100℃ 为 250**，是该频率段内更优损耗的升级路径（μi 2500，需重算匝数/气隙）。
2. **PC95 同档**：TDK PC95 290、DMEGC DMR95 310、DMR96 280、SUMIDA Fi395 ≈310；TDG TP4C 虽然 μi 3200 很像，但 **100℃ Pcv 660**，属低温优化料，不能当高温替代——这是最值得写进选型提示的“坑”。
3. **Bs 与 μi 折中**：DMR96 把 Bs 提到 540/430、100℃ Pv 压到 280；DMR95A（300 kW/m³ + 450 mT@100℃）、DMR96B（60–100℃ <280 kW/m³、430 mT@100℃）是 2025–2026 新方向。
4. **损耗的温度曲线比单点值重要**：各家都给出 25/60/100/120℃（TDG TP4C/PV 还有 45℃ 点）；本站材料卡目前只写 100℃ Pcv，建议至少补 25/100/120℃ 三点。

---

## 三、可吸收进 magnetics 站的建议（按优先级）

| 优先级 | 动作 | 具体做法 | 风险/注意 |
|---|---|---|---|
| **高** | 工具/口径页材料库扩容 | 在 `MATS`/材料对照中，保留 `PC44`（默认）与 `PC95`，新增同档候选：`TP4A`（TDG）、`DMR44`（DMEGC）、`DMR95`/`DMR96`、`PC47`、`Fi395`；数据采用上表并标注“Typ.，来源+日期”；`applyMat` 同步 μi/Bsat | 牌号切换会改 μi→Np/AL/气隙，必须跑九步校验；不同厂 AL 公差与骨架配合不可混用 |
| **高** | 材料卡补温度点 | 材料规格句从 `Pcv@100℃` 单点，扩展为 `25/100/120℃` 三点 Pcv + 测试条件（100 kHz、200 mT、正弦、Typ.） | 保持与现有 `Pcv 300 mW/cm³` 口径一致；页面文案勿超长 |
| **中** | 口径页新增“选型与损耗校核”小节 | ① 同档/升级候选表（上文表 2 精简版）；② 点明 TP4C 低温优化、Fi393 温稳≠低损、Bs 测试条件差异；③ 外链 TDK MDT、SUMIDA Steinmetz（含公式与单位），说明本站不改用扩展 Steinmetz 的原因（缺 cm/x/y 参数） | 只放结论+来源，不复制大段厂商文本；外链加 `rel="noopener"` |
| **中** | 增加“参考资料/数据来源”块 | 列出 TDK 2022-05 PDF、TDG/东磁/Sumida 数据表页、MDT/Steinmetz 工具页，标注抓取日期；同时引用 `audit-report-20261220.md` 的多源核对 | 注明“厂商材料以量产规格书/承认书为准” |
| **低** | `docs/materials-benchmark-20261220.csv` 作为数据底稿 | 后续导入 `materials.js` 或生成对照表时直接使用；不在构建产物中 | CSV 中 `~` 为近似值；PC44 按旧版 TDK 目录取 25/100/120℃ = 600/300/380，Fi395 的 120℃ 为曲线读数 |

**不建议做**：把跨厂牌号写成“等效可直换”；把 TP4C 当 PC95 的高温替代；用未标来源的第三方转载数值更新站内口径。

---

## 四、来源链接（抓取日 2026-12-20）

**TDK**
- 材质特性 PDF（2022-05）：https://product.tdk.cn/zh/system/files?file=dam/doc/product/ferrite/ferrite/ferrite-core/catalog/ferrite_mn-zn_material_characteristics_zh.pdf
- 产品地图/选型指南：https://product.tdk.cn/zh/products/selectionguide/ferrite-core.html
- PEL95 / PEM95：https://product.tdk.com.cn/zh/techlibrary/productoverview/pel95.html 、https://product.tdk.com.cn/zh/techlibrary/productoverview/pem95.html
- MDT 设计工具：https://www.tdk-electronics.tdk.com/en/180490/design-support/design-tools/ferrite-magnetic-design-tool
- 产品检索：https://product.tdk.com/en/search/ferrite/ferrite/ferrite-core/

**TDG 天通**
- 资料下载中心：https://www.tdgcore.com/technical-support/data-download
- TP4：https://www.tdgcore.com/uploads/file/20220705/1657011085956941.pdf
- TP4A：https://www.tdgcore.com/uploads/file/20220705/1657011112669296.pdf （网页版 https://www.tdgcore.com/en/technical-support/data-download/download4/dodw-209.html）
- TP4C：https://www.tdgcore.com/uploads/file/20220705/1657011155418741.pdf
- TP5：https://www.tdgcore.com/uploads/file/20220705/1657011226715835.pdf

**DMEGC 东磁**
- 功率材料与下载：https://dmegc.de/product.php?id=23
- DMR96 特性 PDF（REV.B，2016-07）：https://irp.cdn-website.com/eb58f5fe/files/uploaded/128-dmr96_material_characteristics_en.pdf
- 软磁铁氧体目录（EE/EPC）：https://chinadmegc.com/product/details/71.html?lang=en
- 新料 DMR95A/95B/96B：https://www.mb-electronic.de/en/technical-news/new-dmegc-ferrite-materials-for-power-applications

**SUMIDA**
- 数据表总览：https://ferrite.sumida.com/knowledge-hub/data-sheets-flyers
- 计算工具：https://ferrite.sumida.com/technical-services/calculation-tools/ 、Steinmetz：https://ferrite.sumida.com/technical-services/calculation-tools/steinmetz/
- 技术文章：https://ferrite.sumida.com/knowledge-hub/publications/
- 标准磁芯：https://ferrite.sumida.com/magnet-cores/standard-cores/
- 数据表示例：Fi324 https://ferrite.sumida.com/fileadmin/media/download/Fi324_2018.pdf ；Fi393 https://ferrite.sumida.com/fileadmin/media/download/Fi393_2018.pdf ；Fi395 https://ferrite.sumida.com/fileadmin/media/download/Fi395_2022-11-23.pdf

---

## 五、下一步（高优先级已落地 2026-12-20）

**已按上表“高”优先级落地并重建验证（未发版）**：
- `src/scripts/data/materials.js` 扩为 8 个牌号（PC44 / PC95 / PC47 / TP4A / DMR44 / DMR95 / DMR96 / Fi395），每项带 `pcv25 / pcv100 / pcv120`、`pcvCond`、`Bsat`、`muiNum`、来源与定位；`tool/app.js` 直接 import 复用，工具下拉、首页材料对照、口径页第 6 节全部联动。
- 材料卡统一显示 **25 / 100 / 120℃ 三点 Pcv**（100 kHz / 200 mT 正弦，Typ.）；DMR96 按规格书另列 **140℃ = 370 mW/cm³**（正式字段 `pcv140`，与 100℃ 同列值、同口径展示：工具规格句 / 首页材料面板 @140℃ / 口径页候选表 4 值）；Fi395 的 120℃ 为曲线读数（≈340，已标 `*`）。
- 口径页新增跨厂候选对照表与 TP4C 警示（低温优化料、100℃ 约 660 mW/cm³，不作 PC95 高温替代）。
- 验证：`npm run build`、`npm run check`、`verify-rebuild.cjs`、`verify-materials-20261220.cjs` 全过；8 个牌号切换、DMR96 保存/刷新/分享恢复、390/360 移动端零溢出、0 console error。

仍待办（中 / 低优先级）：
1. 口径页可继续补“厂商数据来源与选型提示”小节（本轮已把来源/日期写入材料卡与第 6 节表注）；
2. 如需上线，按 `站点说明.md` 第四节打包 `dist/` 并走归属门禁（`WD_OWNER_PASS`）。
