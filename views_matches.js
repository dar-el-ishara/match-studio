/* views: home, squad, matches, match detail */
'use strict';
route('home',()=>{
 const total=S.matches.length, evCount=S.matches.reduce((a,m)=>a+(m.events||[]).length,0);
 const last=S.matches[S.matches.length-1];
 let h='<h1>استوديو تحليل المباريات <span class="en">Match Analysis Studio Pro</span></h1>';
 h+='<div class="muted small">حوّل ملاحظات المباراة إلى قرارات تدريبية — كل شيء يعمل على جهازك بدون إنترنت، ولا يتم اختراع أي بيانات.</div>';
 h+='<div class="grid c3" style="margin-top:12px">';
 h+='<div class="kpi"><div class="v">'+num(total)+'</div><div class="k">مباراة مسجلة</div></div>';
 h+='<div class="kpi"><div class="v">'+num(evCount)+'</div><div class="k">حدث مرصود</div></div>';
 h+='<div class="kpi"><div class="v">'+num(S.squad.length)+'</div><div class="k">لاعب في الفريق</div></div>';
 h+='</div>';
 if(last){
  const st=calcStats(last);
  h+='<div class="card"><h3 style="margin-top:0">آخر مباراة'+(last.demo?' <span class="badge demo">تجريبية</span>':'')+'</h3>';
  h+='<div><b>'+esc(last.title)+'</b> ضد '+esc(last.opponent)+' — '+esc(last.date)+'</div>';
  h+='<div class="muted small">النتيجة: '+(last.scoreUs!=null?last.scoreUs:'—')+' - '+(last.scoreThem!=null?last.scoreThem:'—')+' · التشكيل: '+esc(last.formation||'—')+' · الأحداث: '+num((last.events||[]).length)+'</div>';
  h+='<div class="row" style="margin-top:8px"><a class="btn sm" href="#/match/'+last.id+'">فتح المباراة</a><a class="btn sm ghost" href="#/report/'+last.id+'">التقرير</a></div></div>';
 }
 h+='<h2>الأقسام</h2><div class="grid c2 modGrid">';
 const mods=[['matches','المباريات','إنشاء وإدارة سجل المباريات'],['formation','التشكيل التكتيكي','رسم وتعديل التشكيلات على الملعب'],
 ['events','رصد الأحداث','تسجيل أحداث المباراة بالدقيقة والموقع'],['video','مركز الفيديو','روابط الفيديو والتوقيتات'],
 ['possession','الاستحواذ','تحليل الاستحواذ والتمرير'],['passnet','شبكة التمرير','اتصالات اللاعبين على الملعب'],
 ['phases','التحليل التكتيكي','هجوم · دفاع · تحولات · كرات ثابتة'],['players','تحليل اللاعبين','تقييم فردي لكل لاعب'],
 ['opponent','تحليل الخصم','تقرير إعداد للمنافس'],['stats','لوحة الإحصائيات','أرقام ومقارنات وخرائط حرارية'],
 ['board','السبورة التكتيكية','رسم سيناريوهات وحفظها'],['analyst','المحلل المحلي','استنتاجات من بياناتك فقط'],
 ['report','تقرير المباراة','تقرير كامل قابل للطباعة'],['edu','مركز التعليم','١٦ درسًا في التحليل'],
 ['squad','الفريق','إدارة اللاعبين'],['settings','الإعدادات','نسخ احتياطي وبيانات تجريبية']];
 mods.forEach(m=>{h+='<a href="#/'+m[0]+'"><div class="t">'+m[1]+'</div><div class="d">'+m[2]+'</div></a>';});
 h+='</div>';
 $('#app').innerHTML=h;
});
/* ---------- squad ---------- */
let pEditId=null;
route('squad',()=>{
 const editing=pEditId?S.squad.find(p=>p.id===pEditId):null;
 let h='<h1>الفريق <span class="en">Squad</span></h1>';
 h+='<div class="card"><h3 style="margin-top:0">'+(editing?'تعديل لاعب':'إضافة لاعب')+'</h3>';
 if(editing)h+='<div class="honesty" style="margin-top:0">وضع التعديل: «'+esc(editing.name)+'». <a href="#/squad" style="color:var(--accent2)" onclick="pEditId=null">إلغاء</a></div>';
 h+='<div class="row"><div><label>الاسم</label><input id="pName" value="'+(editing?esc(editing.name):'')+'"></div><div style="max-width:90px"><label>الرقم</label><input id="pNum" type="number" min="1" max="99" value="'+(editing?esc(editing.number):'')+'"></div><div><label>المركز</label><input id="pPos" placeholder="GK / CB / CM / ST..." value="'+(editing?esc(editing.position||''):'')+'"></div></div>';
 h+='<button style="margin-top:10px" onclick="addPlayer()">'+(editing?'حفظ التعديل':'إضافة')+'</button></div>';
 h+='<div class="card"><h3 style="margin-top:0">القائمة ('+S.squad.length+')</h3>';
 if(!S.squad.length)h+='<div class="muted">لا يوجد لاعبون بعد.</div>';
 S.squad.forEach(p=>{
  h+='<div class="evItem row"><div><b>'+esc(p.number)+'.</b> '+esc(p.name)+' <span class="muted">'+esc(p.position||'')+'</span>'+(p.demo?' <span class="badge demo">تجريبي</span>':'')+'</div>';
  h+='<div style="flex:0;display:flex;gap:6px"><button class="sm ghost" onclick="pEditId=\''+p.id+'\';render()">تعديل</button><button class="sm danger" onclick="delPlayer(\''+p.id+'\')">حذف</button></div></div>';
 });
 h+='</div>';
 $('#app').innerHTML=h;
});
window.addPlayer=()=>{
 const name=$('#pName').value.trim();if(!name)return toast('اكتب اسم اللاعب');
 const data={name:name,number:$('#pNum').value||'',position:$('#pPos').value.trim()};
 if(pEditId){const p=S.squad.find(x=>x.id===pEditId);if(p)Object.assign(p,data);pEditId=null;save();render();toast('تم تعديل اللاعب');return;}
 S.squad.push(Object.assign({id:uid()},data));
 save();render();toast('تمت إضافة اللاعب');
};
window.delPlayer=id=>{if(!confirm('حذف اللاعب؟ تبقى أحداثه المسجلة باسمه.'))return;S.squad=S.squad.filter(p=>p.id!==id);save();render();};
/* ---------- matches ---------- */
let mFilter={q:'',comp:'',cat:''};
route('matches',()=>{
 let h='<h1>المباريات <span class="en">Matches</span></h1>';
 h+='<div class="row" style="margin-bottom:8px"><a class="btn" href="#/matchnew">+ مباراة جديدة</a></div>';
 if(!S.matches.length){h+='<div class="honesty">لا توجد مباريات. أنشئ أول مباراة، أو حمّل البيانات التجريبية من «الإعدادات» لتجربة التطبيق.</div>';$('#app').innerHTML=h;return;}
 const uniq=k=>[...new Set(S.matches.map(m=>m[k]).filter(Boolean))];
 const comps=uniq('competition'),cats=uniq('category');
 if(comps.length>1||cats.length>1||S.matches.length>3){
  h+='<div class="card" style="padding:10px"><div class="row">';
  h+='<div><label>بحث</label><input id="mFQ" placeholder="العنوان أو الخصم…" value="'+esc(mFilter.q)+'" oninput="mFilter.q=this.value;renderMatchList()"></div>';
  if(comps.length>1)h+='<div style="max-width:150px"><label>البطولة</label><select onchange="mFilter.comp=this.value;renderMatchList()"><option value="">الكل</option>'+comps.map(c=>'<option '+(mFilter.comp===c?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select></div>';
  if(cats.length>1)h+='<div style="max-width:150px"><label>الفئة</label><select onchange="mFilter.cat=this.value;renderMatchList()"><option value="">الكل</option>'+cats.map(c=>'<option '+(mFilter.cat===c?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select></div>';
  h+='</div></div>';
 }
 h+='<div id="mList"></div>';
 $('#app').innerHTML=h;
 renderMatchList();
});
window.renderMatchList=()=>{
 const box=$('#mList');if(!box)return;
 const q=(mFilter.q||'').trim();
 let list=S.matches.slice().reverse();
 if(q)list=list.filter(m=>(m.title||'').includes(q)||(m.opponent||'').includes(q));
 if(mFilter.comp)list=list.filter(m=>m.competition===mFilter.comp);
 if(mFilter.cat)list=list.filter(m=>m.category===mFilter.cat);
 let h='';
 if(!list.length)h='<div class="muted small">لا نتائج مطابقة للفلاتر الحالية. <a href="#/matches" onclick="mFilter={q:\'\',comp:\'\',cat:\'\'}">مسح الفلاتر</a></div>';
 list.forEach(m=>{
  h+='<div class="card"><div class="row"><div><b>'+esc(m.title)+'</b>'+(m.demo?' <span class="badge demo">تجريبية</span>':'');
  h+='<div class="muted small">ضد '+esc(m.opponent)+' · '+esc(m.date)+' · '+esc(m.competition||'')+' · '+esc(m.homeaway==='home'?'أرضنا':'خارج')+'</div>';
  h+='<div class="small">النتيجة: '+(m.scoreUs!=null?m.scoreUs:'—')+' - '+(m.scoreThem!=null?m.scoreThem:'—')+' · الأحداث: '+num((m.events||[]).length)+'</div></div>';
  h+='<div style="flex:0;display:flex;flex-direction:column;gap:6px"><a class="btn sm" href="#/match/'+m.id+'">فتح</a>';
  h+='<button class="sm danger" onclick="delMatch(\''+m.id+'\')">حذف</button></div></div></div>';
 });
 box.innerHTML=h;
};
window.delMatch=id=>{
 const m=getMatch(id);if(!m)return;
 if(!confirm('حذف مباراة «'+m.title+'» وكل أحداثها؟ لا يمكن التراجع.'))return;
 S.matches=S.matches.filter(x=>x.id!==id);
 S.diagrams=S.diagrams.filter(d=>d.matchId!==id);
 S.evals=S.evals.filter(e=>e.matchId!==id);
 if(S.ui.currentMatch===id)S.ui.currentMatch=null;
 save();render();
};
route('matchnew',()=>matchForm(null));
route('matchedit',id=>matchForm(getMatch(id)));
function matchForm(m){
 const v=(k,d)=>m?(m[k]!=null?m[k]:d):d;
 let h='<h1>'+(m?'تعديل مباراة':'مباراة جديدة')+'</h1><div class="card">';
 const f=(id,label,type,ph,val)=>'<div><label>'+label+'</label><input id="'+id+'" type="'+(type||'text')+'" placeholder="'+(ph||'')+'" value="'+esc(val!=null?val:'')+'"></div>';
 h+='<div class="grid c2">';
 h+=f('mTitle','عنوان المباراة *','text','مثال: الأسبوع ٥ — شباب ٢٠١٢',v('title'));
 h+=f('mDate','التاريخ','date','',v('date'));
 h+=f('mComp','البطولة','text','دوري / كأس / ودية',v('competition'));
 h+=f('mOpp','الخصم *','text','اسم الفريق المنافس',v('opponent'));
 h+=f('mVenue','الملعب','text','',v('venue'));
 h+=f('mCat','الفئة','text','مثال: مواليد ٢٠١٢',v('category'));
 h+=f('mCoach','المدرب','text','',v('coach'));
 h+=f('mAnalyst','المحلل','text','',v('analyst'));
 h+=f('mDur','مدة المباراة (دقيقة)','number','90',v('duration',90));
 h+=f('mForm','التشكيل','text','مثال: 4-3-3',v('formation'));
 h+='</div>';
 h+='<div class="grid c2"><div><label>موقع المباراة</label><select id="mHA"><option value="home"'+(v('homeaway')==='home'?' selected':'')+'>على أرضنا</option><option value="away"'+(v('homeaway')==='away'?' selected':'')+'>خارج أرضنا</option></select></div>';
 h+='<div><label>النتيجة (لنا - علينا)</label><div class="row"><input id="mSu" type="number" min="0" value="'+(v('scoreUs')!=null?v('scoreUs'):'')+'"><input id="mSt" type="number" min="0" value="'+(v('scoreThem')!=null?v('scoreThem'):'')+'"></div></div></div>';
 h+='<div class="row" style="margin-top:10px"><div><label>التشكيلة الأساسية (من قائمة الفريق)</label><select id="mLineup" multiple size="7">'+S.squad.map(p=>'<option value="'+p.id+'"'+(m&&(m.lineup||[]).includes(p.id)?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select></div>';
 h+='<div><label>البدلاء</label><select id="mSubs" multiple size="7">'+S.squad.map(p=>'<option value="'+p.id+'"'+(m&&(m.subs||[]).includes(p.id)?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select></div></div>';
 h+='<label>ملاحظات عامة</label><textarea id="mNotes">'+esc(v('notes',''))+'</textarea>';
 h+='<div class="row" style="margin-top:12px"><button onclick="saveMatch(\''+(m?m.id:'')+'\')">حفظ</button><a class="btn ghost" href="#/matches">إلغاء</a></div></div>';
 $('#app').innerHTML=h;
}
window.saveMatch=id=>{
 const title=$('#mTitle').value.trim(),opp=$('#mOpp').value.trim();
 if(!title||!opp)return toast('العنوان والخصم مطلوبان');
 const multi=id2=>Array.from($('#'+id2).selectedOptions).map(o=>o.value);
 const data={title:title,date:$('#mDate').value,competition:$('#mComp').value.trim(),opponent:opp,
  venue:$('#mVenue').value.trim(),category:$('#mCat').value.trim(),coach:$('#mCoach').value.trim(),
  analyst:$('#mAnalyst').value.trim(),duration:num($('#mDur').value||90),formation:$('#mForm').value.trim(),
  homeaway:$('#mHA').value,lineup:multi('mLineup'),subs:multi('mSubs'),
  scoreUs:$('#mSu').value===''?null:Number($('#mSu').value),scoreThem:$('#mSt').value===''?null:Number($('#mSt').value),
  notes:$('#mNotes').value};
 if(id){Object.assign(getMatch(id),data);toast('تم الحفظ');}
 else{const m=Object.assign({id:uid(),events:[],video:{links:[]},phases:{},opp:{},manualStats:{},demo:false},data);
  S.matches.push(m);S.ui.currentMatch=m.id;toast('تم إنشاء المباراة');}
 save();nav('#/matches');
};
/* ---------- match detail ---------- */
route('match',id=>{
 const m=getMatch(id)||curMatch();if(!m)return nav('#/matches');
 S.ui.currentMatch=m.id;save();
 const st=calcStats(m);
 let h='<h1>'+esc(m.title)+(m.demo?' <span class="badge demo">تجريبية</span>':'')+'</h1>';
 h+='<div class="muted">ضد <b>'+esc(m.opponent)+'</b> · '+esc(m.date)+' · '+esc(m.competition||'')+' · '+esc(m.venue||'')+' · '+(m.homeaway==='home'?'أرضنا':'خارج أرضنا')+'</div>';
 h+='<div class="card"><div class="grid c3">';
 h+='<div class="kpi"><div class="v">'+(m.scoreUs!=null?m.scoreUs:'—')+' - '+(m.scoreThem!=null?m.scoreThem:'—')+'</div><div class="k">النتيجة</div></div>';
 h+='<div class="kpi"><div class="v">'+esc(m.formation||'—')+'</div><div class="k">التشكيل</div></div>';
 h+='<div class="kpi"><div class="v">'+num((m.events||[]).length)+'</div><div class="k">حدث مرصود</div></div></div>';
 if(m.lineup&&m.lineup.length)h+='<div class="small muted">الأساسي: '+m.lineup.map(playerName).join('، ')+'</div>';
 if(m.subs&&m.subs.length)h+='<div class="small muted">البدلاء: '+m.subs.map(playerName).join('، ')+'</div>';
 if(m.notes)h+='<div class="small" style="margin-top:6px"><b>ملاحظات:</b> '+esc(m.notes)+'</div>';
 h+='<div class="row" style="margin-top:8px"><a class="btn sm ghost" href="#/matchedit/'+m.id+'">تعديل البيانات</a><a class="btn sm ghost" href="#/report/'+m.id+'">التقرير الكامل</a></div></div>';
 h+='<h2>العمل على هذه المباراة</h2><div class="grid c2 modGrid">';
 [['events','رصد الأحداث','أضف الأهداف والتسديدات والتمريرات بالدقيقة والموقع'],
  ['formation','التشكيل','رسم التشكيل الأساسي والتعديلات بين الشوطين'],
  ['video','الفيديو','روابط الفيديو والتوقيتات المرتبطة بالأحداث'],
  ['possession','الاستحواذ','إدخال وحساب أرقام الاستحواذ'],
  ['passnet','شبكة التمرير','من التمريرات المرصودة فقط'],
  ['phases','التحليل التكتيكي','هجوم · دفاع · تحولات · ثابتة'],
  ['players','تقييم اللاعبين','تقييم فردي مرتبط بهذه المباراة'],
  ['opponent','تحليل الخصم','نقاط القوة والضعف والتوصيات'],
  ['stats','الإحصائيات','لوحة الأرقام والخريطة الحرارية'],
  ['analyst','المحلل المحلي','ملخص مبني على بياناتك']].forEach(x=>{
  h+='<a href="#/'+x[0]+'"><div class="t">'+x[1]+'</div><div class="d">'+x[2]+'</div></a>';});
 h+='</div>';
 $('#app').innerHTML=h;
});
