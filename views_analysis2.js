/* views: video center, possession, passing network, tactical phases, player analysis, opponent */
'use strict';
/* ---------- video center ---------- */
route('video',()=>{
 const m=curMatch();
 let h='<h1>مركز الفيديو <span class="en">Video analysis</span></h1>';
 h+='<div class="honesty">التطبيق لا يحلل الفيديو آليًا. أضف روابط الفيديو (يوتيوب أو غيره) واربط الأحداث بتوقيتاتها لبناء خيط زمني قابل للمراجعة. تشغيل الروابط يحتاج إنترنت.</div>';
 h+=matchPicker('vMatch');
 if(!m){$('#app').innerHTML=h;return;}
 m.video=m.video||{links:[]};
 h+='<div class="card"><h3 style="margin-top:0">إضافة رابط فيديو</h3><div class="row"><div><label>الرابط</label><input id="vUrl" placeholder="https://youtube.com/watch?v=..."></div><div style="max-width:140px"><label>الوصف</label><input id="vDesc" placeholder="الشوط الأول"></div></div>';
 h+='<button style="margin-top:8px" onclick="vAdd()">إضافة الرابط</button></div>';
 m.video.links.forEach((l,i)=>{
  h+='<div class="card"><div class="row"><div><b>'+esc(l.desc||('فيديو '+(i+1)))+'</b><div class="small muted" style="direction:ltr;text-align:right">'+esc(l.url)+'</div></div>';
  h+='<button class="sm danger" style="flex:0" onclick="vDel('+i+')">حذف</button></div>';
  const yt=ytId(l.url);
  if(yt)h+='<div style="margin-top:8px"><iframe style="width:100%;aspect-ratio:16/9;border-radius:10px;border:1px solid var(--line)" src="https://www.youtube.com/embed/'+yt+'" allowfullscreen></iframe></div>';
  else h+='<a class="btn sm ghost" style="margin-top:8px" href="'+esc(l.url)+'" target="_blank" rel="noopener">فتح الرابط ↗</a>';
  h+='</div>';
 });
 const evs=matchEvents(m).filter(e=>e.ts);
 h+='<div class="card"><h3 style="margin-top:0">الخيط الزمني بالتوقيتات ('+evs.length+')</h3>';
 h+='<div class="muted small">الأحداث التي لها توقيت فيديو. أضف التوقيت أثناء رصد الحدث (حقل «توقيت الفيديو»).</div>';
 const yt=(m.video.links||[]).map(l=>ytId(l.url)).find(x=>x);
 evs.forEach(e=>{
  h+='<div class="evItem"><b>▶ '+esc(e.ts)+'</b> — '+esc(evLabel(e.type))+' (د'+e.minute+')'+(e.player?' · '+esc(playerName(e.player)):'');
  if(yt){const sec=tsToSec(e.ts);if(sec!=null)h+=' <a class="btn sm ghost" style="padding:2px 8px;font-size:12px" href="https://www.youtube.com/watch?v='+yt+'&t='+sec+'s" target="_blank" rel="noopener">تشغيل من هنا ↗</a>';}
  h+=(e.note?'<div class="muted small">'+esc(e.note)+'</div>':'')+'</div>';});
 if(!evs.length)h+='<div class="muted small">لا توقيتات بعد.</div>';
 else if(!yt)h+='<div class="muted small" style="margin-top:6px">أضف رابط يوتيوب أعلاه ليظهر زر «تشغيل من هنا» بجانب كل حدث موقّت — يفتح الفيديو عند توقيت الحدث مباشرة.</div>';
 h+='<h3>تصنيف اللقطات</h3><div class="muted small">الأحداث مصنفة تلقائيًا حسب نوعها: هجوم ('+m.events.filter(e=>evCat(e.type)==='attack').length+') · دفاع ('+m.events.filter(e=>evCat(e.type)==='defense').length+') · استحواذ ('+m.events.filter(e=>evCat(e.type)==='possession').length+') · كرات ثابتة ('+m.events.filter(e=>evCat(e.type)==='setpiece').length+'). لتنظيم اللقطات حسب لاعب افتح «تحليل اللاعبين».</div></div>';
 $('#app').innerHTML=h;
 bindMatchPicker('vMatch',()=>render());
});
function tsToSec(ts){const m=String(ts).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);if(!m)return null;return (+(m[1]||0))*3600+(+m[2])*60+(+m[3]);}
function ytId(u){const m=String(u).match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/);return m?m[1]:null;}
window.vAdd=()=>{const m=curMatch();const u=$('#vUrl').value.trim();if(!u)return toast('أدخل الرابط');
 m.video.links.push({url:u,desc:$('#vDesc').value.trim()});save();render();};
window.vDel=i=>{const m=curMatch();m.video.links.splice(i,1);save();render();};
/* ---------- possession ---------- */
route('possession',()=>{
 const m=curMatch();
 let h='<h1>تحليل الاستحواذ <span class="en">Possession</span></h1>';
 h+=matchPicker('poMatch');
 if(!m){$('#app').innerHTML=h;return;}
 const st=calcStats(m);m.manualStats=m.manualStats||{};
 const ms=m.manualStats;
 h+='<div class="card"><h3 style="margin-top:0">إدخال يدوي <span class="badge">يدوي</span></h3>';
 h+='<div class="muted small">إذا رصدت أرقام الاستحواذ من مصدر خارجي أدخلها هنا — ستظل موسومة كبيانات يدوية.</div>';
 h+='<div class="grid c3">';
 h+='<div><label>استحواذنا %</label><input id="msP" type="number" min="0" max="100" value="'+(ms.poss!=null?ms.poss:'')+'"></div>';
 h+='<div><label>تمريراتنا</label><input id="msPa" type="number" min="0" value="'+(ms.passes!=null?ms.passes:'')+'"></div>';
 h+='<div><label>دقة التمرير %</label><input id="msPc" type="number" min="0" max="100" value="'+(ms.passPct!=null?ms.passPct:'')+'"></div>';
 h+='</div><button style="margin-top:8px" onclick="msSave()">حفظ اليدوي</button></div>';
 h+='<div class="card"><h3 style="margin-top:0">المحسوب من الأحداث المرصودة <span class="badge amber">تلقائي من رصدك</span></h3>';
 if(!m.events.length)h+='<div class="muted">لا أحداث مرصودة بعد — لا توجد أرقام محسوبة. التطبيق لا يخترع أرقامًا.</div>';
 else{
  h+='<div class="grid c3">';
  h+='<div class="kpi"><div class="v">'+(st.possession?st.possession[0]+'%':'—')+'</div><div class="k">استحواذنا (من أحداث الاستحواذ)</div></div>';
  h+='<div class="kpi"><div class="v">'+num(st.passTotal[0])+'</div><div class="k">تمريراتنا المرصودة</div></div>';
  h+='<div class="kpi"><div class="v">'+st.passPct[0]+'</div><div class="k">دقة التمرير</div></div>';
  h+='<div class="kpi"><div class="v">'+num(st.ballLoss[0])+'</div><div class="k">فقدان الكرة</div></div>';
  h+='<div class="kpi"><div class="v">'+num(st.recoveries[0])+'</div><div class="k">استرجاع</div></div>';
  h+='<div class="kpi"><div class="v">'+num(st.passBad[0])+'</div><div class="k">تمريرات خاطئة</div></div></div>';
  const stH1=calcStats({events:m.events.filter(e=>e.half===1)}),stH2=calcStats({events:m.events.filter(e=>e.half===2)});
  if(stH1.possession||stH2.possession){
   h+='<h3>الاستحواذ حسب الشوط</h3>';
   h+='<div class="small">الشوط الأول: '+(stH1.possession?stH1.possession[0]+'% لنا':'—')+'</div><div class="bar"><i style="width:'+(stH1.possession?stH1.possession[0]:0)+'%"></i></div>';
   h+='<div class="small">الشوط الثاني: '+(stH2.possession?stH2.possession[0]+'% لنا':'—')+'</div><div class="bar"><i style="width:'+(stH2.possession?stH2.possession[0]:0)+'%"></i></div>';
  }
  const zones=[0,0,0];m.events.filter(e=>e.team==='us'&&e.x!=null&&evCat(e.type)==='possession').forEach(e=>{zones[Math.min(2,Math.floor(e.x/34))]++;});
  const zt=zones[0]+zones[1]+zones[2];
  h+='<h3>توزيع أحداث الاستحواذ على الثلثيات</h3>';
  if(zt){h+='<div class="small">ثلثنا الدفاعي: '+pct(zones[0],zt)+'</div><div class="bar"><i style="width:'+(zt?zones[0]/zt*100:0)+'%"></i></div>';
  h+='<div class="small">الثلث الأوسط: '+pct(zones[1],zt)+'</div><div class="bar"><i style="width:'+(zt?zones[1]/zt*100:0)+'%"></i></div>';
  h+='<div class="small">ثلث الخصم: '+pct(zones[2],zt)+'</div><div class="bar"><i style="width:'+(zt?zones[2]/zt*100:0)+'%"></i></div>';}
  else h+='<div class="muted small">رصد مواقع أحداث الاستحواذ على الملعب لتظهر الخريطة هنا.</div>';
  const rec=[0,0,0];m.events.filter(e=>e.team==='us'&&e.x!=null&&['recovery','intercept','tackle'].includes(e.type)).forEach(e=>{rec[Math.min(2,Math.floor(e.x/34))]++;});
  const rt=rec[0]+rec[1]+rec[2];
  if(rt){
   h+='<h3>أين نسترجع الكرة؟ (استرجاع + اعتراض + التحام)</h3>';
   h+='<div class="small">ثلثنا الدفاعي: '+num(rec[0])+' ('+pct(rec[0],rt)+')</div><div class="bar"><i style="width:'+(rt?rec[0]/rt*100:0)+'%"></i></div>';
   h+='<div class="small">الثلث الأوسط: '+num(rec[1])+' ('+pct(rec[1],rt)+')</div><div class="bar"><i style="width:'+(rt?rec[1]/rt*100:0)+'%"></i></div>';
   h+='<div class="small">ثلث الخصم: '+num(rec[2])+' ('+pct(rec[2],rt)+')</div><div class="bar"><i style="width:'+(rt?rec[2]/rt*100:0)+'%"></i></div>';
   h+='<div class="muted small">استرجاع أعلى في ثلث الخصم = ضغط عالٍ ينجح؛ استرجاع أعلى في ثلثنا = دفاع منخفض. القراءة من رصدك أنت فقط.</div>';
  }
 }
 h+='</div>';
 $('#app').innerHTML=h;
 bindMatchPicker('poMatch',()=>render());
});
window.msSave=()=>{const m=curMatch();m.manualStats={poss:$('#msP').value===''?null:Number($('#msP').value),passes:$('#msPa').value===''?null:Number($('#msPa').value),passPct:$('#msPc').value===''?null:Number($('#msPc').value)};save();render();toast('حُفظت البيانات اليدوية');};
/* ---------- passing network ---------- */
route('passnet',()=>{
 const m=curMatch();
 let h='<h1>شبكة التمرير <span class="en">Passing network</span></h1>';
 h+=matchPicker('pnMatch');
 if(!m){$('#app').innerHTML=h;return;}
 const passes=(m.events||[]).filter(e=>e.team==='us'&&e.player&&e.passTo&&e.type==='pass_ok');
 h+='<div class="card">';
 if(passes.length<3){h+='<div class="honesty">الشبكة تحتاج ٣ تمريرات ناجحة مرصودة على الأقل مع تحديد المُمرّر والمستلم. المرصود الآن: '+passes.length+'. لن تُرسم شبكة من بيانات ناقصة.</div>';}
 else{
  h+='<div class="muted small">مبنية على '+passes.length+' تمريرة ناجحة مرصودة. سماكة الخط = عدد التمريرات، والسهم يوضّح اتجاه التمريرة.</div>';
  h+='<canvas id="pnPitch" class="pitch" style="margin-top:8px"></canvas><div id="pnInfo" class="small" style="margin-top:6px"></div>';
 }
 h+='</div>';
 $('#app').innerHTML=h;
 bindMatchPicker('pnMatch',()=>render());
 if(passes.length<3)return;
 const links={},nodes={};
 passes.forEach(e=>{
  const k=e.player+'>'+e.passTo;links[k]=(links[k]||0)+1;
  nodes[e.player]=nodes[e.player]||{x:[],y:[],n:0};
  nodes[e.passTo]=nodes[e.passTo]||{x:[],y:[],n:0};
  nodes[e.player].n++;nodes[e.passTo].n++;
  if(e.x!=null){nodes[e.player].x.push(e.x);nodes[e.player].y.push(e.y);}
 });
 const pos={};
 for(const p in nodes){
  if(nodes[p].x.length)pos[p]={x:nodes[p].x.reduce((a,b)=>a+b)/nodes[p].x.length,y:nodes[p].y.reduce((a,b)=>a+b)/nodes[p].y.length};
 }
 const FORM=FORMATIONS[(m.formation||'').trim()]||FORMATIONS['4-3-3'];
 const lineup=(m.lineup&&m.lineup.length?m.lineup:Object.keys(nodes));
 lineup.forEach((pid,i)=>{if(!pos[pid]&&FORM[i])pos[pid]={x:FORM[i][0],y:FORM[i][1]};});
 Object.keys(nodes).forEach(pid=>{if(!pos[pid])pos[pid]={x:50,y:50};});
 const maxL=Math.max(...Object.values(links));
 const cv=$('#pnPitch');
 mkPitch(cv,(ctx,w,h2)=>{
  const g=drawPitch(ctx,w,h2,{});
  for(const k in links){const[a,b]=k.split('>');if(!pos[a]||!pos[b])continue;
   const x1=g.X(pos[a].x),y1=g.Y(pos[a].y),x2=g.X(pos[b].x),y2=g.Y(pos[b].y);
   const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
   const r=12,sx=x1+ux*r,sy=y1+uy*r,tx=x2-ux*r,ty=y2-uy*r;
   ctx.strokeStyle='#f0a500';ctx.globalAlpha=0.25+0.75*links[k]/maxL;ctx.lineWidth=1+5*links[k]/maxL;
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tx,ty);ctx.stroke();
   const as=5+ctx.lineWidth;
   ctx.beginPath();ctx.moveTo(tx,ty);
   ctx.lineTo(tx-as*(ux*0.87-uy*0.5),ty-as*(uy*0.87+ux*0.5));
   ctx.moveTo(tx,ty);
   ctx.lineTo(tx-as*(ux*0.87+uy*0.5),ty-as*(uy*0.87-ux*0.5));
   ctx.stroke();}
  ctx.globalAlpha=1;
  for(const pid in pos){const p=getPlayer(pid);drawPlayerDot(ctx,g,pos[pid].x,pos[pid].y,'#e5484d',p?String(p.number):'?',null);}
 },null);
 const top=Object.entries(nodes).sort((a,b)=>b[1].n-a[1].n)[0];
 let info='الأكثر اتصالًا: <b>'+esc(top?playerName(top[0]):'—')+'</b> ('+num(top?top[1].n:0)+' تمريرة مشارك فيها). ';
 const pairs=Object.entries(links).sort((a,b)=>b[1]-a[1]).slice(0,3);
 info+='أقوى الارتباطات: '+pairs.map(p=>{const[a,b]=p[0].split('>');return 'من '+esc(playerName(a))+' إلى '+esc(playerName(b))+' ('+p[1]+')';}).join(' · ');
 $('#pnInfo').innerHTML=info;
});
/* ---------- tactical phases ---------- */
const PHASES=[
 ['attack','التحليل الهجومي','Attacking',['البناء من الخلف Build-up','التقدم عبر الثلثيات','العرض والعمق','الجري المكشوف Overlaps','اللعب الثلاثي Third-man','تبديل اللعب','الاختراق','أفعال الثلث الأخير','صناعة الفرص','جودة الإنهاء','المرتدات']],
 ['defense','التحليل الدفاعي','Defensive',['التنظيم الدفاعي','ارتفاع الخط','التراص Compactness','بنية الضغط','الضغط العالي','كتلة الوسط','الكتلة المنخفضة','التغطية والتوازن','رقابة المتحركات','حماية المساحات']],
 ['transOff','التحول الهجومي','Offensive transition',['سرعة رد الفعل بعد الاسترجاع','التمرير للأمام','فرص المرتدات','الجري الداعم','استغلال المساحات']],
 ['transDef','التحول الدفاعي','Defensive transition',['رد الفعل بعد الفقدان','الضغط المضاد','الجري الارتدادي','التراص الدفاعي','حماية العمق','منع المرتدات']],
 ['setpiece','الكرات الثابتة','Set pieces',['ركنيات هجومية','ركنيات دفاعية','ركلات حرة هجومية','ركلات حرة دفاعية','رميات التماس','ركلات الجزاء']]
];
route('phases',()=>{
 const m=curMatch();
 let h='<h1>التحليل التكتيكي <span class="en">Phase analysis</span></h1>';
 h+=matchPicker('phMatch');
 if(!m){$('#app').innerHTML=h;return;}
 m.phases=m.phases||{};
 h+='<div class="pillbar">'+PHASES.map(p=>'<button class="ghost" onclick="phShow(\''+p[0]+'\')">'+p[1]+'</button>').join('')+'</div>';
 h+='<div id="phBody"></div>';
 $('#app').innerHTML=h;
 bindMatchPicker('phMatch',()=>render());
 window._phM=m;
 phShow('attack');
});
window.phShow=key=>{
 const m=window._phM||curMatch();if(!m)return;
 const ph=PHASES.find(p=>p[0]===key);m.phases=m.phases||{};
 m.phases[key]=m.phases[key]||{checks:{},notes:'',examples:''};
 const d=m.phases[key];
 let h='<div class="card"><h2 style="margin-top:0">'+ph[1]+' <span class="en">'+ph[2]+'</span></h2>';
 h+='<div class="muted small">قيّم كل بند: ٠ غائب · ١ متوسط · ٢ جيد. التقييم من ملاحظتك أنت.</div>';
 ph[3].forEach((c,i)=>{
  const v=d.checks[i]!=null?d.checks[i]:null;
  h+='<div class="evItem row"><div>'+c+'</div><div style="flex:0" class="row">';
  [0,1,2].forEach(n=>{h+='<button class="sm ghost'+(v===n?' on':'')+'" onclick="phSet(\''+key+'\','+i+','+n+')">'+n+'</button>';});
  h+='</div></div>';
 });
 h+='<label>ملاحظات المحلل</label><textarea id="phNotes" onchange="phNotes(\''+key+'\')">'+esc(d.notes)+'</textarea>';
 h+='<label>أمثلة مرصودة (دقائق / توقيتات فيديو)</label><input id="phEx" value="'+esc(d.examples||'')+'" onchange="phEx2(\''+key+'\')" placeholder="مثال: د٢٣، د٥٧ ▶23:10">';
 const evs=matchEvents(m).filter(e=>{
  if(key==='attack')return evCat(e.type)==='attack';
  if(key==='defense')return evCat(e.type)==='defense';
  if(key==='setpiece')return evCat(e.type)==='setpiece';
  if(key==='transOff')return e.type==='counter'||e.type==='recovery';
  if(key==='transDef')return e.type==='press'||e.type==='ball_loss';
  return false;});
 if(evs.length){h+='<h3>الأحداث المرصودة ذات الصلة ('+evs.length+')</h3>';
  evs.slice(0,25).forEach(e=>{h+='<div class="evItem"><b>'+e.minute+'\'</b> '+(e.team==='us'?'نحن':'خصم')+' · '+esc(evLabel(e.type))+(e.ts?' · ▶'+esc(e.ts):'')+(e.note?' · '+esc(e.note):'')+'</div>';});}
 h+='</div>';
 $('#phBody').innerHTML=h;
};
window.phSet=(key,i,n)=>{const m=window._phM;m.phases[key].checks[i]=n;save();phShow(key);};
window.phNotes=key=>{window._phM.phases[key].notes=$('#phNotes').value;save();toast('حُفظ');};
window.phEx2=key=>{window._phM.phases[key].examples=$('#phEx').value;save();toast('حُفظ');};
