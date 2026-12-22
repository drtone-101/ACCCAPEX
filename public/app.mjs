/* CAPEX Tracker browser app. State comes from /api/state (Neon Postgres); every change is sent to
   /api/action and checked on the server. This file only renders and collects input. */
import {CATS,CAT,BRANDS,WAGM,JXM,MACHINE,LAYOUTS,GRADES,BIZ,PROVS,boq,modelLabel,modelsFor,ROLES,VIEWS,HOME,esc,fm,fb,fp,pad,nowStr,br,varPct,tierOf,TIERTXT,APR,APN,cellOf,cellsOf,branchSum,topVendor} from './domain.mjs?v=5';
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
const $=s=>document.querySelector(s);
let USERS=[];
function pendFor(role){return S.quotes.filter(q=>q.status==='pending'&&APR[q.tier]===role).length+(role==='MGT'?S.budgetReqs.filter(r=>r.status==='pending').length:0)}
/* ============ state ============ */
let S;const UI={poFiles:{},f:{brand:'',prov:'',layout:'',model:'',from:'',to:''},sel:'',bsel:'',qf:{branch:'',cat:'',vendor:'',amt:'',note:'',reason:''},nb:null,pop:false,bf:{q:'',brand:'',stage:'',sort:'code'},aq:'',be:null,navText:'',lastImport:null,bb:''};
const me=()=>S.me;
function prep(s){s.quotes.forEach(q=>{if(q.var==null)q.var=Infinity});USERS=s.users;return s}
let busy=false;
async function act(type,payload){
  if(busy){toast('กำลังบันทึก รอสักครู่');return null}
  busy=true;document.body.style.cursor='progress';
  try{const r=await fetch('/api/action',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type,payload}),credentials:'same-origin'});
    if(r.status===401||r.redirected){location.href='/auth/sign-in';return null}
    const d=await r.json().catch(()=>({error:'ตอบกลับจาก server ไม่ถูกต้อง'}));
    if(!r.ok){toast(d.error||'บันทึกไม่สำเร็จ');return null}
    S=prep(d.state);return d.result||{};
  }catch(e){toast('เชื่อมต่อ server ไม่ได้ ลองใหม่');return null}
  finally{busy=false;document.body.style.cursor=''}
}
const uname=id=>USERS.find(u=>u.id===id)?.name||id;
function scope(){const u=me();return S.branches.filter(b=>u.brands.includes(b.brand))}
function toast(t){document.querySelectorAll('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}

/* ============ shell ============ */
function route(){const h=location.hash.slice(1);return h}
function todoOf(u){
  if(u.role==='AC'){const p=pendFor('AC');return {n:p+unack(),h:p?'approvals':'budgethist'}}
  if(u.role==='MGT')return {n:pendFor('MGT'),h:'approvals'};
  if(u.role==='PUR')return {n:S.quotes.filter(q=>(q.status==='passed'||q.status==='approved')&&!q.po).length,h:'po'};
  if(u.role==='EN')return {n:myQuotes().filter(q=>q.status==='rejected'&&!S.quotes.some(x=>x.n>q.n&&x.branch===q.branch&&x.cat===q.cat&&x.status!=='rejected')).length,h:'requests'};
  return {n:0,h:'branches'};
}
function protoBar(){return '<div class="proto">Prototype — ข้อมูลตัวอย่าง (Sample data) · เก็บใน Neon Postgres · ยังไม่เชื่อม NAV / ระบบ BD จริง</div>'}
function render(){
  const app=$('#app');
  if(!S.session){app.innerHTML=protoBar()+vLogin();return}
  const u=me();let v=route();
  if(!VIEWS[v]||!VIEWS[v].r.includes(u.role)){v=HOME[u.role];if(location.hash.slice(1)!==v){history.replaceState(null,'','#'+v)}}
  const myNotes=S.notes.filter(n=>n.to===u.role||n.to===u.id);const td=todoOf(u);
  const items=Object.entries(VIEWS).filter(([k,x])=>x.r.includes(u.role)).map(([k,x])=>`<a href="#${k}" data-a="nav" class="${k===v?'on':''}"><span>${x.t}</span>${k==='approvals'&&pendFor(u.role)?`<span class="tag">${pendFor(u.role)}</span>`:''}${k==='budgethist'&&u.role==='AC'&&unack()?`<span class="tag">${unack()}</span>`:''}${k==='requests'&&myQuotes().filter(q=>q.status==='pending').length?`<span class="tag">${myQuotes().filter(q=>q.status==='pending').length}</span>`:''}</a>`).join('');
  app.innerHTML=`${protoBar()}<div class="shell ${UI.nav?'navopen':''}">
   <aside class="side" id="side"><div class="logo"><b>CAPEX</b><span>Tracker</span><small>Capital Budget Control · DRT</small></div><nav aria-label="เมนูหลัก">${items}</nav><div class="sfoot">v0.5 · Neon + Vercel · Sample data</div></aside>
   <div class="scrim" data-a="navclose"></div>
   <div class="body"><header class="top2"><button class="burger" data-a="navopen" aria-label="เปิดเมนู">☰ เมนู</button><span class="sp"></span>
    <a class="todo" href="#${td.h}">งานรอฉัน <i>${td.n}</i></a>
    <div class="uinfo"><b>${esc(u.name)}</b><span>${ROLES[u.role]}${u.brands.length<3?' · '+u.brands.map(x=>BRANDS[x]).join(', '):''}</span></div>
    <button data-a="pop" aria-label="การแจ้งเตือน">แจ้งเตือน${myNotes.length?' ('+myNotes.length+')':''}</button>
    <button data-a="logout">ออก</button></header>
   ${UI.pop?`<div class="pop"><h3>การแจ้งเตือนในระบบ</h3>${myNotes.map(n=>`<div><span class="small">${esc(n.at)}</span><br>${esc(n.text)}</div>`).join('')||'<p class="muted">ไม่มีการแจ้งเตือน</p>'}</div>`:''}
   <main id="main">${banner(u,v)}${({dashboard:vDash,branches:vBranches,'new-branch':vNew,quote:vQuote,approvals:vAppr,requests:vReq,pos:vPos,budgethist:vBudgetHist,po:vPO,nav:vNav,budget:vBudget,tiers:vTiers,audit:vAudit})[v]()}</main></div></div>`;
}

/* ============ shared helpers ============ */
function pendAll(){return S.quotes.filter(q=>q.status==='pending').length+S.budgetReqs.filter(r=>r.status==='pending').length}
function unack(){return S.budgetReqs.filter(r=>r.status==='approved'&&!r.ack).length}
/* ============ demo banners ============ */
function banner(u,v){
  const pend=S.quotes.filter(q=>q.status==='pending');
  if(UI.sent&&(u.role==='EN'||u.role==='PUR')&&v==='quote'){const q=S.quotes.find(x=>x.id===UI.sent);if(q&&q.status==='passed')return `<div class="card" style="border:2px solid var(--ok)"><h2>${q.id} ผ่าน ส่งต่อจัดซื้อแล้ว</h2><p>อยู่ในเพดาน ${S.tiers.t1}% ไม่ต้องขออนุมัติ quote และไฟล์แนบ ${(q.files||[]).length} ไฟล์ไปอยู่ในคิว <b>"เปิด PO"</b> ของจัดซื้อแล้ว</p><div class="row"><button class="ghost" data-a="closesent">ปิด</button></div></div>`;if(q&&q.status==='pending')return `<div class="card" style="border:2px solid var(--red)"><h2>${q.id} ส่งให้ ${APN[q.tier]} อนุมัติแล้ว</h2><p>Quote นี้ทำให้ Variance เกิน ${S.tiers.t1}% สถานะตอนนี้คือ <span class="pill p-pend">Pending</span> จัดซื้อยังเปิด PO ไม่ได้จนกว่า ${APN[q.tier]} จะ Approve ดูสถานะได้ที่เมนู "คำขออนุมัติของฉัน" และผลจะแจ้งกลับในปุ่ม "แจ้งเตือน"</p><div class="row"><button class="ghost" data-a="closesent">ปิด</button></div></div>`}
  if((u.role==='MGT'||u.role==='AC')&&v!=='approvals'&&pendFor(u.role)){const pq=S.quotes.filter(q=>q.status==='pending'&&APR[q.tier]===u.role).length,pb=u.role==='MGT'?S.budgetReqs.filter(r=>r.status==='pending').length:0;return `<div class="card" style="border:2px solid var(--red)"><div class="row" style="align-items:center"><div><h2 style="margin:0">มี ${pq+pb} รายการรอท่านอนุมัติ</h2><p class="muted" style="margin:0">quote ${u.role==='AC'?`เกิน ${S.tiers.t1}% ถึง ${S.tiers.t2}%`:`เกิน ${S.tiers.t2}%`}: ${pq}${u.role==='MGT'?` · ขอแก้ Budget: ${pb}`:''}</p></div><a href="#approvals"><button class="red">ไปหน้าอนุมัติ</button></a></div></div>`}
  return '';
}
const GUIDE=[['u2','1. EN (วิศวะ WAG)','Quote Check → WAG-003, ระบบน้ำ, ยอด 60,000 (เกิน 5% ถึง 10% → ไป AC) หรือ 65,000 (เกิน 10% → ไป Management) → "ส่งขออนุมัติ"'],
 ['u5','2. AC (บัญชี)','เมนู "อนุมัติ (Approval)" → อนุมัติได้เฉพาะ quote 5-10% · Approve หรือ Reject (ต้องใส่เหตุผล)'],
 ['u6','3. Management','เมนู "อนุมัติ (Approval)" → quote เกิน 10% และคำขอแก้ Budget ทั้งหมด'],
 ['u4','4. จัดซื้อ','เมนู "เปิด PO" → ใส่เลข PO + ลากไฟล์ PO ที่เปิดจาก NAV มาวาง · เมนู "ขอแก้ Budget" → ส่งคำขอให้ Management'],
 ['u5','5. AC อีกรอบ','Upload NAV → "ใช้ไฟล์ตัวอย่าง" → Import · "ประวัติ Budget" กดรับทราบ · ดู Dashboard'],
 ['u1','6. BD','เมนู "BD: สร้างสาขาใหม่" → ดู Budget ที่ระบบสร้างให้']];

/* ============ login ============ */
let pick='u5';
function vLogin(){
  return `<div class="login"><section class="hero"><div class="logo"><b>CAPEX</b><span>Tracker</span><small>Capital Budget Control · DRT</small></div><h1 style="margin-top:14px">ควบคุมงบก่อนเปิด PO</h1>
  <p>ควบคุมงบลงทุนสาขาใหม่ของ Wash and Go, QW และ JetX Moto ตั้งแต่ BD สร้างสาขา จนถึง Dashboard Budget vs Actual ทุกใบเสนอราคาถูกเทียบกับ Budget ก่อนจัดซื้อเปิด PO</p>
  <div class="flow"><span>BD สร้างสาขา</span><span>Budget อัตโนมัติจาก BOQ</span><span>EN/จัดซื้อ Quote Check</span><span class="r">เกิน 5% → AC · เกิน 10% → Management</span><span>จัดซื้อเปิด PO</span><span>AC upload NAV</span><span>Dashboard</span></div>
  <p class="small" style="color:inherit;opacity:.7">Phase 1 mock-up สำหรับ thesis ใช้ข้อมูลตัวอย่าง (sample) ไม่เชื่อม NAV หรือระบบ BD จริง</p></section>
  <section class="form"><h2>Demo 5 ขั้นตอน</h2><p class="muted">กดชื่อขั้นเพื่อเข้าระบบเป็น user นั้นทันที สลับ user ได้ตลอดจากมุมขวาบน</p>
  <div style="display:grid;gap:8px;margin-bottom:22px">${GUIDE.map(g=>`<button data-a="go" data-id="${g[0]}" style="text-align:left;height:auto;padding:10px 12px;line-height:1.35"><b>${g[1]}</b><br><span class="small">${g[2]}</span></button>`).join('')}</div>
  <h2>เข้าสู่ระบบ</h2><p class="muted">เลือกบัญชีทดลองของแต่ละฝ่าย</p>
  <div class="acc">${USERS.map(u=>`<button data-a="pick" data-id="${u.id}" class="${u.id===pick?'on':''}">${ROLES[u.role]}<small>${esc(u.name)}</small></button>`).join('')}</div>
  <form id="lf"><label for="em">Email</label><input id="em" type="email" value="${esc(USERS.find(u=>u.id===pick).email)}" autocomplete="off">
  <label for="pw" class="mt">Password</label><input id="pw" type="password" placeholder="พิมพ์อะไรก็ได้" autocomplete="off">
  <button class="pri mt" style="width:100%">เข้าสู่ระบบ</button></form>
  <p class="notice mt">Mock-up: ระบบไม่ตรวจและไม่เก็บรหัสผ่าน ของจริงจะใช้ login ระดับ production ใน Phase ถัดไป</p>
  <p class="small">ข้อมูลที่ทำในหน้านี้เก็บไว้ใน browser นี้เท่านั้น <button class="ghost" data-a="reset" style="min-height:36px">รีเซ็ตข้อมูลตัวอย่าง</button></p></section></div>`;
}

/* ============ dashboard ============ */
function filtered(){const f=UI.f;return scope().filter(b=>b.stage!=='new'&&(!f.brand||b.brand===f.brand)&&(!f.prov||b.prov===f.prov)&&(!f.layout||b.layout===f.layout)&&(!f.model||String(b.model)===f.model)&&(!f.from||b.createdAt.slice(0,7)>=f.from)&&(!f.to||b.createdAt.slice(0,7)<=f.to))}
function sel(id,label,opts,val){return `<div><label for="${id}">${label}</label><select id="${id}" data-f="${id.replace('f-','')}"><option value="">ทั้งหมด</option>${opts.map(o=>`<option value="${esc(o[0])}" ${String(o[0])===String(val)?'selected':''}>${esc(o[1])}</option>`).join('')}</select></div>`}
function brandPanel(brand,sums,lo,hi){
  const ss=sums.filter(x=>x.b.brand===brand);const t1=S.tiers.t1;
  if(!ss.length)return `<section class="card"><h2>${BRANDS[brand]}</h2><p class="muted">ยังไม่มีสาขาที่มีค่าใช้จ่าย</p></section>`;
  const n=ss.length,avgB=ss.reduce((a,x)=>a+x.bud,0)/n,avgE=ss.reduce((a,x)=>a+x.eac,0)/n;
  const over=varPct(avgB,avgE),fl=ss.filter(x=>x.flags.length).length,mx=Math.max(avgB,avgE,1);const col=over>t1?'var(--red)':'var(--dark)';
  return `<section class="card"><h2>${BRANDS[brand]} <span class="small">${n} สาขา</span></h2>
  <div class="lbl">Avg CAPEX ต่อสาขา</div><div class="big2">${fb(avgE)}</div>
  <p style="margin:2px 0 10px"><span class="small">Budget เฉลี่ย ${fb(avgB)}</span> · <b style="${over>t1?'color:var(--red)':''}">${fp(over)}</b></p>
  <div style="height:10px;border-radius:3px;background:var(--steel);width:${avgB/mx*100}%"></div><div style="height:10px;border-radius:3px;margin-top:3px;background:${col};width:${avgE/mx*100}%"></div>
  <div class="legend"><span><i style="background:var(--steel)"></i>Budget เฉลี่ย</span><span><i style="background:${col}"></i>Avg CAPEX</span></div>
  <p class="small">สาขาที่ถูก flag: <b class="${fl?'flag':''}">${fl} / ${n}</b></p>
  <h3 style="font-size:15px;margin-top:14px">Variance % รายสาขา</h3>${varBars(ss,lo,hi).replace(/<div class="legend">[\s\S]*$/,'')}</section>`;
}
function vDash(){
  const bs=filtered();const t1=S.tiers.t1;
  const sums=bs.map(b=>({b,...branchSum(S,b)}));
  const flagged=sums.filter(s=>s.flags.length);
  if(!UI.sel||!bs.some(b=>b.code===UI.sel))UI.sel=([...flagged].sort((a,b)=>b.v-a.v)[0]||sums[0])?.b.code||'';
  const months=[...new Set(scope().map(b=>b.createdAt.slice(0,7)))].sort();
  const vs=sums.map(x=>x.v).filter(isFinite);const lo=Math.min(-10,...vs),hi=Math.max(t1*3,...vs);
  const brands=Object.keys(BRANDS).filter(k=>me().brands.includes(k));
  const title=flagged.length?`${flagged.length} จาก ${sums.length} สาขามี category เกินงบเกิน ${t1}%`:'ทุกสาขาอยู่ในงบ';
  return `<h1>Executive Dashboard</h1>
  <p class="sub">Group Investment Overview · ข้อมูล ณ ${nowStr()} (as-of) · ${brands.length===3?'ทุกแบรนด์':brands.map(k=>BRANDS[k]).join(', ')}</p>
  <p><button class="ghost" data-a="csv">คัดลอกเป็น CSV</button></p>
  <div class="card"><div class="row filt">${sel('f-prov','จังหวัด',[...new Set(scope().map(b=>b.prov))].map(p=>[p,p]),UI.f.prov)}${sel('f-layout','Layout',LAYOUTS.map(x=>[x,x]),UI.f.layout)}${sel('f-model','Signage model',[1,2,3,4,5].map(x=>[x,'Model '+x]),UI.f.model)}${sel('f-from','ช่วงเวลา: ตั้งแต่เดือน',months.map(m=>[m,m]),UI.f.from)}${sel('f-to','ถึงเดือน',months.map(m=>[m,m]),UI.f.to)}</div></div>
  <div class="callout">${title}</div>
  <p class="muted">Avg CAPEX ต่อสาขา = Actual จาก NAV หรือ Committed (quote ที่ผ่าน/อนุมัติ) แล้วแต่อันไหนสูงกว่า ถ้า category ยังไม่มีค่าใช้จ่ายใช้ Budget แทน ยอดก่อน VAT</p>
  <div class="grid g3b">${brands.map(k=>brandPanel(k,sums,lo,hi)).join('')}</div>
  <div class="legend" style="margin:0 0 14px"><span><i style="background:var(--red)"></i>เกิน ${t1}% (เส้นประ)</span><span><i style="background:var(--dark)"></i>เกิน 0-${t1}%</span><span><i style="background:var(--steel)"></i>ต่ำกว่างบ</span><span>กดแถวสาขาเพื่อดูรายละเอียดด้านล่าง</span></div>
  <div class="grid g2" style="align-items:start">
   <section class="card">${branchChart(sums.find(s=>s.b.code===UI.sel))}</section>
   <section class="card">${drill(sums.find(s=>s.b.code===UI.sel))}</section>
  </div>
  <section class="card"><h2>Heatmap สาขา × category</h2><p class="small">สีแดงเข้มขึ้นตาม % ที่เกิน Budget · ว่าง = ยังไม่มีค่าใช้จ่าย</p>${heat(sums)}</section>`;
}
function varBars(sums,lo0,hi0){
  if(!sums.length)return '<p class="muted">ไม่มีสาขาตาม filter</p>';
  const s=[...sums].sort((a,b)=>b.v-a.v);const t1=S.tiers.t1;
  const vs=s.map(x=>x.v);const lo=lo0??Math.min(-10,...vs),hi=hi0??Math.max(t1*3,...vs);const pos=v=>(v-lo)/(hi-lo)*100;
  return `<div class="bars">${s.map(x=>{const a=pos(Math.min(0,x.v)),w=Math.abs(pos(x.v)-pos(0));const col=x.v>t1?'var(--red)':(x.v>0?'var(--dark)':'var(--steel)');
   return `<div class="br ${x.b.code===UI.sel?'sel':''}" data-a="selb" data-id="${esc(x.b.code)}" role="button" tabindex="0"><span class="lb">${esc(x.b.code)} ${esc(x.b.name)}</span><span class="track"><span class="z" style="left:${pos(0)}%"></span><span class="t" style="left:${pos(t1)}%"></span><span class="b" style="left:${a}%;width:${Math.max(w,.6)}%;background:${col}"></span></span><span class="vv" style="${x.v>t1?'color:var(--red)':''}">${fp(x.v)}</span></div>`}).join('')}</div>
   <div class="legend"><span><i style="background:var(--red)"></i>เกิน ${t1}%</span><span><i style="background:var(--dark)"></i>เกิน 0-${t1}%</span><span><i style="background:var(--steel)"></i>ต่ำกว่างบ</span></div>`;
}
function branchChart(s){
  if(!s)return '<p class="muted">เลือกสาขา</p>';
  const cats=CATS.filter(c=>c.id!=='machine'&&(s.cs[c.id].bud||s.cs[c.id].exp));
  const mx=Math.max(1,...cats.map(c=>Math.max(s.cs[c.id].bud,s.cs[c.id].exp)));
  const row=(c,m)=>{const x=s.cs[c.id];const o=x.exp>0&&x.v>S.tiers.t1;return `<div class="gb"><span class="small" style="color:var(--ink)">${c.name}${o?' <span class="flag">●</span>':''}</span><div class="two"><div style="width:${x.bud/m*100}%;background:var(--steel)"></div><div style="width:${x.exp/m*100}%;background:${o?'var(--red)':'var(--dark)'}"></div><span class="small">${fb(x.bud)} → ${x.exp?fb(x.exp):'ยังไม่มี'} ${x.exp?'('+fp(x.v)+')':''}</span></div></div>`};
  const mc=CAT.machine;const x=s.cs.machine;
  return `<h2>${esc(s.b.code)} ${esc(s.b.name)}</h2><p class="small">${BRANDS[s.b.brand]} · ${esc(s.b.prov)} · ${s.b.layout} · Grade ${s.b.grade} · ${modelLabel(s.b.brand,s.b.model)} · ${s.b.biz} · Machine ${s.b.machine}</p>
  <div class="legend"><span><i style="background:var(--steel)"></i>Budget</span><span><i style="background:var(--dark)"></i>Actual/Committed</span><span><i style="background:var(--red)"></i>เกิน ${S.tiers.t1}%</span></div>
  ${cats.map(c=>row(c,mx)).join('')}
  <p class="small mt">ระบบเครื่อง (สเกลแยก เพราะยอดสูงกว่ามาก)</p>${row(mc,Math.max(x.bud,x.exp,1))}
  <p class="mt"><b>รวม</b> ${fb(s.bud)} → ${fb(s.eac)} <b style="${s.v>S.tiers.t1?'color:var(--red)':''}">${fp(s.v)}</b></p>`;
}
function heat(sums){
  if(!sums.length)return '';
  const s=[...sums].sort((a,b)=>b.v-a.v);
  const cell=x=>{if(!x.exp)return `<td style="background:var(--soft)">·</td>`;const v=x.v;const a=v===Infinity?1:Math.max(0,Math.min(1,v/20));
    const bg=v<=0?'var(--soft)':`rgba(232,37,26,${(0.12+a*0.88).toFixed(2)})`;return `<td style="background:${bg};${a>0.45?'color:#fff;font-weight:700':''}">${v===Infinity?'no budget':fp(v)}</td>`};
  return `<div class="scroll"><table class="heat"><thead><tr><th style="text-align:left">สาขา</th>${CATS.map(c=>`<th>${c.name}</th>`).join('')}</tr></thead><tbody>${s.map(x=>`<tr><td class="bn">${esc(x.b.code)}</td>${CATS.map(c=>cell(x.cs[c.id])).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function stPill(q){const m={passed:['ผ่าน','p-pass'],approved:['Approved','p-app'],pending:['Pending','p-pend'],rejected:['Rejected','p-rej']}[q.status];return `<span class="pill ${m[1]}">${m[0]}</span>`}
function drill(s){
  if(!s)return '';
  const cats=CATS.filter(c=>s.cs[c.id].qs.length||s.cs[c.id].act);
  return `<h2>Drill-down: ${esc(s.b.code)} → category → ผรม./supplier → quote/PO</h2>
  ${s.flags.length?`<p><span class="flag">Flag:</span> ${s.flags.map(f=>`${CAT[f.cat].name} ${fp(f.v)} จาก ${esc(f.vendor)}`).join(' · ')}</p>`:'<p class="muted">ไม่มี category ที่เกิน threshold</p>'}
  ${cats.map(c=>{const x=s.cs[c.id];const o=x.exp>0&&x.v>S.tiers.t1;const vend=[...new Set(x.qs.map(q=>q.vendor).concat(S.nav.filter(r=>r.branch===s.b.code&&r.cat===c.id).map(r=>r.vendor)))];
   return `<details ${o?'open':''}><summary>${o?'<span class="flag">● </span>':''}${c.name} · Budget ${fb(x.bud)} · Committed ${fb(x.com)} · Actual ${fb(x.act)} · ${fp(x.v)}</summary>
   ${vend.map(v=>{const qs=x.qs.filter(q=>q.vendor===v);const nr=S.nav.filter(r=>r.branch===s.b.code&&r.cat===c.id&&r.vendor===v);
    return `<div style="padding-left:14px"><p><b>${esc(v)}</b></p><div class="scroll"><table class="stack"><thead><tr><th>Quote</th><th class="n">ยอด</th><th>สถานะ</th><th>PO</th><th class="n">NAV Actual</th><th>หมายเหตุ</th></tr></thead><tbody>
    ${qs.map(q=>{const r=nr.find(r=>r.quote===q.id);return `<tr><td>${q.id}</td><td class="n">${fb(q.amt)}</td><td>${stPill(q)}</td><td>${esc(q.po)||'-'}</td><td class="n">${r?fb(r.amt):'-'}</td><td>${r&&r.flags.includes('diff')?'<span class="flag">ยอดต่างจาก quote</span> ':''}${esc(q.reason)}</td></tr>`}).join('')}
    ${nr.filter(r=>!r.quote).map(r=>`<tr><td>-</td><td class="n">-</td><td></td><td>${esc(r.po)}</td><td class="n">${fb(r.amt)}</td><td><span class="flag">PO ไม่มี quote</span></td></tr>`).join('')}
    </tbody></table></div></div>`}).join('')}</details>`}).join('')}`;
}

/* ============ branches ============ */
const BSORT={code:['รหัสสาขา',(a,b)=>a.b.code.localeCompare(b.b.code)],var:['Variance มาก → น้อย',(a,b)=>(isFinite(b.v)?b.v:1e9)-(isFinite(a.v)?a.v:1e9)],bud:['Budget มาก → น้อย',(a,b)=>b.bud-a.bud],eac:['CAPEX มาก → น้อย',(a,b)=>b.eac-a.eac],new:['สร้างล่าสุดก่อน',(a,b)=>b.b.createdAt.localeCompare(a.b.createdAt)]};
function branchRows(){const f=UI.bf;const q=f.q.trim().toLowerCase();
  return scope().filter(b=>(!f.brand||b.brand===f.brand)&&(!f.stage||b.stage===f.stage)&&(!q||[b.code,b.name,b.prov,BRANDS[b.brand]].join(' ').toLowerCase().includes(q)))
   .map(b=>({b,...branchSum(S,b)})).sort((BSORT[f.sort]||BSORT.code)[1]).map(x=>x.b)}
function vBranches(){
  const u=me();const all=scope();const bs=branchRows();const f=UI.bf;
  if(!UI.bsel||!all.some(b=>b.code===UI.bsel))UI.bsel=bs[0]?.code||'';
  const b=br(S,UI.bsel);const s=b&&branchSum(S,b);
  const stage={new:'สร้างใหม่ (รอ quote)',build:'กำลังก่อสร้าง',done:'มี Actual จาก NAV'};
  const used=b&&(S.quotes.some(q=>q.branch===b.code)||S.budgetReqs.some(r=>r.branch===b.code)||S.nav.some(r=>r.branch===b.code));
  const ed=UI.be===b?.code;
  return `<h1>สาขา</h1><p class="muted">${u.brands.length<3?'เห็นเฉพาะแบรนด์ '+u.brands.map(x=>BRANDS[x]).join(', '):'เห็นทุกแบรนด์'} · ทุกสาขามาจาก BD</p>
  ${u.role==='BD'?'<p><a href="#new-branch"><button class="pri">+ สร้างสาขาใหม่</button></a></p>':''}
  <div class="card"><div class="row filt">
   <div style="flex:2 1 220px"><label for="bf-q">ค้นหา (รหัส, ชื่อ, จังหวัด)</label><input id="bf-q" data-bf="q" type="search" autocomplete="off" value="${esc(f.q)}" placeholder="เช่น WAG-003 หรือ เชียงใหม่"></div>
   <div><label for="bf-brand">แบรนด์</label><select id="bf-brand" data-bf="brand"><option value="">ทั้งหมด</option>${Object.keys(BRANDS).filter(k=>u.brands.includes(k)).map(k=>`<option value="${k}" ${f.brand===k?'selected':''}>${BRANDS[k]}</option>`).join('')}</select></div>
   <div><label for="bf-stage">สถานะ</label><select id="bf-stage" data-bf="stage"><option value="">ทั้งหมด</option>${Object.entries(stage).map(([k,v])=>`<option value="${k}" ${f.stage===k?'selected':''}>${v}</option>`).join('')}</select></div>
   <div><label for="bf-sort">เรียงตาม</label><select id="bf-sort" data-bf="sort">${Object.entries(BSORT).map(([k,v])=>`<option value="${k}" ${f.sort===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>
  </div><p class="small" style="margin:6px 0 0">แสดง ${bs.length} จาก ${all.length} สาขา</p></div>
  <div class="card scroll"><table class="stack"><thead><tr><th>สาขา</th><th>แบรนด์</th><th>จังหวัด</th><th>Cost bracket</th><th class="n">Budget</th><th class="n">CAPEX คาดการณ์</th><th class="n">Variance</th><th>สถานะ</th></tr></thead><tbody>
  ${bs.map(b=>{const s=branchSum(S,b);return `<tr data-a="bsel" data-id="${esc(b.code)}" style="cursor:pointer;${b.code===UI.bsel?'background:var(--soft)':''}"><td><b>${esc(b.code)}</b> ${esc(b.name)}</td><td>${BRANDS[b.brand]}</td><td>${esc(b.prov)}</td><td>${b.layout} · ${b.grade} · ${modelLabel(b.brand,b.model)} · ${b.machine}</td><td class="n">${fb(s.bud)}</td><td class="n">${fb(s.eac)}</td><td class="n" style="${s.v>S.tiers.t1?'color:var(--red);font-weight:700':''}">${fp(s.v)}</td><td>${stage[b.stage]}</td></tr>`}).join('')}
  </tbody></table></div>
  ${b?`<section class="card"><h2>${esc(b.code)} ${esc(b.name)}</h2><p class="small">สร้างโดย ${esc(uname(b.createdBy))} เมื่อ ${esc(b.createdAt)}${b.updatedBy?` · แก้ไขล่าสุดโดย ${esc(uname(b.updatedBy))} เมื่อ ${esc(b.updatedAt)}`:''} · จังหวัด ${esc(b.prov)} · Grade ${b.grade} · Business Model ${b.biz}</p>
   ${u.role==='BD'?(ed?`<form id="bef" class="card" style="background:var(--soft)"><div class="row">
     <div style="flex:2 1 200px"><label for="be-name">ชื่อสาขา</label><input id="be-name" value="${esc(b.name)}" required maxlength="120"></div>
     <div><label for="be-prov">จังหวัด</label><select id="be-prov">${PROVS.map(x=>`<option ${x===b.prov?'selected':''}>${x}</option>`).join('')}</select></div>
     <div><label for="be-grade">Site grade</label><select id="be-grade">${GRADES.map(x=>`<option ${x===b.grade?'selected':''}>${x}</option>`).join('')}</select></div>
     <div><label for="be-biz">Business Model</label><select id="be-biz">${BIZ.map(x=>`<option ${x===b.biz?'selected':''}>${x}</option>`).join('')}</select></div></div>
     <p class="small">Layout, signage model และ Machine Cost ผูกกับ Budget จึงแก้ตรงนี้ไม่ได้ ถ้าต้องเปลี่ยน Budget ให้จัดซื้อส่งคำขอแก้ Budget</p>
     <div class="row"><button class="pri">บันทึกการแก้ไข</button><button type="button" class="ghost" data-a="becancel">ยกเลิก</button></div></form>`
    :`<p class="row"><button type="button" data-a="beopen" data-id="${esc(b.code)}">แก้ไขข้อมูลสาขา</button>${used?'<span class="small">ลบไม่ได้เพราะมี quote / Budget / NAV แล้ว</span>':`<button type="button" class="red" data-a="bdel" data-id="${esc(b.code)}">ลบสาขา</button>`}</p>`):''}
   <div class="scroll"><table class="stack"><thead><tr><th>Category</th><th>กลุ่ม</th><th class="n">Budget</th><th class="n">Committed</th><th class="n">Pending</th><th class="n">Actual</th><th class="n">Variance</th></tr></thead><tbody>
   ${CATS.map(c=>{const x=s.cs[c.id];return `<tr><td>${c.name}</td><td>${c.grp}</td><td class="n">${fb(x.bud)}</td><td class="n">${fb(x.com)}</td><td class="n">${x.pend?fb(x.pend):'-'}</td><td class="n">${x.act?fb(x.act):'-'}</td><td class="n" style="${x.exp&&x.v>S.tiers.t1?'color:var(--red);font-weight:700':''}">${x.exp?fp(x.v):'-'}</td></tr>`}).join('')}
   <tr><td><b>รวม</b></td><td></td><td class="n"><b>${fb(s.bud)}</b></td><td class="n"><b>${fb(s.com)}</b></td><td></td><td class="n"><b>${fb(s.act)}</b></td><td class="n"><b>${fp(s.v)}</b></td></tr></tbody></table></div></section>`:''}`;
}

/* ============ BD new branch ============ */
function vNew(){
  const n=UI.nb||(UI.nb={name:'',brand:'WAG',prov:'',layout:'Drive Thru',grade:'B',model:'3',biz:'COCO',machine:'Normal'});
  const ms=modelsFor(n.brand);if(!ms.includes(+n.model))n.model=String(ms[0]);
  const b=boq(n.brand,+n.model,n.machine);const tot=Object.values(b).reduce((a,c)=>a+c,0);
  const prem=(n.grade==='C'||n.grade==='D')&&n.brand!=='JX'&&+n.model>=4;
  const o=(arr,v)=>arr.map(x=>{const[k,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(l)}</option>`}).join('');
  return `<h1>สร้างสาขาใหม่</h1><p class="muted">BD เป็นต้นทาง: cost bracket ที่เลือกตรงนี้จะกลายเป็น Budget ต่อ category ของสาขาทันที</p>
  <div class="grid g2"><form class="card" id="nbf">
   <div class="grid g3"><div><label for="nb-name">ชื่อสาขา</label><input id="nb-name" data-nb="name" value="${esc(n.name)}" placeholder="เช่น รามอินทรา กม.8" required></div>
   <div><label for="nb-brand">แบรนด์</label><select id="nb-brand" data-nb="brand">${o(Object.entries(BRANDS),n.brand)}</select></div>
   <div><label for="nb-prov">จังหวัด</label><select id="nb-prov" data-nb="prov" required><option value="">เลือกจังหวัด</option>${o(PROVS,n.prov)}</select></div>
   <div><label for="nb-layout">Layout</label><select id="nb-layout" data-nb="layout">${o(LAYOUTS,n.layout)}</select></div>
   <div><label for="nb-grade">Site grade</label><select id="nb-grade" data-nb="grade">${o(GRADES,n.grade)}</select></div>
   <div><label for="nb-model">Signage investment model</label><select id="nb-model" data-nb="model">${o(ms.map(m=>[m,modelLabel(n.brand,m)]),n.model)}</select></div>
   <div><label for="nb-biz">Business Model แนะนำ</label><select id="nb-biz" data-nb="biz">${o(BIZ,n.biz)}</select></div>
   <div><label for="nb-machine">Machine Cost</label><select id="nb-machine" data-nb="machine">${o(Object.keys(MACHINE),n.machine)}</select></div></div>
   ${prem?'<p class="notice mt">Model 4-5 เป็นป้ายแบบ Awareness เต็ม ปกติเหมาะกับ site grade A-B ตาม sheet รูปแบบของ model ตรวจสอบอีกครั้งก่อนบันทึก</p>':''}
   <button class="pri mt">บันทึกสาขาและสร้าง Budget</button></form>
  <section class="card"><h2>Budget ที่ระบบจะสร้าง</h2><p class="small">จาก BOQ ${n.brand==='JX'?'sheet AR (JX)':'sheet AR (WAG)'} ยอดก่อน VAT</p>
   <table><tbody>${CATS.map(c=>`<tr><td>${c.name}</td><td class="n">${b[c.id]?fb(b[c.id]):'<span class="small">0 (ยังไม่มีใน BOQ)</span>'}</td></tr>`).join('')}
   <tr><td><b>รวม CAPEX</b></td><td class="n"><b>${fb(tot)}</b></td></tr></tbody></table>
   <p class="small mt">ระบบเครื่องใช้ราคากลางสมมติ รอไฟล์ Machine Cost จริง · Business Model ไม่เปลี่ยน Budget</p></section></div>`;
}

/* ============ Quote check ============ */
function allowedCats(){return me().role==='EN'?CATS.filter(c=>c.own==='EN'):CATS}
function myQuotes(){const u=me();return S.quotes.filter(q=>scope().some(b=>b.code===q.branch)&&(u.role==='PUR'||CAT[q.cat].own==='EN')).slice().sort((a,b)=>b.n-a.n)}
function vQuote(){
  const bs=scope().filter(b=>b.stage!=='done');const f=UI.qf;
  if(!bs.some(b=>b.code===f.branch))f.branch=bs[0]?.code||'';
  if(!allowedCats().some(c=>c.id===f.cat))f.cat=allowedCats()[0].id;
  return `<h1>Quote Check</h1><p class="muted">กรอกใบเสนอราคาด้านซ้าย ระบบคำนวณด้านขวาทันที ถ้ารวมแล้วเกิน Budget ${S.tiers.t1}% ปุ่มสีแดง <b>"ส่งขออนุมัติ"</b> จะขึ้นในกล่องด้านขวา (เกิน ${S.tiers.t1}% ถึง ${S.tiers.t2}% → AC · เกิน ${S.tiers.t2}% → Management) ดูสถานะคำขอได้ที่เมนู <a href="#requests">คำขออนุมัติของฉัน</a></p>
  <div class="grid g2" style="align-items:start"><form class="card" id="qf">
   <div class="grid g3"><div><label for="q-branch">สาขา</label><select id="q-branch" data-q="branch">${bs.map(b=>`<option value="${esc(b.code)}" ${b.code===f.branch?'selected':''}>${esc(b.code)} ${esc(b.name)}</option>`).join('')}</select></div>
   <div><label for="q-cat">Category</label><select id="q-cat" data-q="cat">${allowedCats().map(c=>`<option value="${c.id}" ${c.id===f.cat?'selected':''}>${c.name}</option>`).join('')}</select></div>
   <div><label for="q-vendor">ผู้รับเหมา / supplier</label><input id="q-vendor" autocomplete="off" data-q="vendor" value="${esc(f.vendor)}" placeholder="ชื่อบริษัท" required></div>
   <div><label for="q-amt">ยอดก่อน VAT (บาท)</label><input id="q-amt" autocomplete="off" data-q="amt" inputmode="decimal" value="${esc(f.amt)}" placeholder="0"></div></div>
   <div class="mt"><label for="q-reason">เหตุผล (บังคับเมื่อส่งขออนุมัติ)</label><textarea id="q-reason" data-q="reason" placeholder="เช่น ต่อรองแล้วลดได้ 4% แต่ราคาเหล็กขึ้น">${esc(f.reason)}</textarea></div>
   <div class="mt"><label for="q-file">แนบใบเสนอราคา / Invoice (หลักฐานส่งต่อจัดซื้อและผู้อนุมัติ)</label><input type="file" id="q-file" multiple accept=".pdf,image/*,.xlsx,.xls,.doc,.docx">
   <div class="row mt" style="align-items:center"><button type="button" class="ghost" data-a="samplefile" style="flex:0 0 auto">แนบไฟล์ตัวอย่าง (demo)</button><span class="small">Mock-up: เก็บชื่อไฟล์และรูปตัวอย่างไว้ใน browser นี้เท่านั้น</span></div>
   <div id="qfiles">${fileChips(f.files||[],true,'form')}</div></div></form>
   <section class="card" id="qcalc">${qCalc()}</section></div>`;
}
function vReq(){
  const qs=myQuotes();const cnt=st=>qs.filter(q=>q.status===st).length;
  return `<h1>คำขออนุมัติของฉัน</h1><p class="muted">Quote ทุกใบในแบรนด์ที่รับผิดชอบ Pending = รอผู้อนุมัติ · Approved = เปิด PO ได้ · Rejected = ต้องต่อรองใหม่</p>
  <div class="kpis"><div class="kpi"><div class="l">Pending</div><div class="v" style="color:var(--warn)">${cnt('pending')}</div></div><div class="kpi"><div class="l">Approved</div><div class="v">${cnt('approved')}</div></div><div class="kpi"><div class="l">Rejected</div><div class="v" style="color:var(--red)">${cnt('rejected')}</div></div><div class="kpi"><div class="l">ผ่านโดยไม่ต้องอนุมัติ</div><div class="v">${cnt('passed')}</div></div></div>
  <div class="card scroll"><table class="stack"><thead><tr><th>Quote</th><th>สาขา · Category</th><th class="n">ยอด</th><th class="n">Variance</th><th>สถานะ</th><th>ผลจากผู้อนุมัติ</th><th>PO</th></tr></thead><tbody>
  ${qs.map(q=>`<tr><td>${q.id}<br><span class="small">${esc(q.at)}</span></td><td>${esc(q.branch)} · ${CAT[q.cat].name}<br><span class="small">${esc(q.vendor)}</span></td><td class="n">${fb(q.amt)}</td><td class="n">${fp(q.var)}</td><td>${stPill(q)}</td><td>${q.decision?`${esc(q.decision.note)}<br><span class="small">${esc(uname(q.decision.by))} · ${esc(q.decision.at)}</span>`:(q.status==='pending'?'<span class="small">รออนุมัติ</span>':'-')}</td><td>${esc(q.po)||'-'}${q.status==='pending'&&q.by===S.session?`<br><button type="button" class="ghost" data-a="wdq" data-id="${q.id}" style="min-height:34px">ถอนคำขอ</button>`:''}</td></tr><tr><td colspan="7" style="border-top:0;padding-top:0">${qFiles(q)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function num(v){return parseFloat(String(v??'').replace(/[๐-๙]/g,d=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/[^\d.\-]/g,''))||0}
function readQ(){const g=i=>document.getElementById(i);const f=UI.qf;
  [['q-branch','branch'],['q-cat','cat'],['q-vendor','vendor'],['q-amt','amt'],['q-reason','reason']].forEach(([i,k])=>{const e=g(i);if(e)f[k]=e.value});return f}
function qSig(){const f=readQ();return [f.branch,f.cat,f.vendor,f.amt,f.reason,(f.files||[]).length].join('|')}
let lastSig='';
function refreshCalc(){const c=document.getElementById('qcalc');if(!c)return;const sg=qSig();if(sg===lastSig)return;lastSig=sg;c.innerHTML=qCalc()}
setInterval(refreshCalc,400);
function qCalc(){
  const f=readQ();const b=br(S,f.branch);if(!b)return '<p class="muted">ไม่มีสาขาที่เปิดรับ quote</p>';
  const x=cellOf(S,b,f.cat);const amt=num(f.amt);const t1=S.tiers.t1;
  const ceil=x.bud*(1+t1/100)-x.com;const v=varPct(x.bud,x.com+amt);const tier=tierOf(S,v);
  const over=amt>0&&tier>0;const rem=x.bud-x.com;
  const nf=(f.files||[]).length;
  const steps=over?['กรอก quote + แนบไฟล์','<b class="flag">ขออนุมัติ '+APN[tier]+' (ใส่เหตุผล)</b>','จัดซื้อเปิด PO']:['กรอก quote + แนบไฟล์','<b>ส่งต่อจัดซื้อเปิด PO ได้เลย</b>'];
  const btn=`<p class="small" style="margin:0 0 8px">ขั้นต่อไป: ${steps.join(' → ')}</p>`+(over?`<button type="button" class="red" data-a="submitq" style="width:100%;min-height:52px;font-size:17px">ขออนุมัติ ${APN[tier]} (พร้อมเหตุผล + ไฟล์)</button>${f.reason.trim()?'':'<p class="small flag" style="margin:6px 0 0">ใส่เหตุผลในช่องด้านซ้ายก่อนกด</p>'}<button type="button" class="mt" data-a="reneg" style="width:100%">หรือ บันทึกว่าไปต่อรองใหม่ก่อน</button>`
   :`<button type="button" class="pri" data-a="submitq" style="width:100%;min-height:52px" ${amt>0?'':'disabled'}>${amt>0?'ผ่าน: ส่งต่อจัดซื้อเปิด PO':'กรอกยอดเพื่อเช็ค'}</button><p class="small mt">เพดาน ${fb(Math.max(0,ceil))} ถ้ายอดเกินนี้ ปุ่มจะเปลี่ยนเป็น "ขออนุมัติ"</p>`)+(amt>0&&!nf?'<p class="small flag" style="margin:6px 0 0">ยังไม่ได้แนบไฟล์ใบเสนอราคา / Invoice</p>':'');
  return `<h2>${over?'<span class="flag">เกินงบ '+(x.bud?fp(v):'')+' ต้องขออนุมัติ</span>':'ผลการเช็ค Budget'}</h2>${btn}<div class="calc mt ${over?'over':''}">
   <div class="small">เพดานต่อรอง (รับได้โดยไม่ต้องอนุมัติ)</div><div class="big">${fb(Math.max(0,ceil))}</div>
   <dl><dt>Budget ${CAT[f.cat].name}</dt><dd>${fb(x.bud)}</dd><dt>Committed แล้ว</dt><dd>${fb(x.com)}</dd><dt>Budget คงเหลือ</dt><dd>${fb(rem)}</dd>${x.pend?`<dt>รออนุมัติอยู่</dt><dd>${fb(x.pend)}</dd>`:''}
   <dt>Quote นี้</dt><dd>${fb(amt)}</dd><dt>Variance หลังรวม quote นี้</dt><dd style="${over?'color:var(--red)':''}">${amt?fp(v):'-'}</dd><dt>ผล</dt><dd>${amt?(over?`<span class="flag">${TIERTXT[tier]}</span>`:'<span style="color:var(--ok)">ผ่าน</span>'):'-'}</dd></dl>
   ${over&&ceil>0?`<p class="mt">ต่อรองให้ลดอีก <b>${fb(amt-ceil)}</b> (${(100*(amt-ceil)/amt).toFixed(1)}%) เพื่อไม่ต้องขออนุมัติ</p>`:''}
   ${!x.bud?'<p class="mt small">Category นี้ยังไม่มี Budget ทุก quote ต้องขออนุมัติ (AC/จัดซื้อตั้ง budget ได้ที่หน้าแก้ Budget)</p>':''}
   </div>`;
}

function filesFor(ref){const [k,id]=ref.split(':');if(k==='form')return UI.qf.files||(UI.qf.files=[]);if(k==='po')return UI.poFiles[id]||(UI.poFiles[id]=[]);const q=S.quotes.find(x=>x.id===id);if(!q)return[];return k==='pq'?(q.poFiles||[]):(q.files||[])}
function fileChips(fs,rm,ref){return fs.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${fs.map((x,i)=>`<span class="pill" style="display:inline-flex;gap:6px;align-items:center">${x.id&&x.hasData?`<a href="/api/file/${encodeURIComponent(x.id)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(x.name)}</a>`:esc(x.name)} <span class="small">${Math.max(1,Math.round(x.size/1024))} KB</span>${rm?`<button type="button" data-a="rmfile" data-ref="${ref}" data-i="${i}" aria-label="ลบไฟล์" style="min-height:28px;padding:0 8px">×</button>`:''}</span>`).join('')}</div>`:(rm?'':'<div class="small" style="margin-top:4px">ไม่มีไฟล์แนบ</div>')}
function qFiles(q){return fileChips(q.files||[],false,'q:'+q.id)}
function poFilesOf(q){return fileChips(q.poFiles||[],false,'pq:'+q.id).replace('ไม่มีไฟล์แนบ','ยังไม่มีไฟล์ PO')}
function readFiles(list){return Promise.all([...list].map(f=>new Promise(res=>{const o={name:f.name,size:f.size,type:f.type};if(f.size>2400000){toast(`${f.name} ใหญ่เกิน 2.4 MB`);res(null);return}const r=new FileReader();r.onload=()=>{o.data=r.result;res(o)};r.onerror=()=>res(null);r.readAsDataURL(f)}))).then(a=>a.filter(Boolean))}
function rerenderFiles(ref){const [k,id]=ref.split(':');if(k==='form'){const e=$('#qfiles');if(e)e.innerHTML=fileChips(filesFor(ref),true,ref);refreshCalc()}else if(k==='po'){const e=$('#pfl-'+id);if(e)e.innerHTML=fileChips(filesFor(ref),true,ref)}}

/* ============ approvals ============ */
function vAppr(){
  const role=me().role;const ps=S.quotes.filter(q=>q.status==='pending'&&APR[q.tier]===role).sort((a,b)=>b.n-a.n);const done=S.quotes.filter(q=>q.decision&&APR[q.tier]===role).sort((a,b)=>a.decision.at<b.decision.at?1:-1).slice(0,8);
  const nb=role==='MGT'?S.budgetReqs.filter(r=>r.status==='pending').length:0;return `<h1>${ps.length+nb?`รออนุมัติ ${ps.length+nb} รายการ`:'ไม่มีรายการรออนุมัติ'}</h1><p class="muted">${role==='AC'?`คิวของ AC: quote ที่ทำให้ Variance เกิน ${S.tiers.t1}% ถึง ${S.tiers.t2}% (เกิน ${S.tiers.t2}% ไปที่ Management)`:`คิวของ Management: quote ที่ทำให้ Variance เกิน ${S.tiers.t2}% และคำขอแก้ Budget ทุกรายการ`} · ผู้ขอและผู้อนุมัติเป็นคนละคนเสมอ</p>
  ${role==='MGT'?brCards():''}
  ${ps.map(q=>{const b=br(S,q.branch);const x=cellOf(S,b,q.cat);const v=varPct(x.bud,x.com+q.amt);const self=q.by===S.session;
   return `<section class="card"><div class="row" style="align-items:start"><div><h2>${esc(q.branch)} ${esc(b.name)} · ${CAT[q.cat].name}</h2>
   <p class="small">${q.id} · ${esc(q.vendor)} · ขอโดย ${esc(uname(q.by))} เมื่อ ${esc(q.at)}</p><p><b>เหตุผล:</b> ${esc(q.reason)||'-'}</p><p style="margin:0"><b>ไฟล์แนบ:</b></p>${qFiles(q)}
   ${q.hist.length?`<p class="small">ประวัติต่อรอง: ${q.hist.map(h=>`${fb(h.amt)} (${esc(h.note)})`).join(' → ')} → ${fb(q.amt)}</p>`:''}</div>
   <div class="calc over"><div class="small">Variance ถ้าอนุมัติ</div><div class="big">${fp(v)}</div><dl><dt>Budget</dt><dd>${fb(x.bud)}</dd><dt>Committed</dt><dd>${fb(x.com)}</dd><dt>Quote</dt><dd>${fb(q.amt)}</dd><dt>เกินงบ</dt><dd>${fb(x.com+q.amt-x.bud)}</dd><dt>Approver</dt><dd>${APN[q.tier]}</dd></dl></div></div>
   <div class="row mt"><div><label for="rj-${q.id}">เหตุผล (บังคับเมื่อ Reject)</label><input id="rj-${q.id}" placeholder="เช่น ให้ต่อรองใหม่ไม่เกิน 5%"></div>
   <button class="pri" data-a="approve" data-id="${q.id}" ${self?'disabled':''}>Approve</button><button class="red" data-a="reject" data-id="${q.id}" ${self?'disabled':''}>Reject</button></div></section>`}).join('')}
  <section class="card"><h2>ตัดสินล่าสุด</h2><div class="scroll"><table class="stack"><thead><tr><th>Quote</th><th>สาขา · Category</th><th class="n">ยอด</th><th>ผล</th><th>โดย</th></tr></thead><tbody>
  ${done.map(q=>`<tr><td>${q.id}</td><td>${esc(q.branch)} · ${CAT[q.cat].name}</td><td class="n">${fb(q.amt)}</td><td>${stPill(q)} <span class="small">${esc(q.decision.note)}</span></td><td>${esc(uname(q.decision.by))}<br><span class="small">${esc(q.decision.at)}</span></td></tr>`).join('')}</tbody></table></div></section>`;
}

/* ============ PO ============ */

function poSummary(q){const ap=q.decision?`${uname(q.decision.by)} (${q.decision.at})`:'ไม่ต้องอนุมัติ (ไม่เกิน '+S.tiers.t1+'% ของ Budget)';
  return `PO: ${q.po}\nวันที่เปิด: ${q.poAt||'-'}\nสาขา: ${q.branch} ${(S.branches.find(b=>b.code===q.branch)||{}).name||''}\nรายการ: ${CAT[q.cat].name}\nSupplier: ${q.vendor}\nยอด (ก่อน VAT): ${fb(q.amt)}\nอ้างอิงใบเสนอราคา: ${q.id}\nผู้อนุมัติ: ${ap}\nผู้เปิด PO: ${q.poBy?uname(q.poBy):'จัดซื้อ'}`}
function expDoc(q,k){const fs=(k==='po'?q.poFiles:q.files)||[];const f=fs[0];if(f&&f.hasData){window.open('/api/file/'+encodeURIComponent(f.id),'_blank','noopener');return}const title=k==='po'?'ใบสั่งซื้อ (PO)':'ใบเสนอราคา / Invoice';
  const m=document.createElement('div');m.className='pop';m.style.cssText='top:60px;left:50%;transform:translateX(-50%);width:min(560px,94vw);max-height:84vh;overflow:auto;z-index:99';
  const body=f&&f.data?`<img alt="" src="${f.data}" style="max-width:100%">`:`<div style="border:1px dashed #9ca3af;border-radius:10px;padding:14px;background:#fff;color:#111"><b>${title} (ตัวอย่างจำลอง)</b><pre style="white-space:pre-wrap;font:inherit;margin:8px 0 0">${esc(poSummary(q))}</pre></div>`;
  m.innerHTML=`<h3>${esc(f?f.name:title)}</h3><p class="small">ข้อมูลตัวอย่าง: รายการนี้ไม่มีไฟล์จริงแนบ ระบบจึงแสดงสรุปแทน ไฟล์ที่ upload จริงจะเปิดจาก server</p>${body}<p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pri" data-x="dl">ลองดาวน์โหลด</button><button type="button" data-x="cp">คัดลอกสรุป</button><button type="button" data-x="cl">ปิด</button></p>`;
  m.querySelector('[data-x=cl]').onclick=()=>m.remove();
  m.querySelector('[data-x=cp]').onclick=()=>copyTxt(poSummary(q));
  m.querySelector('[data-x=dl]').onclick=()=>{const base=(f?f.name:q.po+'.pdf').replace(/\.[a-z]+$/i,'');const html=`<!doctype html><meta charset="utf-8"><title>${esc(base)}</title><body style="font-family:sans-serif;max-width:640px;margin:24px auto"><h2>${title} (ตัวอย่าง)</h2><pre style="font:inherit;white-space:pre-wrap">${esc(poSummary(q))}</pre></body>`;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=base+'_ตัวอย่าง.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
  document.body.appendChild(m)}
function copyTxt(t){const ok=()=>toast('คัดลอกสรุป PO แล้ว วางในอีเมล/LINE ถึง supplier ได้เลย');const fb2=()=>{try{const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();const r=document.execCommand('copy');ta.remove();r?ok():toast('คัดลอกไม่สำเร็จ')}catch(e){toast('คัดลอกไม่สำเร็จ')}};try{navigator.clipboard.writeText(t).then(ok,fb2)}catch(e){fb2()}}
function poList(){
  const rows=S.quotes.filter(q=>q.po&&scope().some(b=>b.code===q.branch)).sort((a,b)=>(b.poAt||'')>(a.poAt||'')?1:-1);
  return `<div class="card scroll"><table class="stack"><thead><tr><th>PO</th><th>สาขา · Category</th><th>Supplier</th><th class="n">ยอด</th><th>ไฟล์ PO (จากจัดซื้อ)</th><th>ใบเสนอราคา / Invoice</th><th>ส่งต่อ supplier</th></tr></thead><tbody>
  ${rows.map(q=>`<tr><td><b>${esc(q.po)}</b><br><span class="small">${esc(q.poAt||'')}${q.poBy?' · '+esc(uname(q.poBy)):''}</span></td><td>${esc(q.branch)} · ${CAT[q.cat].name}<br><span class="small">${q.id}</span></td><td>${esc(q.vendor)}</td><td class="n">${fb(q.amt)}</td><td>${poFilesOf(q)}</td><td>${qFiles(q)}</td><td><div style="display:flex;flex-direction:column;gap:6px;min-width:150px"><button type="button" class="pri" data-a="exp" data-k="po" data-id="${q.id}">ดาวน์โหลดไฟล์ PO</button><button type="button" data-a="exp" data-k="q" data-id="${q.id}">ดาวน์โหลด Quote</button><button type="button" data-a="cpo" data-id="${q.id}">คัดลอกสรุป PO</button></div></td></tr>`).join('')||'<tr><td colspan="7" class="muted">ยังไม่มี PO</td></tr>'}</tbody></table></div>`;
}
function vPos(){return `<h1>PO ที่เปิดแล้ว</h1><p class="muted">จัดซื้อแนบไฟล์ PO ที่เปิดจาก NAV ไว้ที่นี่ ทีม EN, BD, AC และ Management ใช้ไฟล์นี้สื่อสารกลับไปที่ supplier ได้ ไม่ต้องไปขอจากจัดซื้อ</p>${poList()}`}
function vPO(){
  const ready=S.quotes.filter(q=>(q.status==='passed'||q.status==='approved')&&!q.po);
  const blocked=S.quotes.filter(q=>q.status==='pending');
  return `<h1>${ready.length} quote พร้อมเปิด PO</h1><p class="muted">คิวงานของจัดซื้อ: quote ที่ <b>ผ่าน (ไม่เกิน ${S.tiers.t1}%)</b> หรือเกินแต่ <b>Approved โดย AC/Management</b> แล้ว เปิด PO ใน NAV ตามรายการนี้ ใส่เลข quote ในช่องอ้างอิงของ PO แล้วกลับมา <b>ลากไฟล์ PO ที่เปิดแล้วมาวาง</b> พร้อมบันทึกเลข PO ทีมอื่นจะเห็นไฟล์ที่เมนู "PO ที่เปิดแล้ว" เพื่อสื่อสารกลับไปที่ supplier</p>
  ${ready.map(q=>`<section class="card"><div class="row" style="align-items:start"><div style="flex:1 1 260px"><h3>${q.id} · ${esc(q.branch)} · ${CAT[q.cat].name}</h3><p class="small" style="margin:0">Supplier ${esc(q.vendor)} · ${fb(q.amt)}</p><p style="margin:6px 0">${q.status==='approved'?`<span class="pill p-app">Approved โดย ${q.decision&&q.decision.by==='u5'?'AC':'Management'}</span>${q.reason?`<span class="small"> ${esc(q.reason)}</span>`:''}`:`<span class="pill p-pass">ผ่าน (ไม่เกิน ${S.tiers.t1}%)</span>`}</p><div class="small">ใบเสนอราคา / Invoice</div>${qFiles(q)}</div>
   <div style="flex:2 1 320px"><label for="po-${q.id}">เลข PO ใน NAV</label><input id="po-${q.id}" autocomplete="off" placeholder="PO-${pad(S.seq.po+1,5)}">
   <div class="dz" data-dz="${q.id}"><label for="pf-${q.id}" style="margin:0 0 6px;color:var(--ink)">ลากไฟล์ PO มาวางที่นี่ หรือกดเลือกไฟล์</label><input type="file" id="pf-${q.id}" multiple accept=".pdf,image/*,.xlsx,.xls"></div>
   <div id="pfl-${q.id}">${fileChips(UI.poFiles[q.id]||[],true,'po:'+q.id)}</div>
   <div class="row mt"><button type="button" class="ghost" data-a="samplepo" data-id="${q.id}">แนบไฟล์ PO ตัวอย่าง (demo)</button><button type="button" class="pri" data-a="po" data-id="${q.id}">บันทึก PO และส่งไฟล์ให้ทีม</button></div></div></div></section>`).join('')||'<p class="muted">ไม่มี quote รอเปิด PO</p>'}
  ${blocked.length?`<p class="muted">ยังเปิด PO ไม่ได้ (รออนุมัติ): ${blocked.map(q=>`${q.id} ${esc(q.branch)} ${CAT[q.cat].name}`).join(', ')}</p>`:''}
  <h2 class="mt">PO ที่เปิดแล้ว</h2>${poList()}`;
}

/* ============ NAV upload ============ */
function sampleNav(){
  const rows=[['po_no','quote_no','branch_code','category','vendor','amount','po_date']];
  const t=new Date();const d=`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`;
  let i=0;S.quotes.filter(q=>q.po&&!S.nav.some(r=>r.po===q.po)).forEach(q=>{i++;const amt=i===2?Math.round(q.amt*1.06):q.amt;rows.push([q.po,q.id,q.branch,q.cat,q.vendor,amt,d])});
  rows.push(['PO-90027','','WAG-003','water','หจก. ประปาช่าง',8900,d]);
  return rows.map(r=>r.join(',')).join('\n');
}
function vNav(){
  const L=UI.lastImport;
  return `<h1>Upload ไฟล์ NAV</h1><p class="muted">AC upload ไฟล์ export PO จาก NAV สัปดาห์ละครั้ง ระบบอัปเดต Actual และ flag PO ที่ไม่มีเลข quote หรือยอดต่างจาก quote · Phase 1 ใช้ไฟล์ CSV ตัวอย่าง</p>
  <div class="grid g2"><section class="card"><label for="navfile">ไฟล์ CSV จาก NAV</label><input type="file" id="navfile" accept=".csv,text/csv">
   <label for="navtext" class="mt">หรือวางข้อมูล CSV</label><textarea id="navtext" style="min-height:180px;font-size:13px;font-family:ui-monospace,monospace">${esc(UI.navText)}</textarea>
   <div class="row mt"><button data-a="navsample">ใช้ไฟล์ตัวอย่าง</button><button class="pri" data-a="navimport">Import</button></div>
   <p class="small">คอลัมน์: po_no, quote_no, branch_code, category, vendor, amount, po_date</p></section>
  <section class="card"><h2>ผล import ล่าสุด</h2>${L?`<p>${L.rows.length} แถว · <span class="flag">${L.rows.filter(r=>r.flags.length).length} flag</span></p><div class="scroll"><table class="stack"><thead><tr><th>PO</th><th>Quote</th><th>สาขา · Category</th><th class="n">ยอด</th><th>Flag</th></tr></thead><tbody>${L.rows.map(r=>`<tr><td>${esc(r.po)}</td><td>${esc(r.quote)||'-'}</td><td>${esc(r.branch)} · ${esc(CAT[r.cat]?.name||r.cat)}</td><td class="n">${fb(r.amt)}</td><td>${r.flags.map(f=>`<span class="flag">${FLAGTXT[f]}</span>`).join('<br>')||'OK'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">ยังไม่ได้ import ในรอบนี้</p>'}
  <h3 class="mt">ประวัติการ upload</h3>${S.uploads.map(u=>`<p class="small">${esc(u.at)} · ${esc(u.file)} · ${u.rows} แถว · flag ${u.flags} · ${esc(uname(u.by))}</p>`).join('')}</section></div>`;
}
const FLAGTXT={noquote:'PO ไม่มี quote',diff:'ยอดต่างจาก quote',notapproved:'quote ยังไม่อนุมัติ',bad:'ข้อมูลไม่ครบ'};
async function importNav(text,file){
  if(!text.trim()){toast('ไม่พบข้อมูลในไฟล์');return}
  const r=await act('navImport',{text,file});if(!r)return;
  const nf=r.rows.filter(x=>x.flags.length).length;UI.lastImport={rows:r.rows};UI.navText='';render();toast(`Import ${r.rows.length} แถว · flag ${nf}`);
}

/* ============ budget edit ============ */
const BST={pending:['Pending','p-pend'],approved:['Approved','p-app'],rejected:['Rejected','p-rej']};
function histTable(rows){
  rows=rows.slice().sort((a,b)=>a.at<b.at?1:-1);const isAC=me().role==='AC';
  return `<div class="card scroll"><table class="stack"><thead><tr><th>เวลาที่ขอ</th><th>สาขา · Category</th><th class="n">ค่าเดิม</th><th class="n">ค่าใหม่</th><th>เหตุผล</th><th>ผู้ขอ</th><th>Management</th><th>AC รับทราบ</th></tr></thead><tbody>
  ${rows.map(r=>{const b=br(S,r.branch);const st=BST[r.status];return `<tr><td>${esc(r.at)}<br><span class="small">${r.id}</span></td><td>${esc(r.branch)} ${esc(b?.name||'')}<br><span class="small">${CAT[r.cat].name}</span></td><td class="n">${fb(r.old)}</td><td class="n"><b>${fb(r.new)}</b><br><span class="small">${fp(r.old?(r.new-r.old)/r.old*100:Infinity)}</span></td><td>${esc(r.reason)}</td><td>${esc(uname(r.by))}</td>
  <td><span class="pill ${st[1]}">${st[0]}</span>${r.decision?`<div class="small">${esc(uname(r.decision.by))} · ${esc(r.decision.at)}<br>${esc(r.decision.note)}</div>`:'<div class="small">รอ Management</div>'}</td>
  <td>${r.status==='approved'?(r.ack?`<span class="pill p-app">รับทราบแล้ว</span><div class="small">${esc(uname(r.ack.by))} · ${esc(r.ack.at)}</div>`:(isAC?`<button type="button" class="pri" data-a="back" data-id="${r.id}">รับทราบ</button>`:'<span class="small">รอ AC รับทราบ</span>')):'-'}</td></tr>`}).join('')||'<tr><td colspan="8" class="muted">ยังไม่มีรายการ</td></tr>'}</tbody></table></div>`;
}
function vBudgetHist(){const u=me();const un=unack();
  return `<h1>ประวัติการแก้ Budget</h1><p class="muted">ทุก transaction ที่มีการแก้ Budget: ใครขอ เมื่อไร ค่าเดิม ค่าใหม่ เหตุผล ผล Management และ AC รับทราบหรือยัง${u.role==='AC'&&un?` · <b class="flag">รอท่านรับทราบ ${un} รายการ</b>`:''}</p>${histTable(S.budgetReqs)}`;
}
function vBudget(){
  const bs=scope();if(!bs.some(b=>b.code===UI.bb))UI.bb=bs[0]?.code||'';
  const b=br(S,UI.bb);const base=b&&boq(b.brand,b.model,b.machine);
  const pc=new Set(S.budgetReqs.filter(r=>r.branch===UI.bb&&r.status==='pending').map(r=>r.cat));
  return `<h1>ขอแก้ Budget</h1><p class="muted">เฉพาะจัดซื้อแก้ได้ ทุกการแก้ต้องส่งให้ <b>Management อนุมัติ</b> Budget จริงเปลี่ยนเมื่อ Approve แล้ว ระบบแจ้ง AC และเก็บทุก transaction ที่ <a href="#budgethist">ประวัติ Budget</a></p>
  <div class="card"><label for="bb">สาขา</label><select id="bb" data-a2="bb">${bs.map(x=>`<option value="${esc(x.code)}" ${x.code===UI.bb?'selected':''}>${esc(x.code)} ${esc(x.name)}</option>`).join('')}</select></div>
  ${b?`<section class="card"><div class="scroll"><table class="stack"><thead><tr><th>Category</th><th class="n">ค่าจาก BOQ</th><th class="n">Budget ปัจจุบัน</th><th>Budget ใหม่ที่ขอ</th></tr></thead><tbody>
  ${CATS.map(c=>`<tr><td>${c.name}${pc.has(c.id)?' <span class="pill p-pend">รอ Management อนุมัติ</span>':''}</td><td class="n">${fb(base[c.id])}</td><td class="n">${fb(b.budget[c.id])}</td><td><input id="bud-${c.id}" inputmode="decimal" autocomplete="off" value="${b.budget[c.id]}" ${pc.has(c.id)?'disabled':''} style="max-width:10em;text-align:right" aria-label="Budget ใหม่ ${c.name}"></td></tr>`).join('')}
  </tbody></table></div><div class="row mt"><div><label for="bud-reason">เหตุผล (บังคับ)</label><input id="bud-reason" autocomplete="off" placeholder="เช่น ไฟฟ้าชั่วคราวภูมิภาค"></div><button class="pri" data-a="savebud">ส่งคำขอแก้ Budget ให้ Management</button></div></section>
  <h2>ประวัติของ ${esc(b.code)}</h2>${histTable(S.budgetReqs.filter(r=>r.branch===b.code))}`:''}`;
}
function brCards(){return S.budgetReqs.filter(r=>r.status==='pending').sort((a,b)=>a.at<b.at?1:-1).map(r=>{const b=br(S,r.branch);const d=r.new-r.old;
  return `<section class="card" style="border:2px solid var(--warn)"><div class="row" style="align-items:start"><div><h2>ขอแก้ Budget · ${esc(r.branch)} ${esc(b.name)} · ${CAT[r.cat].name}</h2><p class="small">${r.id} · ขอโดย ${esc(uname(r.by))} (จัดซื้อ) เมื่อ ${esc(r.at)}</p><p><b>เหตุผล:</b> ${esc(r.reason)}</p></div>
  <div class="calc"><div class="small">Budget ที่ขอเปลี่ยน</div><div class="big" style="font-size:26px">${fb(r.old)} → ${fb(r.new)}</div><dl><dt>ส่วนต่าง</dt><dd>${d>0?'+':''}${fb(d)} (${fp(r.old?d/r.old*100:Infinity)})</dd><dt>AC</dt><dd>รับแจ้งเมื่ออนุมัติ</dd></dl></div></div>
  <div class="row mt"><div><label for="brj-${r.id}">เหตุผล (บังคับเมื่อ Reject)</label><input id="brj-${r.id}" autocomplete="off"></div><button class="pri" data-a="bapprove" data-id="${r.id}">Approve</button><button class="red" data-a="breject" data-id="${r.id}">Reject</button></div></section>`}).join('')}

/* ============ tiers ============ */
function vTiers(){
  return `<h1>ตั้งค่า Approval tier</h1><p class="muted">AC ปรับ % ได้เองโดยไม่ต้องแก้ code จัดซื้อและ EN ไม่มีสิทธิ์ approve ส่วนคำขอแก้ Budget ต้องให้ Management อนุมัติเสมอ</p>
  <section class="card"><table><thead><tr><th>Variance %</th><th>Approver</th></tr></thead><tbody>
  <tr><td>≤ <input id="t1" inputmode="decimal" value="${S.tiers.t1}" style="max-width:6em" aria-label="Threshold tier 1">%</td><td>ไม่ต้อง approve</td></tr>
  <tr><td>&gt; ${S.tiers.t1}% ถึง <input id="t2" inputmode="decimal" value="${S.tiers.t2}" style="max-width:6em" aria-label="Threshold tier 2">%</td><td>AC (บัญชี)</td></tr>
  <tr><td>&gt; ${S.tiers.t2}%</td><td>Management</td></tr></tbody></table>
  <p class="mt"><button class="pri" data-a="savetier">บันทึก</button></p></section>
  <section class="card"><h2>ข้อมูลตัวอย่าง</h2><p class="muted">ล้างข้อมูลทั้งหมดใน database แล้วใส่ข้อมูลตัวอย่างชุดเริ่มต้นใหม่ (บัญชีผู้ใช้ไม่ถูกลบ)</p><button class="red" data-a="reset">รีเซ็ตข้อมูลตัวอย่าง</button></section>`;
}

/* ============ audit ============ */
function vAudit(){
  return `<h1>Audit log</h1><p class="muted">ทุก action: ใคร เมื่อไร อะไร ค่าเดิม → ค่าใหม่</p>
  <div class="card scroll"><table class="stack"><thead><tr><th>เวลา</th><th>ผู้ใช้</th><th>Action</th><th>อ้างอิง</th><th>รายละเอียด</th></tr></thead><tbody>
  <tr><td colspan="5" style="border:0;padding:0 0 10px"><label for="aq">ค้นหาใน audit log (ผู้ใช้, action, อ้างอิง)</label><input id="aq" data-aq="1" type="search" autocomplete="off" value="${esc(UI.aq)}"></td></tr>
  ${S.audit.filter(a=>!UI.aq.trim()||[uname(a.by),a.act,a.ref,a.detail,a.at].join(' ').toLowerCase().includes(UI.aq.trim().toLowerCase())).slice(0,200).map(a=>`<tr><td>${esc(a.at)}</td><td>${esc(uname(a.by))}</td><td>${esc(a.act)}</td><td>${esc(a.ref)}</td><td>${esc(a.detail)}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ============ events ============ */
const app=$('#app');
app.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.id==='bef'){const r=await act('updateBranch',{code:UI.be,name:$('#be-name').value,prov:$('#be-prov').value,grade:$('#be-grade').value,biz:$('#be-biz').value});if(!r)return;UI.be=null;render();toast('บันทึกข้อมูลสาขาแล้ว');return}
  if(e.target.id==='nbf'){const n=UI.nb;if(!n.name.trim()||!n.prov){toast('กรอกชื่อสาขาและจังหวัด');return}
    const r=await act('createBranch',{name:n.name,brand:n.brand,prov:n.prov,layout:n.layout,grade:n.grade,model:+n.model,biz:n.biz,machine:n.machine});if(!r)return render();
    UI.nb=null;UI.bsel=r.code;location.hash='branches';render();toast(`สร้าง ${r.code} และ Budget แล้ว`);}
});
app.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.q){UI.qf[t.dataset.q]=t.value;refreshCalc();return}
  if(t.dataset.nb&&t.tagName==='INPUT'){UI.nb[t.dataset.nb]=t.value;return}
  if(t.id==='navtext')UI.navText=t.value;
  if(t.dataset.bf==='q'||t.dataset.aq){const pos=t.selectionStart;if(t.dataset.aq)UI.aq=t.value;else UI.bf.q=t.value;render();const n=document.getElementById(t.id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}return}
});
app.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.f!==undefined&&t.id.startsWith('f-')){UI.f[t.dataset.f]=t.value;render();return}
  if(t.dataset.bf&&t.tagName==='SELECT'){UI.bf[t.dataset.bf]=t.value;render();return}
  if(t.dataset.q){UI.qf[t.dataset.q]=t.value;if(t.tagName==='SELECT')render();return}
  if(t.dataset.nb){UI.nb[t.dataset.nb]=t.value;if(t.tagName!=='SELECT')return;render();const el=$('#'+t.id);if(el)el.focus();return}
  if(t.dataset.a2==='bb'){UI.bb=t.value;render();return}
  if(t.id==='q-file'&&t.files.length){readQ();readFiles(t.files).then(a=>{UI.qf.files=(UI.qf.files||[]).concat(a);t.value='';rerenderFiles('form')});return}
  if(t.id.startsWith('pf-')&&t.files.length){const id=t.id.slice(3);readFiles(t.files).then(a=>{filesFor('po:'+id).push(...a);t.value='';rerenderFiles('po:'+id)});return}
  if(t.id==='navfile'&&t.files[0]){const f=t.files[0];f.text().then(x=>{UI.navText=x;UI.navFile=f.name;render()})}
});
['keyup','paste','compositionend','blur'].forEach(ev=>app.addEventListener(ev,()=>setTimeout(refreshCalc,0),true));
app.addEventListener('dragover',e=>{if(e.target.closest('[data-dz]'))e.preventDefault()});
app.addEventListener('drop',e=>{const z=e.target.closest('[data-dz]');if(!z)return;e.preventDefault();const id=z.dataset.dz;readFiles(e.dataTransfer.files).then(a=>{filesFor('po:'+id).push(...a);rerenderFiles('po:'+id)})});
app.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.a==='selb'){e.preventDefault();e.target.click()}});
app.addEventListener('click',async e=>{
  const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a,id=el.dataset.id;
  if(a==='navopen'){UI.nav=true;render();return}
  if(a==='exp'){const q=S.quotes.find(x=>x.id===el.dataset.id);if(q)expDoc(q,el.dataset.k);return}
  if(a==='cpo'){const q=S.quotes.find(x=>x.id===el.dataset.id);if(q)copyTxt(poSummary(q));return}
  if(a==='csv'){const rows=[['branch','name','brand','province','budget','capex','variance_pct']].concat(filtered().map(b=>{const x=branchSum(S,b);return [b.code,b.name,BRANDS[b.brand],b.prov,Math.round(x.bud),Math.round(x.eac),x.v.toFixed(1)]}));const t=rows.map(r=>r.map(c=>/[",\n]/.test(c)?'"'+String(c).replace(/"/g,'""')+'"':c).join(',')).join('\n');try{navigator.clipboard.writeText(t).then(()=>toast('คัดลอก CSV แล้ว วางใน Excel ได้เลย'),()=>toast('คัดลอกไม่สำเร็จ'))}catch(e){toast('คัดลอกไม่สำเร็จ')}return}
  if(a==='navclose'){UI.nav=false;render();return}
  if(a==='nav'){UI.nav=false;setTimeout(render,0);return}
  if(a==='closesent'){UI.sent='';render();return}
  if(a==='samplefile'){readQ();UI.qf.files=(UI.qf.files||[]).concat({name:`Quotation_${UI.qf.branch}_${UI.qf.cat}.pdf`,size:184320,type:'application/pdf'});rerenderFiles('form');return}
  if(a==='rmfile'){filesFor(el.dataset.ref).splice(+el.dataset.i,1);rerenderFiles(el.dataset.ref);return}
  if(a==='samplepo'){const v=($('#po-'+id).value||'').trim()||'PO-'+pad(S.seq.po+1,5);filesFor('po:'+id).push({name:`PO_${v}.pdf`,size:96256,type:'application/pdf'});rerenderFiles('po:'+id);return}
  if(a==='reset'){if(!confirm('รีเซ็ตข้อมูลตัวอย่างทั้งหมดใน database? รายการที่ทำไว้จะหายทั้งหมด'))return;const r=await act('resetDemo',{});if(!r)return;UI.lastImport=null;UI.navText='';render();toast('รีเซ็ตข้อมูลตัวอย่างแล้ว');return}
  if(a==='logout'){await act('logout',{});document.querySelectorAll('.toast').forEach(x=>x.remove());window.capexSignOut?window.capexSignOut():location.href='/auth/sign-in';return}
  if(a==='beopen'){UI.be=id;render();return}
  if(a==='becancel'){UI.be=null;render();return}
  if(a==='bdel'){if(!confirm(`ลบสาขา ${id}? ลบแล้วกู้คืนไม่ได้`))return;const r=await act('deleteBranch',{code:id});if(!r)return;UI.bsel='';render();toast(`ลบ ${id} แล้ว`);return}
  if(a==='wdq'){if(!confirm(`ถอน quote ${id}? ผู้อนุมัติจะไม่เห็นรายการนี้อีก`))return;const r=await act('withdrawQuote',{id});if(!r)return;render();toast(`ถอน ${id} แล้ว`);return}
  if(a==='pop'){UI.pop=!UI.pop;render();return}
  if(a==='selb'){UI.sel=id;render();return}
  if(a==='bsel'){UI.bsel=id;render();return}
  if(a==='reneg'){const f=readQ();const amt=num(f.amt);const r=await act('renegotiate',{branch:f.branch,cat:f.cat,vendor:f.vendor,amt});if(!r)return;UI.qf.hist=(UI.qf.hist||[]).concat({amt,at:nowStr(),note:'ต่อรองใหม่'});toast('บันทึกแล้ว กรอกราคาใหม่หลังต่อรอง');UI.qf.amt='';render();return}
  if(a==='submitq'){const f=readQ();const b=br(S,f.branch);const amt=num(f.amt);
    if(!f.vendor.trim()){toast('กรอกชื่อผู้รับเหมา/supplier');return}if(amt<=0){toast('กรอกยอด');return}
    const x=cellOf(S,b,f.cat);const v=varPct(x.bud,x.com+amt);const tier=tierOf(S,v);
    if(tier>0&&!f.reason.trim()){toast('ใส่เหตุผลก่อนส่งขออนุมัติ');$('#q-reason')?.focus();return}
    const r=await act('submitQuote',{branch:f.branch,cat:f.cat,vendor:f.vendor,amt,reason:f.reason,hist:(f.hist||[]).filter(h=>h.amt),files:f.files||[]});if(!r)return render();
    ['q-vendor','q-amt','q-reason'].forEach(i=>{const e=document.getElementById(i);if(e)e.value=''});UI.sent=r.id;UI.qf={branch:f.branch,cat:f.cat,vendor:'',amt:'',note:'',reason:'',files:[]};lastSig='';render();scrollTo(0,0);toast(r.tier>0?`${r.id} ส่งถึง ${APN[r.tier]} แล้ว`:`${r.id} ส่งต่อจัดซื้อเปิด PO แล้ว`);return}
  if(a==='approve'||a==='reject'){const q=S.quotes.find(x=>x.id===id);const n=($('#rj-'+id)?.value||'').trim();
    if(q.by===S.session){toast('อนุมัติ quote ของตัวเองไม่ได้');return}
    if(a==='reject'&&!n){toast('Reject ต้องใส่เหตุผล');$('#rj-'+id)?.focus();return}
    const r=await act('decideQuote',{id,decision:a,note:n});if(!r)return;render();toast(`${id} ${a==='approve'?'Approved':'Rejected'}`);return}
  if(a==='po'){const fs=filesFor('po:'+id);if(!fs.length){toast('แนบไฟล์ PO ที่เปิดจาก NAV ก่อน (หรือกดแนบไฟล์ตัวอย่าง)');return}
    const po=($('#po-'+id).value||'').trim();const r=await act('openPO',{id,po,files:fs});if(!r)return;delete UI.poFiles[id];render();toast(`${id} → ${r.po} ส่งไฟล์ให้ทีมแล้ว`);return}
  if(a==='navsample'){UI.navText=sampleNav();UI.navFile='NAV_PO_sample.csv';render();return}
  if(a==='navimport'){const t=$('#navtext').value;const fn=UI.navFile;UI.navFile='';await importNav(t,fn);return}
  if(a==='savebud'){const b=br(S,UI.bb);const r0=$('#bud-reason').value.trim();const changes={};
    CATS.forEach(c=>{const inp=$('#bud-'+c.id);if(!inp||inp.disabled||!inp.value.trim())return;const v=num(inp.value);if(v!==b.budget[c.id])changes[c.id]=v});
    if(!Object.keys(changes).length){toast('ไม่มีค่าที่เปลี่ยน');return}if(!r0){toast('ใส่เหตุผลการแก้');$('#bud-reason').focus();return}
    const r=await act('budgetRequest',{branch:b.code,reason:r0,changes});if(!r)return;render();toast(`ส่งคำขอแก้ Budget ${r.count} รายการให้ Management แล้ว`);return}
  if(a==='bapprove'||a==='breject'){const n=($('#brj-'+id)?.value||'').trim();
    if(a==='breject'&&!n){toast('Reject ต้องใส่เหตุผล');$('#brj-'+id)?.focus();return}
    const r=await act('budgetDecide',{id,decision:a==='bapprove'?'approve':'reject',note:n});if(!r)return;render();toast(`${id} ${a==='bapprove'?'Approved':'Rejected'}`);return}
  if(a==='back'){const r=await act('budgetAck',{id});if(!r)return;render();toast(`รับทราบ ${id} แล้ว`);return}
  if(a==='savetier'){const t1=parseFloat($('#t1').value),t2=parseFloat($('#t2').value);if(!(t1>=0&&t2>t1)){toast('Tier 2 ต้องมากกว่า Tier 1');return}
    const r=await act('setTiers',{t1,t2});if(!r)return;render();toast('บันทึก tier แล้ว');return}
});
addEventListener('hashchange',()=>{UI.pop=false;UI.nav=false;render()});

async function start(){
  try{const r=await fetch('/api/state',{credentials:'same-origin',cache:'no-store'});
    if(r.status===401||r.redirected){location.href='/auth/sign-in';return}
    const d=await r.json().catch(()=>null);
    if(!r.ok||!d){$('#app').innerHTML=`<div class="card" style="margin:24px"><h2>เปิดระบบไม่ได้</h2><p>${esc(d?.error||'server ไม่ตอบ')}</p><button data-a="logout">ออกจากระบบ</button></div>`;return}
    S=prep(d);
    if(!location.hash)history.replaceState(null,'','#'+HOME[S.me.role]);
    render();
  }catch(e){$('#app').innerHTML='<p style="padding:24px">เชื่อมต่อ server ไม่ได้ ลองรีเฟรชหน้า</p>'}
}
start();
