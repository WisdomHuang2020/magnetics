"use strict";
import { MATERIALS } from "../data/materials.js";
/* ============ 预设参数：EE1610 反激变压器（V03） ============ */
const PRESETS = {
  V03:{code:"V03",title:"EE1610_1.1mH · 55 kHz · 匝比 2.2",L:1.1,Lk:30,dB:0.3,Jp:5,Js:10,f:55,
    wind:[
      {name:"N1",role:"原边内段",wire:"2UEW",d:0.23,strands:1,pinIn:3,pinOut:2,turns:34,dir:"顺时针",tape:2,style:"密绕",note:"起绕层；PIN2 为原边抽头"},
      {name:"N2",role:"副边",wire:"TIW-B",d:0.28,strands:1,pinIn:6,pinOut:7,turns:35,dir:"顺时针",tape:2,style:"密绕",note:"三层绝缘线；匝比 2.2"},
      {name:"N3",role:"辅助绕组",wire:"2UEW",d:0.15,strands:1,pinIn:4,pinOut:5,turns:50,dir:"顺时针",tape:2,style:"均绕",note:"频率降为 55 kHz"},
      {name:"N4",role:"原边外段",wire:"2UEW",d:0.23,strands:1,pinIn:2,pinOut:1,turns:43,dir:"顺时针",tape:2,style:"密绕",note:"43T 使 Np=77T / Ns=35T"}
    ]}
};
const BASE = {vac:120,tol:5,Ae:40.36,Le:36.05,mui:2400,Bsat:0.39,winW:10.25,winH:5.50,tapeW:9.5,tapeT:0.055,en:0.04,tiw:0.15,k:1.06,rho:0.0224};
/* 磁芯材料库：数值唯一来源 data/materials.js（Pcv 常规 25/100/120℃，DMR96 另含 140℃；100 kHz / 200 mT 正弦 Typ.） */
const MATS = Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, {
  mui: m.muiNum, muiTol: m.muiTol, Bsat: m.Bsat, bs: m.bs, Tc: m.tc,
  pcv: m.pcv, pcvTemps: m.pcvTemps, pcvCond: m.pcvCond, vendor: m.vendor
}]));
let MAT = "PC44";           // 当前材料牌号（选「自定义」时保留上一次牌号用于标注）
const COLORS = ["#2563eb","#dc2626","#16a34a","#7c3aed","#0891b2","#ea580c","#db2777","#65a30d"];
const MU0 = 4*Math.PI*1e-7;

let S = null;              // 当前状态
let selected = -1;         // 高亮绕组索引
let activeTab = "stack";
let calc = null;           // 计算结果

function freshState(code){
  const p = PRESETS[code];
  return Object.assign({},BASE,{
    code:p.code,title:p.title,f:p.f,L:p.L,Lk:p.Lk,dB:p.dB,Jp:p.Jp,Js:p.Js,
    mat:"PC44",
    wind:p.wind.map(w=>Object.assign({},w)),custom:false
  });
}
/* 材料牌号随状态持久化：老存档/老分享链接没有 mat 字段时，按 μi/Bsat 反推 */
function inferMat(s){
  if(!s) return "PC44";
  if(s.mat && (s.mat==="custom" || MATS[s.mat])) return s.mat;
  if(s.mui!=null && s.Bsat!=null){
    for(const k of Object.keys(MATS)){
      if(Math.abs(s.mui-MATS[k].mui)<1 && Math.abs(s.Bsat-MATS[k].Bsat)<0.005) return k;
    }
    return "custom";
  }
  return "PC44";
}
function syncMatFromState(){
  const name=inferMat(S);
  MAT = MATS[name] ? name : "自定义";
  const sel=$("p_mat"); if(sel) sel.value = MATS[name] ? name : "custom";
}
function $(id){return document.getElementById(id)}
function num(id){const v=parseFloat($(id).value);return isFinite(v)?v:0}
function fmt(v,n=2){return (isFinite(v)?v:0).toFixed(n)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function notify(msg){const n=$("notif");n.textContent=msg;n.classList.add("show");clearTimeout(n._t);n._t=setTimeout(()=>n.classList.remove("show"),1900)}

/* ============ 计算 ============ */
function wireOuter(w){return w.d + (w.wire.toUpperCase().indexOf("TIW")>=0 ? S.tiw : S.en)}
function windingCalc(w){
  const dOut=Math.max(.01,wireOuter(w)), tpl=Math.max(1,Math.floor(Math.max(1,S.winW)/(dOut*Math.max(1,S.k))));
  const layers=Math.max(1,Math.ceil(Math.max(0,w.turns)/tpl));
  const thk=layers*dOut;
  const acu=Math.max(1e-6,Math.PI*Math.pow(Math.max(.01,w.d)/2,2)*Math.max(1,w.strands));
  // 平均匝长：骨架内孔 4.4 x 10.2 mm，按各层中心径向距离递增
  let r=0,len=0;
  for(let i=0;i<layers;i++){
    r+=dOut/2;
    const mlt=2*(4.4+10.2)+2*Math.PI*r;   // mm
    len+=mlt*Math.max(0,Math.min(tpl,w.turns-i*tpl))/1000; // m
    r+=dOut/2;
  }
  const R=S.rho*len/acu;
  const J=(w.role.indexOf("副边")>=0)?S.Js:S.Jp;
  const Imax=J*acu;
  return {dOut,tpl,layers,thk,acu,len,R,J,Imax,Pcu:Imax*Imax*R,
          tapeThk:(w.tape||0)*S.tapeT};
}
function compute(){
  const W=S.wind;
  const pri=W.filter(w=>w.role.indexOf("原边")>=0);
  const sec=W.find(w=>w.role.indexOf("副边")>=0);
  const aux=W.find(w=>w.role.indexOf("辅助")>=0);
  const Np=Math.max(1,pri.reduce((a,w)=>a+w.turns,0)), Ns=sec?sec.turns:0, Na=aux?aux.turns:0;
  const n=Ns>0?Np/Ns:0;
  const L=Math.max(1e-6,S.L/1000), Ae=Math.max(1e-9,S.Ae*1e-6), Le=Math.max(1e-6,S.Le/1000), f=Math.max(1,S.f*1000);
  const AL=L/(Np*Np);
  const mue=L*Le/(MU0*Np*Np*Ae);
  const gap=Math.max(0,MU0*Np*Np*Ae/L - Le/Math.max(1,S.mui))*1000; // mm
  const Vin=Math.max(1,S.vac*Math.SQRT2);
  const D=Math.min(0.75,S.dB*Np*Ae*f/Vin);
  const dBactual=Vin*D/(Np*Ae*f);
  const dI=dBactual*Np*Ae/L;
  const E=0.5*L*dI*dI;
  const parts=W.map(w=>Object.assign({},w,windingCalc(w)));
  const stack=parts.reduce((a,p)=>a+p.thk+p.tapeThk,0);
  const cuArea=parts.reduce((a,p)=>a+p.turns*p.acu,0);
  const totalLen=parts.reduce((a,p)=>a+p.len,0);
  const totalR=parts.reduce((a,p)=>a+p.R,0);
  const totalPcu=parts.reduce((a,p)=>a+p.Pcu,0);
  const fillR=stack/Math.max(.01,S.winH), fillCu=cuArea/Math.max(1,S.winW*S.winH);
  const sandwich=(()=>{
    if(pri.length<2)return false;
    const idx=pri.map(w=>W.indexOf(w)).sort((a,b)=>a-b);
    const secIdx=W.indexOf(sec);
    return secIdx>idx[0] && secIdx<idx[idx.length-1];
  })();
  calc={pri,sec,aux,Np,Ns,Na,n,L,Ae,Le,f,AL,mue,gap,Vin,D,dBactual,dI,E,parts,stack,
        cuArea,totalLen,totalR,totalPcu,fillR,fillCu,sandwich};
  return calc;
}

/* ============ 结果面板 ============ */
function ri(label,value,cls=""){return `<div class="ri ${cls}"><div class="l">${label}</div><div class="v">${value}</div></div>`}
function renderResults(){
  const c=calc;
  $("resElec").innerHTML =
    ri("原边总匝数 Np (N1+N4)",c.Np+" T","hl")+
    ri("副边 / 辅助 Ns / Na",c.Ns+" / "+c.Na+" T")+
    ri("匝比 n = Np/Ns",fmt(c.n,2))+
    ri("电感量 L (1--3脚)",fmt(S.L,2)+" mH")+
    ri("感量范围 ±"+S.tol+"%",fmt(S.L*(1-S.tol/100),3)+" ~ "+fmt(S.L*(1+S.tol/100),3)+" mH")+
    ri("AL = L / Np²",fmt(c.AL*1e9,1)+" nH/T²")+
    ri("有效磁导率 μe",fmt(c.mue,1))+
    ri("中柱等效气隙 g",fmt(c.gap,3)+" mm")+
    ri("母线 Vin(DC)",fmt(c.Vin,1)+" V")+
    ri("占空比 D @目标ΔB",fmt(c.D*100,1)+" %")+
    ri("实际 ΔB",fmt(c.dBactual,3)+" T",c.dBactual>S.Bsat?"bad":(c.dBactual>0.3?"warn":"ok"))+
    ri("峰值电流变化 ΔI",fmt(c.dI,3)+" A")+
    ri("储能 ½L·ΔI²",fmt(c.E*1e6,1)+" µJ")+
    ri("漏感上限 Lk",S.Lk+" µH MAX");
  $("resWind").innerHTML =
    ri("径向堆叠总厚",fmt(c.stack,2)+" mm")+
    ri("窗口径向占用",fmt(c.fillR*100,1)+" %",c.fillR>1?"bad":(c.fillR>.8?"warn":"ok"))+
    ri("铜截面积合计",fmt(c.cuArea,3)+" mm²")+
    ri("窗口铜占比",fmt(c.fillCu*100,1)+" %")+
    ri("漆包线总长",fmt(c.totalLen,2)+" m")+
    ri("绕组总 DCR@100℃",fmt(c.totalR,3)+" Ω")+
    ri("铜损估算 ΣI²R",fmt(c.totalPcu,3)+" W")+
    ri("层间胶带总圈",""+S.wind.reduce((a,w)=>a+(w.tape||0),0)+" T");

  const ck=[];
  const push=(t,msg)=>ck.push(`<div class="ck ${t}"><b>${t==="e"?"✕":t==="w"?"!":"✓"}</b><span>${msg}</span></div>`);
  if(c.sandwich)push("","原边 N1 / N4 分列最内与最外，副边夹在中间 → 三明治夹绕，有利于压低漏感（规格上限 "+S.Lk+" µH）");
  else push("w","原边未分列副边两侧，非三明治结构，漏感通常上升；可用表格 ↑↓ 调整层序");
  if(c.fillR>1)push("e","径向堆叠 "+fmt(c.stack,2)+" mm 超过窗口 "+fmt(S.winH,2)+" mm，绕不下：需减匝数 / 细线 / 加宽骨架");
  else if(c.fillR>.8)push("w","窗口径向占用 "+fmt(c.fillR*100,1)+"%，偏高，量产需留浸漆与胶带余量");
  else push("","窗口径向占用 "+fmt(c.fillR*100,1)+"%，在可绕范围内");
  if(c.dBactual>S.Bsat)push("e","ΔB "+fmt(c.dBactual,3)+" T 超过 "+MAT+" Bsat@100℃ "+S.Bsat+" T，磁芯有饱和风险");
  else push("","ΔB "+fmt(c.dBactual,3)+" T，低于 "+MAT+" Bsat@100℃ "+S.Bsat+" T");
  const sec=c.sec;
  if(!sec||sec.wire.toUpperCase().indexOf("TIW")<0)push("w","副边未使用 TIW-B 三层绝缘线，P-S 2.5 kVac 需靠挡墙/胶带额外保证");
  else push("","副边 "+sec.name+" 使用 TIW-B 三层绝缘线，层间各 "+sec.tape+"T 胶带，对应 P-S 2.5 kVac");
  if(S.wind.some(w=>(w.tape||0)<2))push("w","存在绕组层间胶带 < 2T，未满足每层 2T 胶带的绝缘要求");
  else push("","每个绕组后均包 2T 胶带（9.5 mm 宽），满足层间绝缘要求");
  const overload=c.parts.filter(p=>p.tpl<1||p.dOut>S.winH);
  if(overload.length)push("e","线径过大或窗口宽不足："+overload.map(p=>p.name).join("、"));
  push("","电流密度按初级 "+S.Jp+" / 次级 "+S.Js+" A/mm² 估算；铜损为 Σ(J·Acu)²·R，非实际工况 RMS 值");
  $("checks").innerHTML=ck.join("");

  const p0=c.parts[0]||{tpl:0,layers:0,dOut:0};
  $("process").innerHTML=[
    ["1. 原边匝数","Np = "+c.pri.map(w=>w.name+"("+w.turns+"T)").join(" + ")+" = <b>"+c.Np+" T</b><br>电感测试脚位 1--3，即 N4(2-1) 与 N1(3-2) 串联"],
    ["2. 匝比","n = Np / Ns = "+c.Np+" / "+c.Ns+" = <b>"+fmt(c.n,3)+"</b>"+(c.Na?"；辅助比 Na/Ns = "+fmt(c.Na/c.Ns,3):"")],
    ["3. 电感常数 AL","AL = L / Np² = "+(S.L/1000).toExponential(3)+" / "+c.Np+"² = <b>"+fmt(c.AL*1e9,1)+" nH/T²</b>"],
    ["4. 有效磁导率","μe = L·Le /(μ0·Np²·Ae) = "+fmt(c.mue,1)+"，μ0=4π×10⁻⁷"],
    ["5. 中柱气隙","g ≈ μ0·Np²·Ae / L − Le/μi = <b>"+fmt(c.gap,3)+" mm</b>（忽略边缘效应与气隙扩散）"],
    ["6. 占空比 / ΔB","Vin(dc) = Vac×√2 = "+fmt(c.Vin,1)+" V；D = ΔB·Np·Ae·f / Vin = <b>"+fmt(c.D*100,1)+" %</b><br>ΔB = Vin·D/(Np·Ae·f) = <b>"+fmt(c.dBactual,3)+" T</b>；ΔI = ΔB·Np·Ae/L = "+fmt(c.dI,3)+" A"],
    ["7. 每层匝数","tpl = ⌊窗口宽 /(线外径×排线系数)⌋ = ⌊"+S.winW+"/("+fmt(p0.dOut,3)+"×"+S.k+")⌋ = <b>"+p0.tpl+" 匝/层</b>；层数 = ⌈T/tpl⌉"],
    ["8. 径向堆叠","Σ(层数×线外径) + Σ(胶带圈数×单圈厚) = <b>"+fmt(c.stack,2)+" mm</b>；占用 = 堆叠/窗口高 = "+fmt(c.fillR*100,1)+" %"],
    ["9. 线长与铜损","MLT(r) ≈ 2×(4.4+10.2) + 2πr (mm)；总长 <b>"+fmt(c.totalLen,2)+" m</b><br>R = ρ·l/Acu，ρ="+S.rho+" Ω·mm²/m；ΣR = "+fmt(c.totalR,3)+" Ω；Pcu = Σ(J·Acu)²·R = "+fmt(c.totalPcu,3)+" W"]
  ].map(([t,b])=>`<div class="step-item"><b>${t}</b><div class="fm">${b}</div></div>`).join("");

  $("structNote").innerHTML="由内到外：" + S.wind.map((w,i)=>`<span class="pill" style="background:${COLORS[i%COLORS.length]}22;color:${COLORS[i%COLORS.length]}">${i+1}. ${esc(w.name)} ${w.turns}T</span>`).join(" → ")+
    "<br><br>绕线结构为 N1 / TAPE 2TS / N2 / TAPE 2TS / N3 / TAPE 2TS / N4 / TAPE 2TS，胶带宽 9.5 mm。原边 N1(3-2) 与 N4(2-1) 在 PIN2 串联，分列最内最外夹住副边，属三明治夹绕法。";
  $("tagPreset").innerHTML="版本 <b>"+S.code+(S.custom?" · 自定义":"")+"</b>";
  $("tagStruct").innerHTML="结构 <b>"+(c.sandwich?"三明治夹绕":"普通分层")+"</b>";
  $("vizHint").innerHTML= activeTab==="three"
    ? "<b>3D 操作</b>：按住左键拖动旋转，滚轮缩放；勾选「半剖」切掉前半部分看内部绕组；「爆炸展开」把每层沿竖直方向拉开；点击绕组层可高亮并同步右侧信息。模型按 EE1610 磁芯尺寸（16.2×9.8×7.5 mm）与骨架尺寸重建，胶带层为 2T 聚酯薄膜示意。"
    : (c.sandwich
      ? "<b>结构判读</b>：这是三明治夹绕（sandwich winding）——原边拆成 N1、N4 两段分处最内与最外，副边 N2 与辅助 N3 夹在中间，增大原副边耦合、降低漏感（设计上限 "+S.Lk+" µH max）。每层之间的 2T 胶带同时承担层间 1.5 kVac 绝缘。"
      : "<b>层叠顺序</b>：由下（贴骨架，最内层）向上（最外层）。可用下方表格的 ↑↓ 调整顺序，观察 3D 与漏感结构提示的变化。");
}

/* ============ 表格 ============ */
function renderTable(){
  const fields=[["name","w-name","text","绕组名"],["role","","text","角色"],["wire","","text","线规"],["d","","number","线径 mm"],["strands","","number","股数"],["pinIn","","number","进线脚"],["pinOut","","number","出线脚"],["turns","","number","圈数 T"],["dir","","text","绕向"],["tape","","number","层间胶带 T"],["style","","text","绕法"]];
  $("wbody").innerHTML=S.wind.map((w,i)=>{
    const p=calc.parts[i];
    let tds=`<td><b>${i+1}</b></td><td><span class="swatch" style="background:${COLORS[i%COLORS.length]}"></span><input class="w-name" aria-label="第${i+1}层 绕组名" data-i="${i}" data-f="name" type="text" value="${esc(w.name)}"></td>`;
    fields.slice(1).forEach(([f,cls,type,label])=>{
      tds+=`<td><input class="${cls}" aria-label="第${i+1}层 ${label}" data-i="${i}" data-f="${f}" type="${type}" ${type==="number"?'step="any"':''} value="${esc(w[f])}"></td>`;
    });
    tds+=`<td>${p.tpl}</td><td>${p.layers}</td><td>${fmt(p.thk,2)}</td>`;
    tds+=`<td><input class="w-note" aria-label="第${i+1}层 备注" data-i="${i}" data-f="note" type="text" value="${esc(w.note)}"></td>`;
    tds+=`<td><div class="rowbtns"><button data-act="up" data-i="${i}" aria-label="上移第${i+1}层" title="上移" ${i===0?"disabled":""}>↑</button><button data-act="down" data-i="${i}" aria-label="下移第${i+1}层" title="下移" ${i===S.wind.length-1?"disabled":""}>↓</button><button data-act="del" data-i="${i}" aria-label="删除第${i+1}层" title="删除" ${S.wind.length<=1?"disabled":""}>×</button></div></td>`;
    return `<tr class="${selected===i?"sel":""}">${tds}</tr>`;
  }).join("");
  $("legend").innerHTML=S.wind.map((w,i)=>`<span><i style="background:${COLORS[i%COLORS.length]}"></i>${esc(w.name)} · ${esc(w.role)} · ${w.turns}T · Φ${fmt(w.d,2)}</span>`).join("")+`<span><i style="background:var(--tape)"></i>层间胶带 2T / 9.5 mm</span><span><i style="background:var(--core)"></i>EE1610 磁芯</span><span><i style="background:var(--bobbin)"></i>胶木骨架 / PIN</span>`;
}
function markCustom(){S.custom=true;$("tagPreset").innerHTML="版本 <b>"+S.code+" · 自定义</b>"}

/* ============ Canvas 公共 ============ */
function setupCanvas(cv,h){
  // 统一取 .canvas-wrap 宽度：隐藏的 tab 内 canvas 也能按正确尺寸绘制，便于打印/导出
  const wrap=document.querySelector(".canvas-wrap");
  const w=Math.max(360,(wrap.clientWidth||640)-24);
  const dpr=window.devicePixelRatio||1;
  cv.style.height=h+"px";
  cv.width=Math.max(360,w)*dpr;cv.height=h*dpr;
  const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w:Math.max(360,w),h};
}
let hitStack=[],hitSection=[];
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function shade(hex,k){
  const c=hex.replace("#","");const r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16);
  return `rgb(${Math.min(255,Math.round(r*k))},${Math.min(255,Math.round(g*k))},${Math.min(255,Math.round(b*k))})`;
}
function labelBox(ctx,x,y,text,color,align="left"){
  ctx.font="11px 'Microsoft YaHei',sans-serif";const w=ctx.measureText(text).width+12;
  const bx=align==="right"?x-w:x;
  ctx.fillStyle="rgba(255,255,255,.93)";ctx.strokeStyle=color;ctx.lineWidth=1;
  roundRect(ctx,bx,y-12,w,17,4);ctx.fill();ctx.stroke();
  ctx.fillStyle=color;ctx.fillText(text,bx+6,y);
}

/* ============ 视图 1：绕制层叠剖面（径向展开） ============ */
function renderStack(){
  const cv=$("cvStack"),{ctx,w,h}=setupCanvas(cv,430);
  ctx.clearRect(0,0,w,h);
  const L=118,R=Math.min(206,Math.max(170,w*0.28)),x0=L,x1=w-R,plotW=x1-x0;
  const top=44,bot=h-46,plotH=bot-top;
  ctx.font="12px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#4E5969";
  ctx.fillText("绕制层叠剖面 · 由内向外（贴骨架 → 最外层）",14,24);
  ctx.font="10.5px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#86909C";
  ctx.fillText("条带高度按实际径向厚度成比例（胶带层已放大到可见）",14,39);
  // 骨架 / 中柱
  ctx.fillStyle="#ded7c4";ctx.fillRect(x0-26,bot,plotW+52,13);
  ctx.fillStyle="#4b5563";ctx.fillRect(x0-26,bot+13,plotW+52,10);
  ctx.fillStyle="#6b7280";ctx.font="10.5px 'Microsoft YaHei',sans-serif";ctx.fillText("骨架管壁",x0-24,bot+10);
  ctx.fillText(MAT+" 中柱",x0-24,bot+21);
  // 层带
  const items=[];
  calc.parts.forEach((p,i)=>{
    items.push({type:"w",i,p,thk:p.thk});
    if(p.tapeThk>0)items.push({type:"t",i,p,thk:p.tapeThk});
  });
  const minH=13,totalMin=items.reduce((a,it)=>a+Math.max(minH,it.thk/calc.stack*plotH*0.8),0);
  const scale=Math.min(1,(plotH-8)/totalMin);
  let y=bot;hitStack=[];
  items.forEach(it=>{
    const bh=Math.max(minH,it.thk/calc.stack*plotH*0.8*scale);
    y-=bh;
    const col=COLORS[it.i%COLORS.length];
    if(it.type==="w"){
      const p=it.p,alpha=selected<0||selected===it.i?1:.32;
      ctx.globalAlpha=alpha;
      ctx.fillStyle=shade(col,1.08);ctx.fillRect(x0,y,plotW,bh);
      ctx.strokeStyle=col;ctx.lineWidth=selected===it.i?2.5:1;ctx.strokeRect(x0+.5,y+.5,plotW-1,bh-1);
      // 匝点纹理：按每层匝数示意
      const rows=Math.min(3,Math.max(1,p.layers)),cols=Math.min(28,Math.max(6,p.tpl));
      const gap=plotW/(cols+1),ry=bh/(rows+1);
      ctx.fillStyle=shade(col,.55);
      for(let r=1;r<=rows;r++)for(let c=1;c<=cols;c++){
        const rad=Math.min(2.6,gap*.28,bh/(rows+2)*.32);
        if(rad<.7)break;
        ctx.beginPath();ctx.arc(x0+c*gap,y+r*ry,rad,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
      // 左：层序 + 径向
      ctx.fillStyle=selected===it.i?col:"#4E5969";ctx.font="bold 11px 'Microsoft YaHei',sans-serif";
      ctx.fillText("L"+(it.i+1),14,y+bh/2+4);
      // 右侧标注卡与对应条带中心水平对齐
      const ly=y+bh/2,bx=x1+8,bw=Math.max(120,R-16);
      ctx.globalAlpha=(selected<0||selected===it.i)?1:.45;
      ctx.strokeStyle=col;ctx.lineWidth=1;ctx.setLineDash([2,2]);
      ctx.beginPath();ctx.moveTo(x1,ly);ctx.lineTo(bx,ly);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="rgba(255,255,255,.96)";ctx.strokeStyle=(selected===it.i)?col:"#dce3ed";
      roundRect(ctx,bx,ly-15,bw,44,5);ctx.fill();ctx.stroke();
      ctx.fillStyle=(selected===it.i)?col:"#1D2129";ctx.font="bold 11px 'Microsoft YaHei',sans-serif";
      ctx.fillText(`${p.name} ${p.turns}T · Φ${fmt(p.d,2)}`,bx+6,ly);
      ctx.fillStyle="#4E5969";ctx.font="10px 'Microsoft YaHei',sans-serif";
      ctx.fillText(`${p.role} · ${p.wire} · ${p.pinIn}→${p.pinOut}脚`,bx+6,ly+13);
      ctx.fillStyle="#86909C";
      ctx.fillText(`${p.layers}层×${p.tpl}T/层 · ${fmt(p.thk,2)}mm · 胶带${p.tape}T`,bx+6,ly+26);
      ctx.globalAlpha=1;
      hitStack.push({y0:y-2,y1:y+bh+2,i:it.i});
    }else{
      ctx.globalAlpha=selected<0||selected===it.i?1:.35;
      ctx.fillStyle="rgba(224,168,59,.30)";ctx.fillRect(x0,y,plotW,bh);
      ctx.strokeStyle="#c8902a";ctx.setLineDash([4,3]);ctx.lineWidth=1;ctx.strokeRect(x0+.5,y+.5,plotW-1,bh-1);ctx.setLineDash([]);
      ctx.fillStyle="#9a6b12";ctx.font="10px 'Microsoft YaHei',sans-serif";
      ctx.fillText(`TAPE ${it.p.tape}TS / ${S.tapeW} mm`,x0+6,y+bh/2+3.5);
      ctx.globalAlpha=1;
      hitStack.push({y0:y-2,y1:y+bh+2,i:it.i});
    }
  });
  // 径向箭头
  ctx.strokeStyle="#0f4c81";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x0-46,top);ctx.lineTo(x0-46,bot);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x0-50,top+7);ctx.lineTo(x0-46,top);ctx.lineTo(x0-42,top+7);ctx.stroke();
  ctx.save();ctx.translate(x0-58,bot-4);ctx.rotate(-Math.PI/2);ctx.fillStyle="#0f4c81";ctx.font="10.5px 'Microsoft YaHei',sans-serif";ctx.fillText("内 → 外 / 径向",0,0);ctx.restore();
  // 尺寸
  ctx.fillStyle="#86909C";ctx.font="10.5px 'Microsoft YaHei',sans-serif";
  ctx.fillText(`绕线窗口宽 ${S.winW} mm · 可用径向高 ${S.winH} mm · 实占 ${fmt(calc.stack,2)} mm`,x0,bot+40);
}

/* ============ 视图 2：骨架截面（同心层俯视） ============ */
function renderSection(){
  const cv=$("cvSection"),{ctx,w,h}=setupCanvas(cv,430);
  ctx.clearRect(0,0,w,h);
  ctx.font="12px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#4E5969";
  ctx.fillText("骨架截面俯视 · 同心绕组层 / 磁芯中柱",14,24);
  ctx.font="10.5px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#86909C";
  ctx.fillText("每圈为绕组的一个径向层；胶带为黄色细环；点击环带查看层信息",14,39);
  const listW=Math.min(205,w*0.28),cx=(w-listW)/2+18,cy=h/2+8;
  const pxPerMm=Math.min(13,(h-110)/ (10.2+2*(calc.stack+2)),(w-listW-90)/(4.4+2*(calc.stack+2)));
  const ax=4.4,bz=10.2; // 骨架内孔 mm
  hitSection=[];
  function ring(r0,r1,color,alpha,meta){
    const X=cx-(ax/2+r1)*pxPerMm,Y=cy-(bz/2+r1)*pxPerMm;
    const W=(ax+2*r1)*pxPerMm,H=(bz+2*r1)*pxPerMm;
    const xI=cx-(ax/2+r0)*pxPerMm,yI=cy-(bz/2+r0)*pxPerMm;
    const wI=(ax+2*r0)*pxPerMm,hI=(bz+2*r0)*pxPerMm;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.rect(X,Y,W,H);ctx.rect(xI,yI,wI,hI);
    ctx.fillStyle=color;ctx.fill("evenodd");
    ctx.strokeStyle=shade(color,.7);ctx.lineWidth=1;ctx.strokeRect(X,Y,W,H);
    ctx.restore();
    if(meta)hitSection.push({X,Y,W,H,xI,yI,wI,hI,meta,r0,r1});
  }
  // 磁芯外框（两片 E 的窗口）
  ring(calc.stack+1.6,calc.stack+3.2,"#4b5563",1,null);
  // 骨架管壁
  ring(-0.45,0,"#ded7c4",1,null);
  // 中柱
  ctx.fillStyle="#5a6472";ctx.fillRect(cx-ax/2*pxPerMm,cy-bz/2*pxPerMm,ax*pxPerMm,bz*pxPerMm);
  ctx.fillStyle="#fff";ctx.font="10px 'Microsoft YaHei',sans-serif";ctx.textAlign="center";
  ctx.fillText(MAT,cx,cy-2);ctx.fillText("中柱",cx,cy+11);ctx.textAlign="left";
  // 绕组层
  let r=0;
  calc.parts.forEach((p,i)=>{
    const col=COLORS[i%COLORS.length];
    ring(r,r+p.thk,col,selected<0||selected===i?1:.28,{i,p,r0:r,r1:r+p.thk});
    r+=p.thk;
    if(p.tapeThk>0){ring(r,r+p.tapeThk,"#e0a83b",.85,{i,p,tape:true});r+=p.tapeThk;}
  });
  // 气隙标识
  ctx.strokeStyle="#d13b3b";ctx.setLineDash([3,3]);ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(cx-ax/2*pxPerMm-4,cy);ctx.lineTo(cx+ax/2*pxPerMm+4,cy);ctx.stroke();ctx.setLineDash([]);
  labelBox(ctx,cx+ax/2*pxPerMm+6,cy-4,`中柱气隙 g ≈ ${fmt(calc.gap,3)} mm`,"#d13b3b");
  // 尺寸线
  ctx.strokeStyle="#86909C";ctx.lineWidth=1;ctx.fillStyle="#4E5969";ctx.font="10.5px 'Microsoft YaHei',sans-serif";
  const yy=cy-(bz/2+calc.stack+3.2)*pxPerMm-10;
  ctx.beginPath();ctx.moveTo(cx-(ax/2+calc.stack+3.2)*pxPerMm,yy);ctx.lineTo(cx+(ax/2+calc.stack+3.2)*pxPerMm,yy);ctx.stroke();
  ctx.fillText("磁芯 A = 16.2 mm",cx-40,yy-4);
  // 右侧层清单
  const lx=w-listW+6;let ly=58;
  ctx.fillStyle="#0f4c81";ctx.font="bold 11.5px 'Microsoft YaHei',sans-serif";ctx.fillText("由内向外的层序",lx,ly);ly+=16;
  calc.parts.forEach((p,i)=>{
    const col=COLORS[i%COLORS.length];
    ctx.fillStyle=col;roundRect(ctx,lx,ly-9,10,10,2);ctx.fill();
    ctx.fillStyle=selected===i?col:"#1D2129";ctx.font=(selected===i?"bold ":"")+"11px 'Microsoft YaHei',sans-serif";
    ctx.fillText(`${i+1}. ${p.name} ${p.turns}T  Φ${fmt(p.d,2)}`,lx+15,ly);
    ctx.fillStyle="#86909C";ctx.font="10px 'Microsoft YaHei',sans-serif";
    ctx.fillText(`   ${p.layers} 层 × ${p.tpl} T/层 · 厚 ${fmt(p.thk,2)} mm + 胶带 ${p.tape}T`,lx+15,ly+13);
    ly+=33;
  });
  ly+=4;ctx.fillStyle="#4E5969";ctx.font="10.5px 'Microsoft YaHei',sans-serif";
  ctx.fillText("窗口占用（径向）",lx,ly);ly+=15;
  ctx.fillStyle=calc.fillR>1?"#d13b3b":"#0d8a4f";ctx.font="bold 15px 'Microsoft YaHei',sans-serif";
  ctx.fillText(fmt(calc.fillR*100,1)+" %",lx,ly);ly+=17;
  ctx.fillStyle="#86909C";ctx.font="10px 'Microsoft YaHei',sans-serif";
  ctx.fillText(`堆叠 ${fmt(calc.stack,2)} / 可用 ${S.winH} mm`,lx,ly);
}

/* ============ 视图 3：手写 3D 渲染器（无外部依赖，可离线） ============
   坐标：y = 绕线轴（竖直，PIN 朝下），x = 磁芯宽度方向，z = 磁芯厚度方向。
   磁芯两片 E 沿 y 上下对合、中柱磨气隙；绕组层为套在中柱上的同心矩形筒。 */
const V3={yaw:-0.62,pitch:0.34,zoom:1,spin:false,raf:0,drag:false,dx:0,dy:0,lx:0,ly:0,moved:0};
const GEO={A:16.2,C:9.8,D:3.9,holeX:4.4,holeZ:10.2,coreHalf:8.1,coreZ:4.9,sideX:6.6,plateY:6.0,plateTop:8.4};
let hit3d=[];
function setView(y,p){V3.yaw=y;V3.pitch=p}
function toggleSpin(){
  V3.spin=$("ckSpin").checked;
  if(V3.spin){const loop=()=>{if(!V3.spin)return;V3.yaw+=0.007;render3D();V3.raf=requestAnimationFrame(loop)};V3.raf=requestAnimationFrame(loop)}
  else cancelAnimationFrame(V3.raf);
}
function init3D(){
  const cv=$("cv3d");
  cv.addEventListener("pointerdown",e=>{V3.drag=true;V3.moved=0;V3.lx=e.clientX;V3.ly=e.clientY;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener("pointermove",e=>{
    if(!V3.drag)return;
    const dx=e.clientX-V3.lx,dy=e.clientY-V3.ly;V3.lx=e.clientX;V3.ly=e.clientY;
    V3.moved+=Math.abs(dx)+Math.abs(dy);
    V3.yaw+=dx*0.009;V3.pitch=Math.max(-1.25,Math.min(1.25,V3.pitch+dy*0.007));
    render3D();
  });
  cv.addEventListener("pointerup",e=>{V3.drag=false;try{cv.releasePointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener("wheel",e=>{e.preventDefault();V3.zoom=Math.max(.45,Math.min(2.6,V3.zoom*(e.deltaY>0?.9:1.11)));render3D()},{passive:false});
  cv.addEventListener("dblclick",()=>{setView(-0.62,.34);V3.zoom=1;render3D()});
  cv.addEventListener("click",e=>{
    if(V3.moved>5)return;
    const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const lh=(V3.listHit||[]).find(z=>x>=z.x0&&x<=z.x1&&y>=z.y0&&y<=z.y1);
    if(lh){selected=(selected===lh.i)?-1:lh.i;renderAll();return}
    for(let j=hit3d.length-1;j>=0;j--){
      const f=hit3d[j];if(f.meta==null)continue;
      let inside=false;
      for(let a=0,b=f.p.length-1;a<f.p.length;b=a++){
        const [xa,ya]=f.p[a],[xb,yb]=f.p[b];
        if(((ya>y)!==(yb>y))&&(x<(xb-xa)*(y-ya)/(yb-ya)+xa))inside=!inside;
      }
      if(inside){selected=(selected===f.meta)?-1:f.meta;renderAll();return}
    }
  });
}
function v3build(){
  const cut=$("ckCut").checked, ex=$("ckExplode").checked, showCore=$("ckCore").checked, showTape=$("ckTape").checked;
  const faces=[];
  const N=S.wind.length, step=ex?3.4:0;
  function rot(p){
    const [x,y,z0]=p,cy=Math.cos(V3.yaw),sy=Math.sin(V3.yaw);
    const x1=x*cy+z0*sy,z1=-x*sy+z0*cy;
    const cp=Math.cos(V3.pitch),sp=Math.sin(V3.pitch);
    return [x1,y*cp-z1*sp,y*sp+z1*cp];
  }
  function norm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]}
  function box(x0,y0,z0,x1,y1,z1,color,meta,opt){
    opt=opt||{};
    const rawZ1=z1;
    let ox=opt.oy||0;   // 爆炸竖直偏移
    y0+=ox;y1+=ox;
    if(cut){z0=Math.min(z0,0);z1=Math.min(z1,0)}
    if(z1-z0<0.005||x1-x0<0.005||y1-y0<0.005)return;
    // 半剖时补一个实心剖切端面，让每层厚度以彩色截面呈现
    if(cut&&rawZ1>0.005&&Math.abs(z1)<0.005){
      faces.push({p:[[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0]],n:[0,0,1],
        color,meta,lines:[],alpha:opt.alpha==null?1:opt.alpha,cap:true});
    }
    const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    const idx=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
    idx.forEach(id=>{
      const p=id.map(k=>v[k]);
      const e1=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]];
      const e2=[p[3][0]-p[0][0],p[3][1]-p[0][1],p[3][2]-p[0][2]];
      const n=norm([e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]);
      const lines=[];
      if(opt.stripes&&Math.abs(n[1])<.55){
        const cnt=Math.min(26,opt.stripes);
        for(let k=1;k<=cnt;k++){
          const t=k/(cnt+1),lerp=(a,b)=>[a[0]+(b[0]-a[0])*t+n[0]*.03,a[1]+(b[1]-a[1])*t+n[1]*.03,a[2]+(b[2]-a[2])*t+n[2]*.03];
          lines.push([lerp(p[0],p[3]),lerp(p[1],p[2])]);
        }
      }
      faces.push({p,n,color,meta,lines,alpha:opt.alpha==null?1:opt.alpha});
    });
  }
  // 磁芯：中柱上下两段（中间气隙）、上下盖板、左右边柱
  const G=GEO,gvis=Math.min(1.2,Math.max(.12,calc.gap*2.2));   // 气隙放大到可见
  const gTop=ex?N*step+4:gvis/2, gBot=ex?0:-gvis/2;
  if(showCore){
    const cc="#4b5563",cd="#5b6573",ca=cut?.40:1;   // 半剖时磁芯半透明，让内部绕组透出来
    const co={alpha:ca};
    // 中柱上/下段（截面 D × C）
    box(-G.D/2,gTop,-G.coreZ,G.D/2,G.plateY,G.coreZ,cd,null,co);
    box(-G.D/2,-G.plateY,-G.coreZ,G.D/2,gBot,G.coreZ,cd,null,co);
    if(!ex){
      box(-G.coreHalf,G.plateY,-G.coreZ,G.coreHalf,G.plateTop,G.coreZ,cc,null,co); // 上盖板（全宽）
      box(-G.coreHalf,-G.plateTop,-G.coreZ,G.coreHalf,-G.plateY,G.coreZ,cc,null,co); // 下盖板（全宽）
    }else{
      box(-G.coreHalf,N*step+G.plateY,-G.coreZ,G.coreHalf,N*step+G.plateTop,G.coreZ,cc,null,co);
      box(-G.coreHalf,-G.plateTop,-G.coreZ,G.coreHalf,-G.plateY,G.coreZ,cc,null,co);
    }
    if(!ex){
      box(-G.coreHalf,-G.plateY,-G.coreZ,-G.sideX,G.plateY,G.coreZ,cc,null,co);
      box(G.sideX,-G.plateY,-G.coreZ,G.coreHalf,G.plateY,G.coreZ,cc,null,co);
    }
  }
  // 骨架：中心筒 + 上下挡板 + PIN（半剖 / 爆炸时隐藏，聚焦绕组层）
  const hb="#ded7c4",hy=S.winW/2;
  if(!ex&&!cut){
    box(-G.holeX/2-.55,-hy-.7,-G.holeZ/2-.55,-G.holeX/2,-hy+.7,G.holeZ/2+.55,hb,null,{});
    box(G.holeX/2,-hy-.7,-G.holeZ/2-.55,G.holeX/2+.55,-hy+.7,G.holeZ/2+.55,hb,null,{});
    box(-G.holeX/2,-hy-.7,-G.holeZ/2-.55,G.holeX/2,-hy+.7,-G.holeZ/2,hb,null,{});
    box(-G.holeX/2,-hy-.7,G.holeZ/2,G.holeX/2,-hy+.7,G.holeZ/2+.55,hb,null,{});
    // 挡板
    box(-7,-hy-1.3,-6.3,7,-hy-.1,6.3,hb,null,{});
    box(-7,hy+.1,-6.3,7,hy+1.3,6.3,hb,null,{});
    // PIN 座耳板：把引脚与骨架连成一体，避免针脚漂浮
    box(-11,-hy-1.55,-8.3,-6.8,-hy-1.0,8.3,hb,null,{});
    box(6.8,-hy-1.55,-8.3,11,-hy-1.0,8.3,hb,null,{});
    // PIN：两侧各 5 根，间距 3.8 mm
    const pin="#c9a75b";
    for(const sx of [-10.5,10.5])for(let k=0;k<5;k++){
      const z=(k-2)*3.8;
      box(sx-.28,-hy-6.2,z-.28,sx+.28,-hy-1.3,z+.28,pin,null,{});
    }
  }
  // 绕组层：每层 4 个薄壁 box 组成矩形筒（径向厚度视觉放大 1.2 倍，仅影响 3D 呈现）
  let r=0;
  const RF=1.2,labels=[];
  calc.parts.forEach((p,i)=>{
    const col=COLORS[i%COLORS.length];
    const r0=r*RF,r1=(r+p.thk)*RF,oy=ex?(i+1)*step:0;
    const a0=G.holeX/2+r0,a1=G.holeX/2+r1,b0=G.holeZ/2+r0,b1=G.holeZ/2+r1;
    const dim=selected>=0&&selected!==i?.32:1;
    const stripes=Math.min(24,Math.max(4,Math.round(p.tpl/Math.max(1,p.layers))));
    // 前后壁（z 方向）
    box(-a1,-hy,b0,a1,hy,b1,col,i,{oy,alpha:dim,stripes});
    box(-a1,-hy,-b1,a1,hy,-b0,col,i,{oy,alpha:dim,stripes});
    // 左右壁（x 方向）
    box(-a1,-hy,-b0,-a0,hy,b0,col,i,{oy,alpha:dim,stripes});
    box(a0,-hy,-b0,a1,hy,b0,col,i,{oy,alpha:dim,stripes});
    labels.push({i,p,color:col,thk:p.thk});
    r+=p.thk;
    if(p.tapeThk>0&&showTape){
      const t0=r*RF,t1=(r+p.tapeThk)*RF,c0=G.holeX/2+t0,c1=G.holeX/2+t1,d0=G.holeZ/2+t0,d1=G.holeZ/2+t1;
      const ty=oy+(ex?1.2:0);
      // 胶带半透明显示，透出内层绕组颜色；细条纹模拟缠绕纹理
      const tOpt={oy:ty,alpha:.22,stripes:18};
      box(-c1,-hy-.25,d0,c1,hy+.25,d1,"#e0a83b",i,tOpt);
      box(-c1,-hy-.25,-d1,c1,hy+.25,-d0,"#e0a83b",i,tOpt);
      box(-c1,-hy-.25,-d0,-c0,hy+.25,d0,"#e0a83b",i,tOpt);
      box(c0,-hy-.25,-d0,c1,hy+.25,d0,"#e0a83b",i,tOpt);
      r+=p.tapeThk;
    }
  });
  return {faces,rot,labels};
}
function render3D(){
  const cv=$("cv3d"),{ctx,w,h}=setupCanvas(cv,460);
  ctx.clearRect(0,0,w,h);
  // 背景网格 + 标题
  ctx.save();ctx.strokeStyle="#eef2f7";ctx.lineWidth=1;
  for(let x=0;x<w;x+=28){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=0;y<h;y+=28){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  ctx.restore();
  ctx.font="12px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#4E5969";
  ctx.fillText("EE1610 变压器 3D 实物示意 · 拖动旋转 / 滚轮缩放 / 双击复位",14,22);
  ctx.font="10.5px 'Microsoft YaHei',sans-serif";ctx.fillStyle="#86909C";
  ctx.fillText("磁芯 "+MAT+" · 胶木骨架 · 4 绕组层 + 2T 层间胶带 · 中柱气隙 · 5+5 PIN",14,38);

  const {faces,rot,labels}=v3build();
  const cx=w/2+22,cy=h/2+18,cam=70,f=1250*V3.zoom;
  const proj=p=>{const q=rot(p),zc=Math.max(8,cam-q[2]);return [cx+q[0]*f/zc,cy-q[1]*f/zc,zc]};
  const draw=faces.map(face=>{
    const pp=face.p.map(proj);
    const zc=pp.reduce((a,p)=>a+p[2],0)/4;
    return {face,pp,zc};
  }).sort((a,b)=>b.zc-a.zc);
  hit3d=[];
  const L=[-0.38,0.78,-0.5],Ll=Math.hypot(...L);
  draw.forEach(({face,pp})=>{
    const d=Math.abs((face.n[0]*L[0]+face.n[1]*L[1]+face.n[2]*L[2])/Ll);
    const k=.55+.45*d;
    ctx.beginPath();ctx.moveTo(pp[0][0],pp[0][1]);
    for(let i=1;i<4;i++)ctx.lineTo(pp[i][0],pp[i][1]);ctx.closePath();
    ctx.globalAlpha=face.alpha;
    ctx.fillStyle=shade(face.color,k);ctx.fill();
    ctx.strokeStyle=shade(face.color,k*.72);ctx.lineWidth=.6;ctx.stroke();
    if(face.lines.length){
      ctx.strokeStyle="rgba(20,30,50,.28)";ctx.lineWidth=.7;
      face.lines.forEach(([a,b])=>{const pa=proj(a),pb=proj(b);ctx.beginPath();ctx.moveTo(pa[0],pa[1]);ctx.lineTo(pb[0],pb[1]);ctx.stroke()});
    }
    ctx.globalAlpha=1;
    hit3d.push({p:pp,meta:face.meta,color:face.color});
  });
  // 左侧层清单（可点击选中，与 2D / 结果联动）
  const lx=14,ly0=68,rowH=26;
  ctx.fillStyle="#0f4c81";ctx.font="bold 11.5px 'Microsoft YaHei',sans-serif";
  ctx.fillText("由内向外 · 绕组层",lx,ly0-12);
  V3.listHit=[];
  labels.forEach((l,k)=>{
    const y=ly0+k*rowH;
    ctx.fillStyle=(selected===l.i)?"#eef5ff":"#fafbfd";
    roundRect(ctx,lx-4,y-11,152,rowH-3,4);ctx.fill();
    ctx.strokeStyle=(selected===l.i)?l.color:"#e5e9ef";ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle=l.color;roundRect(ctx,lx,y-8,9,9,2);ctx.fill();
    ctx.fillStyle=(selected===l.i)?l.color:"#1D2129";
    ctx.font=(selected===l.i?"bold ":"")+"10.5px 'Microsoft YaHei',sans-serif";
    ctx.fillText(`${k+1}. ${l.p.name} ${l.p.turns}T  Φ${fmt(l.p.d,2)}  ${fmt(l.thk,2)}mm`,lx+15,y+1);
    V3.listHit.push({x0:lx-4,x1:lx+148,y0:y-11,y1:y+rowH-14,i:l.i});
  });
  ctx.fillStyle="#86909C";ctx.font="10px 'Microsoft YaHei',sans-serif";
  ctx.fillText("层厚在 3D 中放大 1.2×",lx,ly0+labels.length*rowH+8);
  if($("ckCut").checked)ctx.fillText("半剖：磁芯半透明",lx,ly0+labels.length*rowH+23);
  // 气隙 / 选中信息
  ctx.font="11px 'Microsoft YaHei',sans-serif";
  ctx.fillStyle="#d13b3b";ctx.fillText(`中柱气隙 g ≈ ${fmt(calc.gap,3)} mm（3D 中已放大显示）`,14,h-30);
  ctx.fillStyle="#4E5969";
  ctx.fillText(`径向堆叠 ${fmt(calc.stack,2)} mm / 窗口 ${S.winH} mm · ${fmt(V3.yaw*180/Math.PI,0)}° · ${fmt(V3.pitch*180/Math.PI,0)}° · ${fmt(V3.zoom*100,0)}%`,14,h-14);
  if(selected>=0){
    const p=calc.parts[selected];
    ctx.fillStyle="rgba(255,255,255,.94)";ctx.strokeStyle=COLORS[selected%COLORS.length];ctx.lineWidth=1.2;
    roundRect(ctx,w-232,h-92,220,78,7);ctx.fill();ctx.stroke();
    ctx.fillStyle=COLORS[selected%COLORS.length];ctx.font="bold 12px 'Microsoft YaHei',sans-serif";
    ctx.fillText(`${p.name} · ${p.role} · ${p.turns}T`,w-220,h-72);
    ctx.fillStyle="#4E5969";ctx.font="10.5px 'Microsoft YaHei',sans-serif";
    ctx.fillText(`${p.wire} Φ${fmt(p.d,2)}×${p.strands}P · ${p.pinIn}→${p.pinOut} 脚 · ${p.dir}`,w-220,h-55);
    ctx.fillText(`${p.layers} 层 × ${p.tpl} T/层 · 层厚 ${fmt(p.thk,2)} mm · ${p.tape}T 胶带`,w-220,h-39);
    ctx.fillText(`线长 ${fmt(p.len,2)} m · DCR ${fmt(p.R,3)} Ω · ${p.style}`,w-220,h-23);
  }
}


/* ============ 交互 / IO ============ */
function renderAll(){
  compute();renderResults();renderTable();
  if(activeTab==="stack")renderStack();
  else if(activeTab==="section")renderSection();
  else render3D();
  $("selInfo").textContent=selected<0?"点击任一绕组层可高亮；切换版本或改圈数即时重绘":`已选中 ${S.wind[selected].name} · ${S.wind[selected].role} · ${S.wind[selected].turns}T · ${calc.parts[selected].layers} 层`;
}
function loadPreset(code){
  S=freshState(code);selected=-1;syncMatFromState();syncInputs();renderMatTexts();renderAll();
  $("presetSel").value=code;notify("已载入 "+code+" · "+S.title);
}
function syncInputs(){
  const map={vac:"p_vac",f:"p_f",dB:"p_db",L:"p_L",Lk:"p_Lk",tol:"p_tol",Jp:"p_Jp",Js:"p_Js",Ae:"p_Ae",Le:"p_Le",mui:"p_mui",Bsat:"p_Bsat",winW:"p_winW",winH:"p_winH",tapeW:"p_tapeW",tapeT:"p_tapeT",en:"p_en",tiw:"p_tiw",k:"p_k",rho:"p_rho"};
  Object.entries(map).forEach(([k,id])=>{$(id).value=S[k]});
}
/* 材料标注联动：顶部标签、材料卡、规格句都跟着 MAT 走 */
function renderMatTexts(){
  const m=MATS[MAT];
  $("tagMat").textContent=MAT;
  $("pillMat").textContent=MAT;
  if(m){
    $("matSpec").textContent="磁材（"+MAT+" · "+m.vendor+"）：μi "+m.mui+"±"+m.muiTol+"%、Bs "+m.bs+"、Tc "+m.Tc+"、Pcv "+m.pcv+"（"+m.pcvTemps+"；"+m.pcvCond+"）。";
  }else{
    $("matSpec").textContent="磁材（自定义）：μi "+(S?S.mui:"—")+"、Bsat@100℃ "+(S?S.Bsat:"—")+" T，按输入值计算；Tc / Pcv 见所选牌号规格书。";
  }
}
function applyMat(name){
  if(name==="custom"){MAT="自定义";S.mat="custom";renderMatTexts();return;}
  if(MATS[name]){
    MAT=name;S.mat=name;
    S.mui=MATS[name].mui;S.Bsat=MATS[name].Bsat;
    $("p_mui").value=S.mui;$("p_Bsat").value=S.Bsat;
    renderMatTexts();
  }
}
function bindInputs(){
  $("p_mat").addEventListener("change",()=>{
    applyMat($("p_mat").value);markCustom();renderAll();
  });
  ["p_vac","p_f","p_db","p_L","p_Lk","p_tol","p_Jp","p_Js","p_Ae","p_Le","p_mui","p_Bsat","p_winW","p_winH","p_tapeW","p_tapeT","p_en","p_tiw","p_k","p_rho"].forEach(id=>{
    $(id).addEventListener("input",()=>{
      const k=id.slice(2);const key=({vac:"vac",f:"f",db:"dB",L:"L",Lk:"Lk",tol:"tol",Jp:"Jp",Js:"Js",Ae:"Ae",Le:"Le",mui:"mui",Bsat:"Bsat",winW:"winW",winH:"winH",tapeW:"tapeW",tapeT:"tapeT",en:"en",tiw:"tiw",k:"k",rho:"rho"})[k];
      S[key]=num(id);
      if(key==="mui"||key==="Bsat"){ S.mat="custom"; $("p_mat").value="custom"; MAT="自定义"; renderMatTexts(); }
      markCustom();renderAll();
    });
  });
  $("wbody").addEventListener("input",e=>{
    const t=e.target;if(!t.dataset.f)return;
    const i=+t.dataset.i,f=t.dataset.f;
    S.wind[i][f]=(t.type==="number")?(parseFloat(t.value)||0):t.value;
    markCustom();
    // 只重绘，不重建表格（保持焦点）
    compute();renderResults();renderStack();renderSection();render3D();
    const tr=t.closest("tr");$("wbody").querySelectorAll("tr").forEach(r=>r.classList.remove("sel"));
    if(selected>=0&&$("wbody").rows[selected])$("wbody").rows[selected].classList.add("sel");
  });
  $("wbody").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    const i=+b.dataset.i,act=b.dataset.act;
    if(act==="up"&&i>0){[S.wind[i-1],S.wind[i]]=[S.wind[i],S.wind[i-1]];selected=i-1}
    if(act==="down"&&i<S.wind.length-1){[S.wind[i+1],S.wind[i]]=[S.wind[i],S.wind[i+1]];selected=i+1}
    if(act==="del"&&S.wind.length>1){S.wind.splice(i,1);selected=-1}
    markCustom();renderAll();
  });
  $("presetSel").addEventListener("change",e=>{
    if(e.target.value==="CUSTOM"){
      let o=null;try{o=JSON.parse(localStorage.getItem("xfmr_tool_v1")||"null")}catch(_){}
      if(o&&o.code==="V03"&&o.wind&&o.wind.length){S=o;selected=-1;if(!S.mat)S.mat=inferMat(S);syncMatFromState();syncInputs();renderMatTexts();renderAll();notify("已载入自定义参数")}
      else{notify("暂无已保存的自定义参数");e.target.value="V03"}
      return;
    }
    loadPreset(e.target.value);
  });
  $("btnReset").addEventListener("click",()=>loadPreset(S.code));
  $("btnAdd").addEventListener("click",()=>{
    const i=S.wind.length;
    S.wind.push({name:"N"+(i+1),role:"屏蔽绕组",wire:"2UEW",d:0.2,strands:1,pinIn:"",pinOut:"",turns:20,dir:"顺时针",tape:2,style:"密绕",note:"新增绕组（自定义）"});
    markCustom();selected=i;renderAll();
  });
  document.querySelectorAll(".tab-btn").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll(".tab-btn").forEach(x=>x.classList.remove("active"));b.classList.add("active");
    activeTab=b.dataset.tab;
    document.querySelectorAll(".viz-pane").forEach(p=>p.classList.remove("active"));
    $("pane-"+activeTab).classList.add("active");
    $("ctrl3d").style.display=activeTab==="three"?"flex":"none";
    $("ctrl2d").style.display=activeTab==="three"?"none":"flex";
    renderAll();
  }));
  ["stack","section"].forEach(v=>{
    const cv=$("cv"+v[0].toUpperCase()+v.slice(1));
    cv.addEventListener("click",e=>{
      const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      let hit=-1;
      if(v==="stack"){const q=hitStack.find(z=>y>=z.y0&&y<=z.y1);if(q)hit=q.i}
      else{for(let j=hitSection.length-1;j>=0;j--){const z=hitSection[j];
        if(x>=z.X&&x<=z.X+z.W&&y>=z.Y&&y<=z.Y+z.H&&!(x>z.xI&&x<z.xI+z.wI&&y>z.yI&&y<z.yI+z.hI)){hit=z.meta.i;break}}}
      selected=(hit===selected)?-1:hit;renderAll();
    });
  });
  $("btnSelPrev").addEventListener("click",()=>{selected=selected<=0?S.wind.length-1:selected-1;renderAll()});
  $("btnSelNext").addEventListener("click",()=>{selected=(selected+1)%S.wind.length;renderAll()});
  // 3D 控件
  ["ckCut","ckExplode","ckCore","ckTape","ckSpin"].forEach(id=>$(id).addEventListener("change",()=>{if(id==="ckSpin")toggleSpin();else render3D()}));
  $("btnViewIso").addEventListener("click",()=>{setView(-0.62,0.34);render3D()});
  $("btnViewFront").addEventListener("click",()=>{setView(0,0.02);render3D()});
  $("btnViewTop").addEventListener("click",()=>{setView(0,1.25);render3D()});
  // 导入导出
  $("btnSave").addEventListener("click",()=>{localStorage.setItem("xfmr_tool_v1",JSON.stringify(S));notify("参数已保存")});
  $("btnJson").addEventListener("click",()=>download("变压器参数_"+S.code+".json",JSON.stringify({state:S,calc:{Np:calc.Np,Ns:calc.Ns,n:calc.n,AL:calc.AL,mue:calc.mue,gap:calc.gap,stack:calc.stack,fillR:calc.fillR}},null,2),"application/json"));
  $("btnCsv").addEventListener("click",()=>{
    const head=["层序","绕组","角色","线规","线径mm","股数","进线脚","出线脚","圈数T","绕向","层间胶带T","绕法","每层匝数","层数","层厚mm","备注"];
    const rows=calc.parts.map((p,i)=>[i+1,p.name,p.role,p.wire,p.d,p.strands,p.pinIn,p.pinOut,p.turns,p.dir,p.tape,p.style,p.tpl,p.layers,fmt(p.thk,3),p.note]);
    const csv="\ufeff"+[head].concat(rows).map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\r\n");
    download("绕制顺序表_"+S.code+".csv",csv,"text/csv");
  });
  $("btnPng").addEventListener("click",()=>{
    const cv=activeTab==="three"?$("cv3d"):activeTab==="stack"?$("cvStack"):$("cvSection");
    const a=document.createElement("a");a.href=cv.toDataURL("image/png");a.download="变压器视图_"+S.code+"_"+activeTab+".png";a.click();notify("已导出当前视图 PNG");
  });
  $("btnPrint").addEventListener("click",()=>{renderStack();renderSection();render3D();setTimeout(()=>window.print(),120)});
  window.addEventListener("resize",()=>{renderStack();renderSection();render3D()});
}
function download(name,text,type){
  const b=new Blob([text],{type:type+";charset=utf-8"}),u=URL.createObjectURL(b);
  const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  notify("已导出 "+name);
}
function initMatOptions(){
  const sel=$("p_mat"); if(!sel) return;
  const groups=new Map();
  Object.values(MATERIALS).forEach(m=>{
    if(!groups.has(m.group)) groups.set(m.group, []);
    groups.get(m.group).push(m);
  });
  sel.innerHTML=[...groups].map(([g,list])=>`<optgroup label="${g}">`+
    list.map(m=>`<option value="${m.name}">${m.optionLabel}</option>`).join("")+`</optgroup>`).join("")+
    `<optgroup label="自定义"><option value="custom">自定义（手动改 μi / Bsat）</option></optgroup>`;
}
function init(){
  initMatOptions();
  $("presetSel").innerHTML=Object.values(PRESETS).map(p=>`<option value="${p.code}">${p.code} · ${p.title}</option>`).join("")+`<option value="CUSTOM">自定义参数</option>`;
  let loaded=null;
  try{const raw=localStorage.getItem("xfmr_tool_v1");if(raw)loaded=JSON.parse(raw)}catch(e){}
  if(loaded&&(!loaded.wind||!loaded.wind.length||loaded.code!=="V03"))loaded=null;
  S=loaded||freshState("V03");
  if(!S.mat)S.mat=inferMat(S);
  syncMatFromState();
  $("presetSel").value=loaded?"CUSTOM":"V03";
  syncInputs();bindInputs();renderMatTexts();init3D();renderAll();
}
init();

/* 工程化桥接：把只读快照与重绘能力暴露给增强模块（不改动原有逻辑） */
window.MagTool = {
  get state(){ return S; },
  get calc(){ return calc; },
  get tab(){ return activeTab; },
  renderAll, renderStack, renderSection, render3D,
  setState(next){
    if(!next||!next.wind||!next.wind.length)return;
    S=Object.assign({},BASE,next,{wind:next.wind.map(w=>Object.assign({},w))});
    if(!S.mat)S.mat=inferMat(S);
    selected=-1;syncMatFromState();syncInputs();renderMatTexts();renderAll();
  }
};
