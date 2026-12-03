/* views: education, settings + boot */
'use strict';
route('edu',()=>{
 const done=Object.keys(S.edu.done).length;
 let h='<h1>مركز التعليم <span class="en">Coaching education</span></h1>';
 h+='<div class="muted">'+EDU.length+' درسًا في تحليل المباريات مع أمثلة واختبارات. التقدم: '+done+' / '+EDU.length+'</div>';
 h+='<div class="bar" style="margin:8px 0"><i style="width:'+(done/EDU.length*100)+'%"></i></div>';
 h+='<input id="eduQ" placeholder="ابحث في الدروس… (مثال: استحواذ، تشكيل، pressing)" oninput="eduFilter(this.value)" style="margin-bottom:10px">';
 EDU.forEach(m=>{
  const d=S.edu.done[m.id],sc=S.edu.score[m.id];
  h+='<div class="card" id="ec-'+m.id+'"><div class="row"><div><b>'+esc(m.t)+'</b> <span class="en">'+esc(m.en)+'</span>';
  if(d)h+=' <span class="badge amber">مكتمل'+(sc!=null?' — '+sc+'/'+m.quiz.length:'')+'</span>';
  h+='</div><button class="sm ghost" style="flex:0" onclick="eduOpen(\''+m.id+'\')">فتح</button></div></div>';
 });
 $('#app').innerHTML=h;
});
window.eduFilter=q=>{
 q=(q||'').trim().toLowerCase();
 EDU.forEach(m=>{
  const el=document.getElementById('ec-'+m.id);if(!el)return;
  const hay=(m.t+' '+m.en+' '+m.body.join(' ')+' '+(m.example||'')).toLowerCase();
  el.style.display=(!q||hay.includes(q))?'':'none';
 });
};
route('lesson',id=>renderLesson(id));
window.eduOpen=id=>{if(location.hash==='#/lesson/'+id)renderLesson(id);else location.hash='#/lesson/'+id;};
window.renderLesson=id=>{
 const m=EDU.find(e=>e.id===id);if(!m)return nav('#/edu');
 let h='<h1>'+esc(m.t)+' <span class="en">'+esc(m.en)+'</span></h1>';
 h+='<div class="card">'+m.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'<div class="honesty">'+esc(m.example)+'</div></div>';
 h+='<div class="card"><h3 style="margin-top:0">اختبار قصير ('+m.quiz.length+' أسئلة)</h3>';
 m.quiz.forEach((q,qi)=>{
  h+='<div class="quizQ"><b>'+(qi+1)+'. '+esc(q.q)+'</b>';
  q.o.forEach((o,oi)=>{h+='<button class="opt" id="q'+qi+'o'+oi+'" onclick="eduAns(\''+id+'\','+qi+','+oi+')">'+esc(o)+'</button>';});
  h+='</div>';
 });
 h+='<div id="quizRes"></div></div>';
 h+='<a class="btn ghost" href="#/edu">رجوع للدروس</a>';
 $('#app').innerHTML=h;
 window._quiz={id:id,ans:{}};
};
window.eduAns=(mid,qi,oi)=>{
 const m=EDU.find(e=>e.id===mid);window._quiz.ans[qi]=oi;
 m.quiz[qi].o.forEach((o,i)=>{const el=$('#q'+qi+'o'+i);el.classList.remove('sel');if(i===oi)el.classList.add('sel');});
 if(Object.keys(window._quiz.ans).length===m.quiz.length){
  let sc=0;m.quiz.forEach((q,i)=>{
   const sel=window._quiz.ans[i];
   q.o.forEach((o,oi)=>{const el=$('#q'+i+'o'+oi);if(oi===q.a)el.classList.add('right');else if(oi===sel)el.classList.add('wrong');});
   if(sel===q.a)sc++;
  });
  S.edu.done[mid]=true;S.edu.score[mid]=sc;save();
  $('#quizRes').innerHTML='<h3>النتيجة: '+sc+' / '+m.quiz.length+'</h3>';
 }
};
/* ---------- settings ---------- */
route('settings',()=>{
 let h='<h1>الإعدادات <span class="en">Settings</span></h1>';
 h+='<div class="card"><h3 style="margin-top:0">المظهر</h3><div class="row"><button class="ghost'+(S.theme==='dark'?' on':'')+'" onclick="setTheme(\'dark\')">داكن</button><button class="ghost'+(S.theme==='light'?' on':'')+'" onclick="setTheme(\'light\')">فاتح</button></div></div>';
 h+='<div class="card"><h3 style="margin-top:0">البيانات التجريبية</h3>';
 h+='<div class="muted small">مباراة ولاعبون تجريبيون موسومون بوضوح لتجربة التطبيق — يمكن حذفهم بضغطة.</div>';
 h+='<div class="row" style="margin-top:6px"><button class="ghost" onclick="loadDemo()">تحميل البيانات التجريبية</button><button class="danger" onclick="clearDemo()">حذف كل البيانات التجريبية</button></div></div>';
 h+='<div class="card"><h3 style="margin-top:0">أنواع أحداث مخصصة</h3>';
 h+='<div class="row"><div><label>اسم الحدث</label><input id="ceName"></div><div style="flex:0;align-self:end"><button class="sm" onclick="addCustomEv()">إضافة</button></div></div>';
 S.customEvents.forEach(e=>{h+='<div class="evItem row"><div>'+esc(e.name)+'</div><button class="sm danger" style="flex:0" onclick="delCustomEv(\''+e.code+'\')">حذف</button></div>';});
 h+='</div>';
 h+='<div class="card"><h3 style="margin-top:0">قفل التطبيق (اختياري)</h3>';
 h+='<div class="muted small">رمز من ٤ أرقام يمنع العبث السريع — حماية بسيطة محلية وليست تشفيرًا كاملًا.</div>';
 h+='<div class="row"><input id="pinIn" type="password" inputmode="numeric" maxlength="4" placeholder="'+(S.pin?'القفل مفعّل — أدخل رمزًا جديدًا للتغيير':'أدخل ٤ أرقام')+'"><button class="sm" style="flex:0" onclick="setPin()">حفظ</button><button class="sm ghost" style="flex:0" onclick="clearPin()">إزالة</button></div></div>';
 h+='<div class="card"><h3 style="margin-top:0">النسخ الاحتياطي</h3>';
 h+='<div class="row"><button class="ghost" onclick="exportData()">تصدير كل البيانات (JSON)</button><button class="ghost" onclick="$(\'#impFile\').click()">استيراد نسخة</button></div>';
 h+='<input id="impFile" type="file" accept=".json" style="display:none" onchange="importData(this)">';
 h+='<div class="muted small">صدّر نسخة دوريًا واحتفظ بها — البيانات محلية على جهازك فقط.</div></div>';
 h+='<div class="card"><h3 style="margin-top:0">عن التطبيق</h3><div class="small muted">';
 h+='Match Analysis Studio Pro — يعمل دون إنترنت. البيانات تُحفظ محليًا على جهازك (localStorage). لا يحلل الفيديو آليًا، ولا يخترع إحصائيات: كل رقم مصدره رصدك اليدوي أو إدخالك الموسوم. «المحلل المحلي» قواعد برمجية تلخص بياناتك فقط.</div></div>';
 h+='<div class="card"><h3 style="margin-top:0" class="danger">منطقة الخطر</h3><button class="danger" onclick="wipeAll()">مسح كل بيانات التطبيق</button></div>';
 $('#app').innerHTML=h;
});
window.setTheme=t=>{S.theme=t;save();applyTheme();render();};
function applyTheme(){document.body.classList.toggle('light',S.theme==='light');}
window.setPin=()=>{const v=$('#pinIn').value.trim();if(!/^\d{4}$/.test(v))return toast('أدخل ٤ أرقام');S.pin=btoa(v);save();toast('فُعّل القفل');};
window.clearPin=()=>{S.pin=null;save();toast('أُزيل القفل');};
window.addCustomEv=()=>{const n=$('#ceName').value.trim();if(!n)return;S.customEvents.push({code:'c_'+uid(),name:n});save();render();};
window.delCustomEv=c=>{S.customEvents=S.customEvents.filter(e=>e.code!==c);save();render();};
window.exportData=()=>{
 const blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='match-analysis-backup.json';a.click();toast('تم التصدير');
};
window.importData=inp=>{
 const f=inp.files[0];if(!f)return;
 const r=new FileReader();
 r.onload=()=>{try{const d=JSON.parse(r.result);
  if(!d||typeof d!=='object'||!d.meta)throw 0;
  ['matches','squad','diagrams','evals','customEvents'].forEach(k=>{if(d[k]!==undefined&&!Array.isArray(d[k]))throw 0;});
  if(!confirm('الاستيراد يستبدل كل البيانات الحالية. متابعة؟'))return;
  S=Object.assign(JSON.parse(JSON.stringify(DEF)),d);
  if(!S.ui||typeof S.ui!=='object')S.ui=JSON.parse(JSON.stringify(DEF.ui));
  save();applyTheme();render();toast('تم الاستيراد');}catch(e){toast('ملف غير صالح — لم تتغير بياناتك');}};
 r.readAsText(f);
};
window.wipeAll=()=>{if(!confirm('سيمسح كل شيء نهائيًا. متأكد؟'))return;if(!confirm('تأكيد أخير: مسح كل البيانات؟'))return;localStorage.removeItem(KEY);S=load();location.hash='#/home';location.reload();};
/* ---------- demo data ---------- */
window.loadDemo=()=>{
 if(S.matches.some(m=>m.demo))return toast('البيانات التجريبية محمّلة بالفعل');
 const dp=[['أحمد تجريبي',1,'GK'],['كريم تجريبي',2,'RB'],['سامي تجريبي',4,'CB'],['طارق تجريبي',5,'CB'],['عمر تجريبي',3,'LB'],['يوسف تجريبي',6,'DM'],['كريم2 تجريبي',8,'CM'],['حسن تجريبي',10,'AM'],['محمود تجريبي',7,'RW'],['علي تجريبي',9,'ST'],['زياد تجريبي',11,'LW']];
 const ids=dp.map(p=>{const id=uid();S.squad.push({id:id,name:p[0],number:p[1],position:p[2],demo:true});return id;});
 const ev=[];
 const add=(type,team,half,minute,pi,extra)=>ev.push(Object.assign({id:uid(),type:type,team:team,half:half,minute:minute,player:pi!=null?ids[pi]:null,passTo:null,outcome:'',ts:'',note:'',x:null,y:null},extra||{}));
 add('pass_ok','us',1,3,5,{passTo:ids[7],x:32,y:50});
 add('pass_ok','us',1,4,7,{passTo:ids[9],x:48,y:45});
 add('keypass','us',1,4,7,{passTo:ids[9],x:70,y:40});
 add('shot_on','us',1,5,9,{outcome:'على المرمى',x:88,y:48,ts:'05:10'});
 add('goal','us',1,12,9,{outcome:'أدت لهدف',x:89,y:50,ts:'12:20',note:'إنهاء من تمريرة بينية'});
 add('counter','us',1,12,7,{x:60,y:42});
 add('tackle','us',1,18,2,{x:30,y:20});
 add('corner','them',1,22,null,{x:95,y:15});
 add('clearance','us',1,22,3,{x:12,y:45});
 add('press','us',1,27,8,{x:70,y:55});
 add('recovery','us',1,27,6,{x:65,y:50});
 add('pass_bad','us',1,31,6,{x:50,y:50});
 add('ball_loss','us',1,33,10,{x:60,y:30});
 add('foul','us',1,38,4,{x:25,y:60});
 add('freekick','them',1,38,null,{x:75,y:60});
 add('shot','them',1,39,null,{outcome:'خارج المرمى',x:85,y:55});
 add('pass_ok','us',2,50,5,{passTo:ids[8],x:35,y:48});
 add('pass_ok','us',2,51,8,{passTo:ids[10],x:52,y:70});
 add('cross','us',2,52,10,{x:80,y:88});
 add('shot_on','us',2,53,9,{outcome:'على المرمى',x:90,y:50,ts:'53:05'});
 add('intercept','us',2,60,3,{x:30,y:60});
 add('def_error','us',2,64,4,{x:20,y:50,note:'تمركز خاطئ سمح بتسديدة'});
 add('shot_on','them',2,64,null,{outcome:'على المرمى',x:12,y:50});
 add('goal','them',2,64,null,{outcome:'أدت لهدف',x:10,y:50});
 add('counter','us',2,71,7,{x:62,y:40,ts:'71:30'});
 add('third_entry','us',2,72,8,{x:70,y:45});
 add('dribble','us',2,74,8,{x:78,y:80});
 add('corner','us',2,75,null,{x:95,y:85});
 add('foul','us',2,80,2,{x:35,y:25});
 add('pass_ok','us',2,85,5,{passTo:ids[7],x:40,y:52});
 add('switch','us',2,86,7,{x:55,y:50});
 S.matches.push({id:uid(),title:'مباراة تجريبية',date:'2026-12-01',competition:'دوري (تجريبي)',opponent:'فريق الخصم التجريبي',
  venue:'ملعب النادي',category:'مواليد ٢٠١٢',coach:'الكابتن التجريبي',analyst:'محمد علي حمزة',duration:90,
  formation:'4-3-3',homeaway:'home',lineup:ids,subs:[],scoreUs:1,scoreThem:1,
  notes:'مباراة تجريبية لاستكشاف التطبيق — احذفها من الإعدادات.',events:ev,video:{links:[]},phases:{},opp:{},manualStats:{},demo:true});
 S.ui.currentMatch=S.matches[S.matches.length-1].id;
 save();render();toast('حُمّلت البيانات التجريبية');
};
window.clearDemo=()=>{
 if(!confirm('حذف كل اللاعبين والمباريات التجريبية؟'))return;
 const demoMatchIds=S.matches.filter(m=>m.demo).map(m=>m.id);
 S.matches=S.matches.filter(m=>!m.demo);
 S.squad=S.squad.filter(p=>!p.demo);
 S.diagrams=S.diagrams.filter(d=>!demoMatchIds.includes(d.matchId));
 S.evals=S.evals.filter(e=>!demoMatchIds.includes(e.matchId));
 if(demoMatchIds.includes(S.ui.currentMatch))S.ui.currentMatch=null;
 save();render();toast('حُذفت البيانات التجريبية');
};
/* ---------- boot ---------- */
buildChrome();
applyTheme();
window.addEventListener('hashchange',render);
$('#menuBtn').onclick=()=>{$('#drawer').classList.add('open');$('#scrim').classList.add('open');};
$('#scrim').onclick=()=>{$('#drawer').classList.remove('open');$('#scrim').classList.remove('open');};
$('#themeBtn').onclick=()=>{setTheme(S.theme==='dark'?'light':'dark');};
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){try{navigator.serviceWorker.register('sw.js');}catch(e){}}
if(S.pin){
 const code=prompt('أدخل رمز القفل:');
 if(btoa(code||'')!==S.pin){document.body.innerHTML='<div style="padding:40px;text-align:center">رمز غير صحيح. أعد تحميل الصفحة.</div>';throw new Error('locked');}
}
render();
