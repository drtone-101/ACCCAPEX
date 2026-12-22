/* Shared CAPEX domain logic: used by the browser (public/app.mjs) and the server (lib/*). Sample data only. */
/* ============ Reference data (sample values shaped like the BOQ categories) ============ */
const CATS=[
 {id:'floor',name:'งานพื้น',grp:'ผู้รับเหมา',own:'EN'},
 {id:'sstruct',name:'งานโครงสร้างป้าย',grp:'ผู้รับเหมา',own:'EN'},
 {id:'elec',name:'ระบบไฟ',grp:'ผู้รับเหมา',own:'EN'},
 {id:'air',name:'ระบบลม',grp:'งานระบบ',own:'EN'},
 {id:'cctv',name:'ระบบกล้อง',grp:'งานระบบ',own:'EN'},
 {id:'water',name:'ระบบน้ำ',grp:'งานระบบ',own:'EN'},
 {id:'sdeco',name:'ระบบป้ายตกแต่ง',grp:'ป้าย',own:'PUR'},
 {id:'machine',name:'ระบบเครื่อง',grp:'เครื่อง',own:'PUR'}];
const CAT=Object.fromEntries(CATS.map(c=>[c.id,c]));
const BRANDS={WAG:'Wash and Go',QW:'QW',JX:'JetX Moto'};
/* SAMPLE numbers only (rounded placeholders, not company BOQ figures). WAG/QW models 1-5 */
const WAGM={1:[65000,60000],2:[70000,50000],3:[75000,52000],4:[72000,52000],5:[80000,57000]};
/* JetX models 1-3: standard1, standard2, Renovate (sample numbers) */
const JXM={1:['standard1',75000],2:['standard2',75000],3:['Renovate',63000]};
const MACHINE={Normal:650000,Expensive:950000,'Normal Franchise':600000}; /* placeholder numbers */
const LAYOUTS=['Bay','Drive Thru'],GRADES=['A','B','C','D'],BIZ=['COCO','Franchise','JV','DOJV'];
const PROVS=['กรุงเทพฯ','นนทบุรี','ปทุมธานี','สมุทรปราการ','นครปฐม','ชลบุรี','ระยอง','เชียงใหม่','ขอนแก่น','นครราชสีมา','สงขลา','ภูเก็ต'];
function boq(brand,model,machine){
  const b={};
  if(brand==='JX'){const m=JXM[model]||JXM[1];Object.assign(b,{floor:45000,sstruct:0,elec:30000,air:0,cctv:5000,water:25000,sdeco:m[1]});}
  else{const m=WAGM[model]||WAGM[1];Object.assign(b,{floor:60000,sstruct:m[0],elec:10000,air:0,cctv:5000,water:55000,sdeco:m[1]});}
  b.machine=MACHINE[machine]||0;return b;}
function modelLabel(brand,m){return brand==='JX'?`Model ${m} (${(JXM[m]||['-'])[0]})`:`Model ${m}`}
function modelsFor(brand){return brand==='JX'?[1,2,3]:[1,2,3,4,5]}

const ROLES={BD:'BD',EN:'EN (วิศวกรรม)',PUR:'จัดซื้อ',AC:'AC (บัญชี)',MGT:'Management'};
const USERS=[
 {id:'u1',email:'bd@demo.local',name:'คุณบีดี',role:'BD',brands:['WAG','QW','JX']},
 {id:'u2',email:'en.wag@demo.local',name:'คุณวิศวะ (WAG/QW)',role:'EN',brands:['WAG','QW']},
 {id:'u3',email:'en.jx@demo.local',name:'คุณเจ็ท (JetX)',role:'EN',brands:['JX']},
 {id:'u4',email:'pur@demo.local',name:'คุณจัดซื้อ',role:'PUR',brands:['WAG','QW','JX']},
 {id:'u5',email:'ac@demo.local',name:'คุณบัญชี',role:'AC',brands:['WAG','QW','JX']},
 {id:'u6',email:'mgt@demo.local',name:'คุณผู้บริหาร',role:'MGT',brands:['WAG','QW','JX']}];
const VIEWS={
 dashboard:{t:'Dashboard',r:['AC','MGT']},
 branches:{t:'สาขา',r:['BD','EN','PUR','AC','MGT']},
 'new-branch':{t:'BD: สร้างสาขาใหม่',r:['BD']},
 quote:{t:'Quote Check',r:['EN','PUR']},
 approvals:{t:'อนุมัติ (Approval)',r:['AC','MGT']},
 requests:{t:'คำขออนุมัติของฉัน',r:['EN','PUR']},
 po:{t:'เปิด PO',r:['PUR']},
 pos:{t:'PO ที่เปิดแล้ว',r:['BD','EN','AC','MGT']},
 nav:{t:'Upload NAV',r:['AC']},
 budget:{t:'ขอแก้ Budget',r:['PUR']},
 budgethist:{t:'ประวัติ Budget',r:['PUR','AC','MGT']},
 tiers:{t:'ตั้งค่า Threshold',r:['AC']},
 audit:{t:'Audit log',r:['AC','MGT']}};
const HOME={BD:'branches',EN:'quote',PUR:'quote',AC:'dashboard',MGT:'dashboard'};

/* ============ helpers ============ */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=n=>Math.round(n||0).toLocaleString('th-TH');
const fb=n=>'฿'+fm(n);
const fp=v=>v===Infinity?'ไม่มี budget':(v>0?'+':'')+v.toFixed(1)+'%';
const pad=(n,l=2)=>String(n).padStart(l,'0');
/* Times are shown in Bangkok time on both browser and server */
function nowStr(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`}
function rnd(seed){let x=Math.sin(seed)*10000;return x-Math.floor(x)}

/* ============ seed ============ */
function seed(){
  const S={v:4,session:null,tiers:{t1:5,t2:10},branches:[],quotes:[],nav:[],uploads:[],audit:[],notes:[],budgetReqs:[],seq:{q:0,po:0,br:0}};
  const B=[
   ['WAG-001','ลาดพร้าว 71','WAG','กรุงเทพฯ','Drive Thru','A',5,'COCO','Expensive','done','2026-09-02'],
   ['WAG-002','รังสิต คลอง 3','WAG','ปทุมธานี','Bay','B',1,'Franchise','Normal Franchise','done','2026-09-15'],
   ['WAG-003','ติวานนท์','WAG','นนทบุรี','Drive Thru','A',3,'COCO','Normal','build','2026-10-06'],
   ['WAG-004','บ้านสวน','WAG','ชลบุรี','Bay','C',2,'JV','Normal','done','2026-10-20'],
   ['WAG-005','หางดง','WAG','เชียงใหม่','Drive Thru','B',4,'DOJV','Normal','build','2026-11-03'],
   ['WAG-006','มิตรภาพ','WAG','ขอนแก่น','Bay','D',1,'Franchise','Normal Franchise','new','2026-12-10'],
   ['QW-001','เทพารักษ์','QW','สมุทรปราการ','Bay','B',2,'COCO','Normal','done','2026-09-22'],
   ['QW-002','พุทธมณฑลสาย 4','QW','นครปฐม','Drive Thru','A',3,'COCO','Expensive','build','2026-11-12'],
   ['JX-001','บางกะปิ','JX','กรุงเทพฯ','Bay','B',1,'COCO','Normal','done','2026-09-08'],
   ['JX-002','หาดใหญ่','JX','สงขลา','Bay','C',2,'Franchise','Normal Franchise','done','2026-10-13'],
   ['JX-003','ระยอง เมือง','JX','ระยอง','Bay','B',3,'COCO','Normal','build','2026-11-24']];
  const V={floor:['หจก. พื้นแกร่ง','บจก. คอนกรีตเร็ว'],sstruct:['บจก. สตีลไซน์','หจก. โครงเหล็กไทย'],elec:['หจก. ไฟฟ้ารุ่งเรือง'],air:['บจก. แอร์โปร'],cctv:['บจก. ซีซีทีวีพลัส'],water:['บจก. วอเตอร์เทค','หจก. ประปาช่าง'],sdeco:['ร้านป้ายดีไซน์','บจก. ไซน์อาร์ต'],machine:['บจก. วอชแมชชีน (ราคากลาง)']};
  B.forEach((r,i)=>{
    const [code,name,brand,prov,layout,grade,model,biz,machine,stage,at]=r;
    const b={id:code,code,name,brand,prov,layout,grade,model,biz,machine,stage,createdAt:at+' 10:00',createdBy:'u1',budget:boq(brand,model,machine)};
    S.branches.push(b);
    S.audit.push({at:b.createdAt,by:'u1',act:'สร้างสาขา',ref:code,detail:`${modelLabel(brand,model)}, Machine ${machine}`});
  });
  /* special cases: [code,cat,factor,status,vendorIdx,reason] */
  const SP={
   'WAG-001|floor':[1.14,'approved',0,'พื้นที่ต้องถมดินเพิ่ม 30 ซม.'],
   'WAG-001|sdeco':[1.07,'approved',1,'เพิ่มป้าย Awareness 2 ข้าง'],
   'WAG-002|water':[1.03,'passed',1],
   'WAG-003|sstruct':[1.08,'pending',0,'ราคาเหล็กขึ้น ต่อรองแล้วลดได้ 4%'],
   'WAG-003|air':[18000,'pending',0,'ระบบลมยังไม่มี budget ใน BOQ'],
   'WAG-004|floor':[1.12,'rejected',0,'ขอเทพื้นหนาขึ้น'],
   'WAG-005|water':[1.18,'approved',0,'ต้องเจาะบ่อบาดาล ไม่มีน้ำประปา'],
   'QW-001|sstruct':[1.06,'approved',1,'ป้ายขวาเสาคู่ยาว 6 m'],
   'QW-002|floor':[1.11,'pending',1,'งานรื้อพื้นเดิม'],
   'JX-002|floor':[1.12,'rejected',0,'ค่าแรงต่างจังหวัด'],
   'JX-001|sdeco':[1.04,'passed',0]};
  let day=0;
  S.branches.forEach((b,bi)=>{
    if(b.stage==='new')return;
    CATS.forEach((c,ci)=>{
      const bud=b.budget[c.id];const key=b.code+'|'+c.id;const sp=SP[key];
      if(!bud&&!sp)return;
      if(b.stage==='build'&&ci>=5&&!sp&&c.id!=='machine')return; /* in-progress branches: later categories not quoted yet */
      const f=sp?sp[0]:(c.id==='machine'?1:0.95+rnd(bi*13+ci*7)*0.1);
      const amt=sp&&sp[0]>100?sp[0]:Math.round(bud*f/100)*100;
      const vendor=V[c.id][(sp?sp[2]:bi)%V[c.id].length];
      const status=sp?sp[1]:'passed';
      const by=c.own==='PUR'?'u4':(b.brand==='JX'?'u3':'u2');
      const d=new Date(b.createdAt.slice(0,10)+'T09:00:00');d.setDate(d.getDate()+7+ci*2);
      const at=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} 1${ci%10}:00`;
      const q=mkQuote(S,b,c.id,vendor,amt,by,at,status,sp?sp[3]||'':'');
      if(status==='rejected'){ /* renegotiated after reject */
        const a2=Math.round(bud*1.04/100)*100;
        const q2=mkQuote(S,b,c.id,vendor,a2,by,at.replace(/ ..:/,' 16:'),'passed','');
        q2.hist=[{amt:amt,at,note:'Rejected โดยผู้อนุมัติ'}];
      }
    });
  });
  /* POs for passed/approved quotes (except newest build branches partly) */
  S.quotes.forEach(q=>{
    const b=br(S,q.branch);
    if((q.status==='passed'||q.status==='approved')&&(b.stage==='done'||rnd(q.n)>0.45)){q.po='PO-'+pad(++S.seq.po,5);q.poAt=q.at;q.poFiles=[{name:`PO_${q.po}.pdf`,size:90000+q.n*500,type:'application/pdf'}];}
  });
  /* actuals already imported for done branches */
  S.quotes.forEach(q=>{
    const b=br(S,q.branch);
    if(q.po&&b.stage==='done'){
      let amt=q.amt;if(q.branch==='WAG-002'&&q.cat==='floor')amt=Math.round(q.amt*1.05);
      S.nav.push({po:q.po,quote:q.id,branch:q.branch,cat:q.cat,vendor:q.vendor,amt,date:'2026-12-14',flags:amt!==q.amt?['diff']:[]});
    }
  });
  S.nav.push({po:'PO-90011',quote:'',branch:'JX-001',cat:'elec',vendor:'หจก. ไฟฟ้ารุ่งเรือง',amt:6500,date:'2026-12-14',flags:['noquote']});
  S.uploads.push({at:'2026-12-14 17:30',by:'u5',file:'NAV_PO_2026-12-14.csv',rows:S.nav.length,flags:2});
  S.audit.push({at:'2026-12-14 17:30',by:'u5',act:'Upload NAV',ref:'NAV_PO_2026-12-14.csv',detail:`${S.nav.length} แถว, flag 2`});
  /* a budget edit history example */
  const mkBR=(code,cat,nv,reason,at,status,dat,note,ack)=>{const b=br(S,code);const id='BR-'+pad(++S.seq.br,4);const r={id,branch:code,cat,old:b.budget[cat],new:nv,reason,by:'u4',at,status,decision:null,ack:null};
    if(status!=='pending')r.decision={by:'u6',at:dat,note};
    if(status==='approved'){b.budget[cat]=nv;if(ack)r.ack={by:'u5',at:ack};else S.notes.push({to:'AC',at:dat,text:`Management อนุมัติแก้ Budget ${code} ${CAT[cat].name} รอ AC รับทราบ`})}
    S.budgetReqs.push(r);
    S.audit.push({at,by:'u4',act:'ขอแก้ Budget',ref:`${id} · ${code} · ${CAT[cat].name}`,detail:`${fb(r.old)} → ${fb(nv)} (${reason})`});
    if(r.decision)S.audit.push({at:dat,by:'u6',act:status==='approved'?'อนุมัติแก้ Budget':'Reject แก้ Budget',ref:id,detail:note});
    if(ack)S.audit.push({at:ack,by:'u5',act:'AC รับทราบ Budget',ref:id,detail:''});};
  mkBR('WAG-005','elec',12000,'ไฟฟ้าชั่วคราวภูมิภาค','2026-11-05 14:20','approved','2026-11-05 16:00','อนุมัติ','2026-11-06 09:30');
  mkBR('WAG-006','sdeco',64000,'ราคาป้าย LED ขึ้น','2026-12-17 10:15','approved','2026-12-18 09:00','อนุมัติ',null);
  mkBR('JX-003','water',30000,'ต้องต่อท่อประปาเพิ่ม 40 เมตร','2026-12-20 15:40','pending');
  S.notes.push({to:'MGT',at:'2026-12-18 09:10',text:'มี quote เกิน 10% และคำขอแก้ Budget รออนุมัติ ดูที่เมนูอนุมัติ'});S.notes.push({to:'AC',at:'2026-12-18 09:11',text:'มี quote เกิน 5% ถึง 10% รออนุมัติ ดูที่เมนูอนุมัติ'});
  S.audit.sort((a,b)=>a.at<b.at?1:-1);
  return S;
}
function mkQuote(S,b,cat,vendor,amt,by,at,status,reason){
  const n=++S.seq.q;const id='Q-'+pad(n,4);
  const cs=cellOf(S,b,cat);const v=varPct(b.budget[cat],cs.com+amt);
  const q={id,n,branch:b.code,cat,vendor,amt,by,at,status,reason,var:v,tier:tierOf(S,v),budgetAt:b.budget[cat],comAt:cs.com,hist:[],po:'',decision:null,files:[{name:`Quotation_${id}_${b.code}.pdf`,size:120000+n*1000,type:'application/pdf'}]};
  if(status==='approved'||status==='rejected')q.decision={by:q.tier===1?'u5':'u6',at:at.replace(/ ..:/,' 15:'),note:status==='rejected'?'ให้ต่อรองใหม่ ไม่เกิน 5%':'อนุมัติ'};
  S.quotes.push(q);
  S.audit.push({at,by,act:'Quote check',ref:`${id} · ${b.code} · ${CAT[cat].name}`,detail:`${fb(amt)} (${fp(v)})`});
  if(q.decision)S.audit.push({at:q.decision.at,by:q.decision.by,act:status==='approved'?'Approve':'Reject',ref:id,detail:q.decision.note});
  return q;
}
function br(S,code){return S.branches.find(b=>b.code===code)}
function varPct(budget,amt){return budget>0?(amt-budget)/budget*100:(amt>0?Infinity:0)}
function tierOf(S,v){return v<=S.tiers.t1?0:(v<=S.tiers.t2?1:2)}
const TIERTXT=['ไม่ต้องอนุมัติ','ต้องอนุมัติ → AC','ต้องอนุมัติ → Management'];
const APR=['','AC','MGT'],APN=['','AC (บัญชี)','Management'];
function cellOf(S,b,cat){
  const qs=S.quotes.filter(q=>q.branch===b.code&&q.cat===cat);
  const com=qs.filter(q=>q.status==='passed'||q.status==='approved').reduce((a,q)=>a+q.amt,0);
  const pend=qs.filter(q=>q.status==='pending').reduce((a,q)=>a+q.amt,0);
  const act=S.nav.filter(r=>r.branch===b.code&&r.cat===cat).reduce((a,r)=>a+r.amt,0);
  const bud=b.budget[cat]||0;const exp=Math.max(com,act);
  return {bud,com,pend,act,exp,eac:exp>0?exp:bud,v:varPct(bud,exp),qs};
}
function cellsOf(S,b){const o={};CATS.forEach(c=>o[c.id]=cellOf(S,b,c.id));return o}
function branchSum(S,b){const cs=cellsOf(S,b);let bud=0,eac=0,act=0,com=0;CATS.forEach(c=>{bud+=cs[c.id].bud;eac+=cs[c.id].eac;act+=cs[c.id].act;com+=cs[c.id].com});
  const flags=CATS.filter(c=>cs[c.id].exp>0&&cs[c.id].v>S.tiers.t1).map(c=>{const top=topVendor(cs[c.id].qs);return {cat:c.id,v:cs[c.id].v,vendor:top}});
  return {cs,bud,eac,act,com,v:varPct(bud,eac),flags}}
function topVendor(qs){const m={};qs.filter(q=>q.status!=='rejected').forEach(q=>m[q.vendor]=(m[q.vendor]||0)+q.amt);return Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'-'}

export {CATS,CAT,BRANDS,WAGM,JXM,MACHINE,LAYOUTS,GRADES,BIZ,PROVS,boq,modelLabel,modelsFor,ROLES,USERS,VIEWS,HOME,esc,fm,fb,fp,pad,nowStr,rnd,seed,mkQuote,br,varPct,tierOf,TIERTXT,APR,APN,cellOf,cellsOf,branchSum,topVendor};
