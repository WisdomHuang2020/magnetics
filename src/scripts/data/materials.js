/* ============================================================
 * materials.js —— 磁材 / 骨架 / 设计常量：站内唯一口径源
 * ------------------------------------------------------------
 * 首页「材料对照」与口径页从这里取值，避免多处硬编码漂移。
 * 工具页通过 import 复用 MATERIALS 的数值（muiNum / Bsat），
 * 计算逻辑仍在 tool/app.js（PRESETS / compute 逐行保真）。
 *
 * 数据口径（2026-12-20 厂商公开资料核对）：
 *  · Pcv：100 kHz / 200 mT 正弦，Typ. 值，单位 mW/cm³（= kW/m³）
 *    常规三点取 25℃ / 100℃ / 120℃；DMR96 按规格书另列 pcv140 = 370（与 100℃ 同列值，同口径）
 *    个别材料另有 pcvExtra 注释（如 Fi395 的曲线读数标记）
 *  · Bs：25℃ / 100℃（H≈1194 A/m；SUMIDA 为 1200 A/m，见 bsCond）
 *  · μi：25℃ 初始磁导率及公差；Tc 为居里温度下限
 *  · 跨厂同档仅作选型参考，不能直接互换；量产以规格书 / 承认书为准
 * ============================================================ */

const PCV_COND = '100 kHz / 200 mT 正弦，Typ.';

const M = (o) => {
  const temps = [25, 100, 120, ...(o.pcv140 != null ? [140] : [])];
  return {
    ...o,
    mui: `${o.muiNum} ± ${o.muiTol}%`,
    bs: `${o.bs25} mT @25℃ / ${o.bs100} mT @100℃`,
    tc: `≥ ${o.tcMin}℃`,
    pcv: temps.map(t => o['pcv' + t]).join(' / ') + ' mW/cm³',
    pcvTemps: temps.join('/') + '℃',
    pcvCond: PCV_COND,
    bsCond: o.bsCond || 'H≈1194 A/m'
  };
};

export const MATERIALS = {
  PC44: M({
    name: 'PC44',
    vendor: 'TDK',
    group: '主选 / 升级',
    role: '默认',
    optionLabel: 'PC44（TDK · 默认）',
    muiNum: 2400, muiTol: 25,
    bs25: 510, bs100: 390, Bsat: 0.39,
    tcMin: 215,
    pcv25: 600, pcv100: 300, pcv120: 380,
    note: '本设计默认材料；TDK 2022 版材质表未列 PC44（存量牌号），数值按旧版目录与多源核对。',
    fit: '55 kHz 反激、自然冷却、成本优先',
    source: 'TDK 旧版材质表 + 多源核对（2026-12-20）'
  }),
  PC95: M({
    name: 'PC95',
    vendor: 'TDK',
    group: '主选 / 升级',
    role: '备选',
    optionLabel: 'PC95（TDK · 备选）',
    muiNum: 3300, muiTol: 25,
    bs25: 530, bs100: 410, Bsat: 0.41,
    tcMin: 215,
    pcv25: 350, pcv100: 290, pcv120: 350,
    note: '高温段损耗更低、μi 更高；换料后需按新 μi 重算匝数与气隙。',
    fit: '高温环境、效率优先、允许更高 μi',
    source: 'TDK 材质特性表（2022-05）'
  }),
  PC47: M({
    name: 'PC47',
    vendor: 'TDK',
    group: '主选 / 升级',
    role: '低损耗升级',
    optionLabel: 'PC47（TDK · 低损耗升级）',
    muiNum: 2500, muiTol: 25,
    bs25: 530, bs100: 420, Bsat: 0.42,
    tcMin: 230,
    pcv25: 600, pcv100: 250, pcv120: 360,
    note: '100℃ Pcv 250 为同档更低；μi 2500，换料后需重算匝数与气隙。',
    fit: '100–300 kHz 主变、低损耗升级（需重算）',
    source: 'TDK 材质特性表（2022-05）'
  }),
  TP4A: M({
    name: 'TP4A',
    vendor: '天通 TDG',
    group: '同档候选（换料需重算）',
    role: 'PC44 同档',
    optionLabel: 'TP4A（天通 · PC44 同档）',
    muiNum: 2400, muiTol: 25,
    bs25: 510, bs100: 390, Bsat: 0.39,
    tcMin: 215,
    pcv25: 600, pcv100: 300, pcv120: 400,
    note: '与 PC44 同档，可作第二供应商；不可直接混用，需按新批次 AL 公差复核。',
    fit: 'PC44 同档二供，中频 <300 kHz',
    source: '天通 TDG 材料特性表（2022-07）'
  }),
  DMR44: M({
    name: 'DMR44',
    vendor: '东磁 DMEGC',
    group: '同档候选（换料需重算）',
    role: 'PC44 同档',
    optionLabel: 'DMR44（东磁 · PC44 同档）',
    muiNum: 2400, muiTol: 25,
    bs25: 510, bs100: 400, Bsat: 0.40,
    tcMin: 215,
    pcv25: 600, pcv100: 300, pcv120: 380,
    note: '与 PC44 同档，可作第二供应商；Bs 100℃ 400 mT 略高于 PC44。',
    fit: 'PC44 同档二供，中频通用',
    source: '东磁 DMEGC 承认书（2022-09）'
  }),
  DMR95: M({
    name: 'DMR95',
    vendor: '东磁 DMEGC',
    group: '同档候选（换料需重算）',
    role: 'PC95 同档',
    optionLabel: 'DMR95（东磁 · PC95 同档）',
    muiNum: 3300, muiTol: 25,
    bs25: 530, bs100: 410, Bsat: 0.41,
    tcMin: 215,
    pcv25: 350, pcv100: 310, pcv120: 350,
    note: '与 PC95 同档；100℃ Pcv 310 略高于 TDK PC95（290）。',
    fit: 'PC95 同档，宽温主变',
    source: '东磁 DMEGC 材料特性表'
  }),
  DMR96: M({
    name: 'DMR96',
    vendor: '东磁 DMEGC',
    group: '同档候选（换料需重算）',
    role: '宽温高 Bs',
    optionLabel: 'DMR96（东磁 · 宽温高 Bs）',
    muiNum: 3300, muiTol: 25,
    bs25: 540, bs100: 430, Bsat: 0.43,
    tcMin: 215,
    pcv25: 290, pcv100: 280, pcv120: 320, pcv140: 370,
    note: '宽温 -20~140℃，Bs 更高、100℃ Pcv 280、140℃ Pcv 370；换料后重算匝数/气隙并复核饱和余量。',
    fit: '宽温 -20~140℃、高 Bs 或效率优先',
    source: '东磁 DMEGC 材料特性表 REV.B（2016-07）'
  }),
  Fi395: M({
    name: 'Fi395',
    vendor: 'SUMIDA',
    group: '同档候选（换料需重算）',
    role: '宽温低损',
    optionLabel: 'Fi395（SUMIDA · 宽温低损）',
    muiNum: 2600, muiTol: 25,
    bs25: 530, bs100: 415, Bsat: 0.415,
    bsCond: 'H≈1200 A/m',
    tcMin: 235,
    pcv25: '≈380', pcv100: '≈310', pcv120: '≈340*',
    pcvExtra: '*120℃ 为数据表曲线读数（非表列典型值）',
    note: '25–160℃ 恒低损；Bs 测试条件为 H≈1200 A/m；数值为数据表典型值/曲线读数。',
    fit: '25–160℃ 宽温通用、恒低损',
    source: 'SUMIDA 数据表（2022-11）'
  })
};

export const CORE = {
  code: 'EE1610',
  Ae: '40.36 mm²',
  Le: '36.05 mm',
  window: '10.25 × 5.50 mm',
  dims: 'A=16.2 B=7.5 C=9.8 D=3.9 E≥11.5 F=5.4 (mm)',
  bobbin: 'PIN 跨距 21.0 ± 0.1 / 总宽 24.0 / PIN 间距 3.8 ± 0.1 (mm)'
};

export const DESIGN = {
  code: 'V03',
  vac: '120 Vac',
  freq: '55 kHz',
  targetDb: '0.300 T',
  L: '1.10 mH',
  Np: '77 T',
  Ns: '35 T',
  n: '2.20',
  gap: '0.258 mm',
  stack: '2.30 mm',
  fill: '41.8 %',
  LkMax: '30 µH MAX',
  windings: '4 组 · N1–N4',
  structure: '三明治夹绕（N1 → N2 → N3 → N4，层间各 2T 胶带）'
};

export const CHECKS = [
  { k: '窗口径向占用', v: '41.8 %', limit: '< 100 %', ok: true },
  { k: '实际 ΔB', v: '0.300 T', limit: '≤ 0.30 T（目标）', ok: true },
  { k: '气隙 g', v: '0.258 mm', limit: '工程可磨范围', ok: true },
  { k: '漏感 Lk', v: '≤ 30 µH', limit: '由三明治夹绕保证', ok: true }
];
