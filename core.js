/* Match Analysis Studio Pro — core: state, storage, router, pitch, charts */
'use strict';
const KEY='masp_state_v1';
const DEF={meta:{created:Date.now()},theme:'dark',pin:null,
 squad:[],matches:[],diagrams:[],evals:[],customEvents:[],
 edu:{done:{},score:{}},ui:{currentMatch:null}};
let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.meta)return Object.assign(JSON.parse(JSON.stringify(DEF)),s);}catch(e){}return JSON.parse(JSON.stringify(DEF));}
function save(){localStorage.setItem(KEY,JSON.stringify(S));}
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',2600);}
const num=n=>Number(n||0).toLocaleString('en');
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
/* ---------- data access ---------- */
const getMatch=id=>S.matches.find(m=>m.id===id);
const curMatch=()=>getMatch(S.ui.currentMatch)||S.matches[0]||null;
const getPlayer=id=>S.squad.find(p=>p.id===id);
function playerName(id){const p=getPlayer(id);return p?p.name+' ('+p.number+')':'—';}
function matchEvents(m){return (m.events||[]).slice().sort((a,b)=>(a.half-b.half)||(a.minute-b.minute));}
/* ---------- event catalog ---------- */
const EV={
 attack:{t:'أحداث هجومية',en:'Attacking',list:[
  ['goal','هدف','Goal'],['shot','تسديدة','Shot'],['shot_on','تسديدة على المرمى','Shot on target'],
  ['keypass','تمريرة مفتاحية','Key pass'],['through','تمريرة بينية','Through ball'],['cross','عرضية','Cross'],
  ['dribble','مراوغة ناجحة','Dribble'],['third_entry','دخول الثلث الأخير','Final-third entry'],
  ['box_entry','دخول منطقة الجزاء','Box entry'],['counter','هجمة مرتدة','Counterattack']]},
 defense:{t:'أحداث دفاعية',en:'Defensive',list:[
  ['tackle','التحام','Tackle'],['intercept','اعتراض','Interception'],['clearance','تشتيت','Clearance'],
  ['block','صد / بلوك','Block'],['recovery','استرجاع الكرة','Ball recovery'],['press','ضغط','Pressing'],
  ['def_error','خطأ دفاعي','Defensive error'],['foul','مخالفة (فاول)','Foul']]},
 possession:{t:'أحداث الاستحواذ',en:'Possession',list:[
  ['pass_ok','تمريرة ناجحة','Pass completed'],['pass_bad','تمريرة خاطئة','Pass failed'],
  ['pass_long','تمريرة طويلة','Long pass'],['pass_short','تمريرة قصيرة','Short pass'],
  ['ball_loss','فقدان الكرة','Ball loss'],['retention','احتفاظ بالكرة','Retention'],['switch','تبديل جهة اللعب','Switch']]},
 setpiece:{t:'كرات ثابتة',en:'Set pieces',list:[
  ['corner','ركلة ركنية','Corner'],['freekick','ركلة حرة','Free kick'],['throwin','رمية تماس','Throw-in'],['penalty','ركلة جزاء','Penalty']]}
};
function evLabel(code){
 for(const k in EV){const f=EV[k].list.find(e=>e[0]===code);if(f)return f[1];}
 const c=S.customEvents.find(e=>e.code===code);return c?c.name:code;
}
function evCat(code){for(const k in EV){if(EV[k].list.find(e=>e[0]===code))return k;}return 'custom';}
/* ---------- stats engine (only from recorded data) ---------- */
function calcStats(m){
 const ev=m.events||[];const us=ev.filter(e=>e.team==='us'),th=ev.filter(e=>e.team==='them');
 const c=(arr,code)=>arr.filter(e=>e.type===code).length;
 const st={
  goals:[c(us,'goal'),c(th,'goal')],shots:[c(us,'shot')+c(us,'shot_on'),c(th,'shot')+c(th,'shot_on')],
  shotsOn:[c(us,'shot_on'),c(th,'shot_on')],keypass:[c(us,'keypass'),c(th,'keypass')],
  dribbles:[c(us,'dribble'),c(th,'dribble')],crosses:[c(us,'cross'),c(th,'cross')],
  tackles:[c(us,'tackle'),c(th,'tackle')],intercepts:[c(us,'intercept'),c(th,'intercept')],
  recoveries:[c(us,'recovery'),c(th,'recovery')],fouls:[c(us,'foul'),c(th,'foul')],
  corners:[c(us,'corner'),c(th,'corner')],defErrors:[c(us,'def_error'),c(th,'def_error')],
  passOk:[c(us,'pass_ok')+c(us,'pass_short')+c(us,'pass_long'),c(th,'pass_ok')+c(th,'pass_short')+c(th,'pass_long')],
  passBad:[c(us,'pass_bad'),c(th,'pass_bad')],ballLoss:[c(us,'ball_loss'),c(th,'ball_loss')],
  counters:[c(us,'counter'),c(th,'counter')],freekicks:[c(us,'freekick'),c(th,'freekick')],
  throwins:[c(us,'throwin'),c(th,'throwin')],penalties:[c(us,'penalty'),c(th,'penalty')]
 };
 st.passTotal=[st.passOk[0]+st.passBad[0],st.passOk[1]+st.passBad[1]];
 st.passPct=[pct(st.passOk[0],st.passTotal[0]),pct(st.passOk[1],st.passTotal[1])];
 const possEv=us.filter(e=>evCat(e.type)==='possession'&&!['ball_loss'].includes(e.type)).length;
 const possEvTh=th.filter(e=>evCat(e.type)==='possession').length;
 st.possession=(possEv+possEvTh)>0?[Math.round(possEv/(possEv+possEvTh)*100),100-Math.round(possEv/(possEv+possEvTh)*100)]:null;
 st.eventCount=[us.length,th.length];
 return st;
}
/* ---------- pitch canvas ---------- */
/* coords: x 0..100 own goal -> opponent goal, y 0..100 */
function drawPitch(ctx,W,H,opts){
 opts=opts||{};
 const cs=getComputedStyle(document.body);
 const pitch=cs.getPropertyValue('--pitch').trim(),line=cs.getPropertyValue('--pitchline').trim();
 ctx.fillStyle=pitch;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle=line;ctx.lineWidth=Math.max(2,W*0.004);ctx.globalAlpha=.9;
 const m=W*0.04,iw=W-2*m,ih=H-2*m;
 const X=x=>m+iw*x/100,Y=y=>m+ih*y/100;
 ctx.strokeRect(m,m,iw,ih);
 ctx.beginPath();ctx.moveTo(X(50),m);ctx.lineTo(X(50),H-m);ctx.stroke();
 ctx.beginPath();ctx.arc(X(50),Y(50),iw*0.0915,0,7);ctx.stroke();
 ctx.fillStyle=line;ctx.beginPath();ctx.arc(X(50),Y(50),3,0,7);ctx.fill();
 const bw=iw*0.165,bh=ih*0.402,bh2=ih*0.183,bw2=iw*0.055;
 ctx.strokeRect(m,Y(50)-bh/2,bw,bh);ctx.strokeRect(W-m-bw,Y(50)-bh/2,bw,bh);
 ctx.strokeRect(m,Y(50)-bh2/2,bw2,bh2);ctx.strokeRect(W-m-bw2,Y(50)-bh2/2,bw2,bh2);
 if(opts.zones){
  ctx.globalAlpha=.14;ctx.fillStyle=line;
  for(let i=1;i<3;i++)ctx.fillRect(m+iw*i/3,m,1,ih);
  ctx.globalAlpha=.9;
 }
 return {X:X,Y:Y,m:m,iw:iw,ih:ih,W:W,H:H};
}
function drawPlayerDot(ctx,g,x,y,color,numStr,label){
 const r=Math.max(13,g.W*0.030);
 ctx.beginPath();ctx.arc(g.X(x),g.Y(y),r,0,7);ctx.fillStyle=color;ctx.fill();
 ctx.lineWidth=2;ctx.strokeStyle='rgba(0,0,0,.45)';ctx.stroke();
 ctx.fillStyle='#fff';ctx.font='bold '+Math.round(r*1.05)+'px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(numStr||'',g.X(x),g.Y(y)+1);
 if(label){ctx.font=Math.round(r*0.75)+'px Tahoma';ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--text').trim();
  ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.strokeText(label,g.X(x),g.Y(y)+r+10);ctx.fillText(label,g.X(x),g.Y(y)+r+10);}
}
function mkPitch(canvas,drawFn,onPoint){
 const ctx=canvas.getContext('2d');
 function size(){const w=canvas.clientWidth||canvas.parentElement.clientWidth;const h=Math.round(w*0.62);
  canvas.width=w*2;canvas.height=h*2;canvas.style.height=h+'px';ctx.setTransform(2,0,0,2,0,0);drawFn(ctx,w,h);}
 size();
 if(onPoint){
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);onPoint(pos(e),'down',e);});
  canvas.addEventListener('pointermove',e=>{if(e.buttons)onPoint(pos(e),'move',e);});
  canvas.addEventListener('pointerup',e=>{onPoint(pos(e),'up',e);});
 }
 function pos(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100};}
 return {redraw:size,canvas:canvas};
}
/* ---------- simple charts (canvas) ---------- */
function barChart(canvas,items,colors){
 const ctx=canvas.getContext('2d');const w=canvas.clientWidth||600,h=canvas.clientHeight||180;
 canvas.width=w*2;canvas.height=h*2;ctx.setTransform(2,0,0,2,0,0);
 ctx.clearRect(0,0,w,h);
 const cs=getComputedStyle(document.body);
 const max=Math.max(1,...items.map(i=>Math.max(i.v1,i.v2)));
 const bw=Math.min(34,(w/items.length)*0.22),gap=w/items.length;
 items.forEach((it,i)=>{
  const cx=gap*i+gap/2;
  const h1=(h-40)*it.v1/max,h2=(h-40)*it.v2/max;
  ctx.fillStyle=colors[0];ctx.fillRect(cx-bw-3,h-24-h1,bw,h1);
  ctx.fillStyle=colors[1];ctx.fillRect(cx+3,h-24-h2,bw,h2);
  ctx.fillStyle=cs.getPropertyValue('--muted').trim();ctx.font='11px Tahoma';ctx.textAlign='center';
  ctx.fillText(it.k,cx,h-8);
  ctx.fillStyle=colors[0];ctx.fillText(it.v1,cx-bw/2-3,h-28-h1);
  ctx.fillStyle=colors[1];ctx.fillText(it.v2,cx+bw/2+3,h-28-h2);
 });
}
function donut(canvas,val,color){
 const ctx=canvas.getContext('2d');const w=canvas.clientWidth||140,h=canvas.clientHeight||140;
 canvas.width=w*2;canvas.height=h*2;ctx.setTransform(2,0,0,2,0,0);
 const r=Math.min(w,h)/2-8,cx=w/2,cy=h/2;
 const cs=getComputedStyle(document.body);
 ctx.lineWidth=13;ctx.strokeStyle=cs.getPropertyValue('--card2').trim();
 ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.stroke();
 ctx.strokeStyle=color;ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*val/100);ctx.stroke();
 ctx.fillStyle=cs.getPropertyValue('--text').trim();ctx.font='bold 22px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(val+'%',cx,cy);
}
function heatmap(canvas,points){
 const ctx=canvas.getContext('2d');const w=canvas.clientWidth||600;const h=Math.round(w*0.62);
 canvas.width=w*2;canvas.height=h*2;canvas.style.height=h+'px';ctx.setTransform(2,0,0,2,0,0);
 const g=drawPitch(ctx,w,h,{});
 const cell=8,grid={};
 points.forEach(p=>{const k=Math.round(p.x/cell)+'_'+Math.round(p.y/cell);grid[k]=(grid[k]||0)+1;});
 const max=Math.max(1,...Object.values(grid));
 for(const k in grid){const [gx,gy]=k.split('_').map(Number);const v=grid[k]/max;
  ctx.globalAlpha=0.25+v*0.55;ctx.fillStyle=v>0.66?'#e5484d':(v>0.33?'#f0a500':'#8a5a00');
  ctx.beginPath();ctx.arc(g.X(gx*cell),g.Y(gy*cell),w*0.035,0,7);ctx.fill();}
 ctx.globalAlpha=1;
}
/* ---------- router & chrome ---------- */
const ROUTES={};
function route(p,fn){ROUTES[p]=fn;}
function nav(h){location.hash=h;}
function render(){
 const h=(location.hash||'#/home').slice(2);const [page,arg]=h.split('/');
 const fn=ROUTES[page]||ROUTES.home;
 $('#app').innerHTML='';window.scrollTo(0,0);
 fn(arg);
 markNav(h);
 $('#drawer').classList.remove('open');$('#scrim').classList.remove('open');
}
const NAV=[
 ['home','الرئيسية','Home','⌂'],
 ['matches','المباريات','Matches','⚽'],
 ['squad','الفريق','Squad','👥'],
 ['formation','التشكيل','Formation','▦'],
 ['events','رصد الأحداث','Tagging','◉'],
 ['video','مركز الفيديو','Video','▶'],
 ['possession','الاستحواذ','Possession','%'],
 ['passnet','شبكة التمرير','Passing network','✣'],
 ['phases','التحليل التكتيكي','Phases','✎'],
 ['players','تحليل اللاعبين','Players','★'],
 ['opponent','تحليل الخصم','Opponent','⚑'],
 ['stats','الإحصائيات','Stats','▤'],
 ['board','السبورة التكتيكية','Board','✏'],
 ['analyst','المحلل المحلي','Local analyst','✦'],
 ['report','تقرير المباراة','Report','🖨'],
 ['edu','مركز التعليم','Education','؟'],
 ['settings','الإعدادات','Settings','⚙']
];
function buildChrome(){
 $('#drawerList').innerHTML=NAV.map(n=>'<a href="#/'+n[0]+'" data-k="'+n[0]+'">'+n[1]+'<span class="en">'+n[2]+'</span></a>').join('');
 const bot=['home','matches','events','stats','edu'];
 $('#bottombar').innerHTML=NAV.filter(n=>bot.includes(n[0])).map(n=>'<a href="#/'+n[0]+'" data-k="'+n[0]+'"><span class="ic">'+n[3]+'</span>'+n[1]+'</a>').join('');
}
function markNav(h){
 document.querySelectorAll('#drawerList a,#bottombar a').forEach(a=>a.classList.toggle('active',h.startsWith(a.dataset.k)));
}
function matchPicker(idAttr){
 const ms=S.matches;
 if(!ms.length)return '<div class="honesty">لا توجد مباريات بعد. أنشئ مباراة من قسم «المباريات» أولًا.</div>';
 let h='<label>المباراة الحالية <span class="en">Match</span></label><select id="'+idAttr+'">';
 ms.forEach(m=>{h+='<option value="'+m.id+'"'+(curMatch()&&curMatch().id===m.id?' selected':'')+'>'+esc(m.title)+' — '+esc(m.opponent)+' ('+esc(m.date)+')'+(m.demo?' [تجريبية]':'')+'</option>';});
 return h+'</select>';
}
function bindMatchPicker(idAttr,cb){
 const el=$('#'+idAttr);if(!el)return;
 el.onchange=()=>{S.ui.currentMatch=el.value;save();if(cb)cb(el.value);};
}
