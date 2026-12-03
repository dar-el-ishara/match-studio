/* views: formation editor, event tagging */
'use strict';
const FORMATIONS={
 '4-3-3':[[5,50,'GK'],[25,12,'RB'],[22,35,'CB'],[22,65,'CB'],[25,88,'LB'],[45,20,'CM'],[42,50,'CM'],[45,80,'CM'],[72,15,'RW'],[75,50,'ST'],[72,85,'LW']],
 '4-4-2':[[5,50,'GK'],[25,12,'RB'],[22,35,'CB'],[22,65,'CB'],[25,88,'LB'],[48,12,'RM'],[45,38,'CM'],[45,62,'CM'],[48,88,'LM'],[75,38,'ST'],[75,62,'ST']],
 '4-2-3-1':[[5,50,'GK'],[25,12,'RB'],[22,35,'CB'],[22,65,'CB'],[25,88,'LB'],[42,38,'DM'],[42,62,'DM'],[60,15,'RM'],[60,50,'AM'],[60,85,'LM'],[78,50,'ST']],
 '3-5-2':[[5,50,'GK'],[22,25,'CB'],[20,50,'CB'],[22,75,'CB'],[45,8,'RWB'],[45,32,'CM'],[42,55,'CM'],[45,68,'CM'],[45,92,'LWB'],[75,38,'ST'],[75,62,'ST']],
 '3-4-3':[[5,50,'GK'],[22,25,'CB'],[20,50,'CB'],[22,75,'CB'],[45,12,'RM'],[42,40,'CM'],[42,60,'CM'],[45,88,'LM'],[72,15,'RW'],[75,50,'ST'],[72,85,'LW']],
 '4-1-4-1':[[5,50,'GK'],[25,12,'RB'],[22,35,'CB'],[22,65,'CB'],[25,88,'LB'],[38,50,'DM'],[55,12,'RM'],[52,38,'CM'],[52,62,'CM'],[55,88,'LM'],[78,50,'ST']],
 '4-3-1-2':[[5,50,'GK'],[25,12,'RB'],[22,35,'CB'],[22,65,'CB'],[25,88,'LB'],[45,20,'CM'],[42,50,'CM'],[45,80,'CM'],[62,50,'AM'],[78,38,'ST'],[78,62,'ST']]
};
let FM={pts:[],name:'4-3-3',drag:-1,savedSide:'us'};
route('formation',()=>{
 const m=curMatch();
 let h='<h1>التشكيل التكتيكي <span class="en">Formation editor</span></h1>';
 h+=matchPicker('fmMatch');
 if(!m){$('#app').innerHTML=h;return;}
 h+='<div class="card"><div class="pillbar">';
 Object.keys(FORMATIONS).forEach(f=>{h+='<button class="ghost'+(FM.name===f?' on':'')+'" onclick="fmSet(\''+f+'\')">'+f+'</button>';});
 h+='<button class="ghost" onclick="fmClear()">فارغ</button></div>';
 h+='<div class="row"><div><label>اسم الحفظ</label><input id="fmName" value="'+esc(m.title)+' — '+esc(m.formation||FM.name)+'"></div>';
 h+='<div><label>الشوط</label><select id="fmHalf"><option value="1">الشوط الأول</option><option value="2">الشوط الثاني</option></select></div></div>';
 h+='<div class="muted small">اسحب اللاعبين لتغيير التمركز. اضغط على لاعب ثم اضغط «رقم» لتعيين رقم القميص.</div>';
 h+='<canvas id="fmPitch" class="pitch" style="margin-top:8px"></canvas>';
 h+='<div class="row" style="margin-top:8px"><button onclick="fmSave()">حفظ الرسم</button><button class="ghost" onclick="fmExport()">تصدير PNG</button><button class="ghost" onclick="fmNumber()">تعيين رقم</button></div></div>';
 const ds=S.diagrams.filter(d=>d.matchId===m.id&&d.kind==='formation');
 h+='<div class="card"><h3 style="margin-top:0">الرسومات المحفوظة ('+ds.length+')</h3>';
 if(!ds.length)h+='<div class="muted small">لا رسومات محفوظة لهذه المباراة. احفظ تشكيل الشوط الأول ثم الثاني للمقارنة بينهما.</div>';
 ds.forEach(d=>{h+='<div class="evItem row"><div><b>'+esc(d.name)+'</b> <span class="muted">الشوط '+d.half+'</span></div>';
  h+='<div style="flex:0" class="row"><button class="sm ghost" onclick="fmLoad(\''+d.id+'\')">فتح</button><button class="sm danger" onclick="delDiagram(\''+d.id+'\')">حذف</button></div></div>';});
 h+='<div class="muted small">للمقارنة بين شوطين: احفظ شكل كل شوط ثم افتحهما بالتتابع.</div></div>';
 $('#app').innerHTML=h;
 bindMatchPicker('fmMatch',()=>render());
 fmDraw();
});
function fmSet(n){FM.name=n;FM.pts=FORMATIONS[n].map((p,i)=>({x:p[0],y:p[1],pos:p[2],num:String(i+1)}));render();}
function fmClear(){FM.name='مخصص';FM.pts=[];render();}
window.fmSet=fmSet;window.fmClear=fmClear;
function fmDraw(){
 const cv=$('#fmPitch');if(!cv)return;
 function draw(ctx,w,h){
  const g=drawPitch(ctx,w,h,{});
  FM.pts.forEach(p=>drawPlayerDot(ctx,g,p.x,p.y,'#e5484d',p.num,p.pos));
 }
 mkPitch(cv,draw,(p,act)=>{
  const hit=FM.pts.findIndex(q=>Math.hypot(q.x-p.x,q.y-p.y)<7);
  if(act==='down'){FM.drag=hit;if(hit<0&&FM.pts.length<11){FM.pts.push({x:+p.x.toFixed(1),y:+p.y.toFixed(1),pos:'',num:String(FM.pts.length+1)});draw2();}}
  else if(act==='move'&&FM.drag>=0){FM.pts[FM.drag].x=+Math.max(2,Math.min(98,p.x)).toFixed(1);FM.pts[FM.drag].y=+Math.max(2,Math.min(98,p.y)).toFixed(1);draw2();}
  else if(act==='up')FM.drag=-1;
 });
 function draw2(){const ctx=cv.getContext('2d');draw(ctx,cv.width/2,cv.height/2);}
}
window.fmNumber=()=>{
 const i=FM.drag>=0?FM.drag:null;
 const idx=i!=null?i:FM.pts.length-1;
 const n=prompt('رقم القميص للاعب رقم '+(idx+1)+':',FM.pts[idx]?FM.pts[idx].num:'');
 if(n!=null&&FM.pts[idx]){FM.pts[idx].num=n;render();}
};
window.fmSave=()=>{
 const m=curMatch();if(!m)return;
 S.diagrams.push({id:uid(),kind:'formation',matchId:m.id,name:$('#fmName').value||'تشكيل',half:$('#fmHalf').value,pts:JSON.parse(JSON.stringify(FM.pts))});
 save();toast('تم حفظ الرسم');render();
};
window.fmLoad=id=>{const d=S.diagrams.find(x=>x.id===id);if(!d)return;FM.pts=JSON.parse(JSON.stringify(d.pts));FM.name=d.name;render();};
window.delDiagram=id=>{if(!confirm('حذف الرسم؟'))return;S.diagrams=S.diagrams.filter(d=>d.id!==id);save();render();};
window.fmExport=()=>{
 const cv=$('#fmPitch');const a=document.createElement('a');
 a.download='formation.png';a.href=cv.toDataURL('image/png');a.click();toast('تم تصدير الصورة');
};
/* ---------- event tagging ---------- */
let TAG={cat:'attack',type:'goal',team:'us',half:1,loc:null,editId:null};
let EVF={team:'all',cat:'all',player:''};
route('events',()=>{
 const m=curMatch();
 let h='<h1>رصد الأحداث <span class="en">Event tagging</span></h1>';
 h+=matchPicker('evMatch');
 if(!m){$('#app').innerHTML=h;return;}
 h+='<div class="card">';
 h+='<div class="pillbar" id="evCats">'+Object.keys(EV).map(k=>'<button class="ghost'+(TAG.cat===k?' on':'')+'" onclick="tagCat(\''+k+'\')">'+EV[k].t+'</button>').join('')+
   (S.customEvents.length?'<button class="ghost'+(TAG.cat==='custom'?' on':'')+'" onclick="tagCat(\'custom\')">مخصصة</button>':'')+'</div>';
 const list=TAG.cat==='custom'?S.customEvents.map(e=>[e.code,e.name,'']):EV[TAG.cat].list;
 if(!list.find(e=>e[0]===TAG.type))TAG.type=list[0]?list[0][0]:'goal';
 h+='<div class="pillbar">'+list.map(e=>'<button class="ghost'+(TAG.type===e[0]?' on':'')+'" onclick="tagType(\''+e[0]+'\')">'+e[1]+'</button>').join('')+'</div>';
 const editing=TAG.editId?(m.events||[]).find(e=>e.id===TAG.editId):null;
 const opt=(v,cur)=>'<option value="'+v+'"'+(cur===v?' selected':'')+'>'+v+'</option>';
 if(editing)h+='<div class="honesty" style="margin-top:0">وضع التعديل: تحرير حدث «'+esc(evLabel(editing.type))+'» د'+editing.minute+'. <a href="#/events" style="color:var(--accent2)" onclick="TAG.editId=null;TAG.loc=null">إلغاء التعديل</a></div>';
 h+='<div class="row"><div><label>الفريق</label><select id="tTeam"><option value="us"'+(TAG.team==='us'?' selected':'')+'>فريقنا</option><option value="them"'+(TAG.team==='them'?' selected':'')+'>الخصم</option></select></div>';
 h+='<div><label>الشوط</label><select id="tHalf"><option value="1"'+(TAG.half===1?' selected':'')+'>الأول</option><option value="2"'+(TAG.half===2?' selected':'')+'>الثاني</option></select></div>';
 const lastEv=(m.events||[]).length?matchEvents(m).slice(-1)[0]:null;
 h+='<div><label>الدقيقة</label><input id="tMin" type="number" min="0" max="130" value="'+(editing?editing.minute:(lastEv?lastEv.minute:''))+'"></div></div>';
 h+='<div class="row"><div><label>اللاعب (فريقنا)</label><select id="tPlayer"><option value="">— بدون لاعب —</option>'+S.squad.map(p=>'<option value="'+p.id+'"'+(editing&&editing.player===p.id?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select></div>';
 h+='<div><label>إلى (للتمريرات)</label><select id="tTo"><option value="">—</option>'+S.squad.map(p=>'<option value="'+p.id+'"'+(editing&&editing.passTo===p.id?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select></div></div>';
 const outcomes=['ناجحة','غير ناجحة','على المرمى','خارج المرمى','أدت لفرصة','أدت لهدف'];
 h+='<div class="row"><div><label>النتيجة / المصير</label><select id="tOutcome"><option value="">—</option>'+outcomes.map(o=>opt(o,editing?editing.outcome:'')).join('')+'</select></div>';
 h+='<div><label>توقيت الفيديو (د:ث)</label><input id="tTs" placeholder="12:34" value="'+(editing?esc(editing.ts||''):'')+'"></div></div>';
 h+='<label>ملاحظة المحلل</label><input id="tNote" placeholder="اختياري" value="'+(editing?esc(editing.note||''):'')+'">';
 h+='<label>موقع الحدث — اضغط على الملعب</label><canvas id="tPitch" class="pitch"></canvas>';
 h+='<div class="row" style="margin-top:10px"><button onclick="addEvent()">'+(editing?'حفظ التعديل':'تسجيل الحدث')+'</button><button class="ghost" onclick="TAG.loc=null;render()">مسح الموقع</button></div></div>';
 const evs=matchEvents(m);
 h+='<div class="card"><h3 style="margin-top:0">الخط الزمني ('+evs.length+')</h3>';
 if(evs.length){
  h+='<div class="pillbar">'+[['all','الكل'],['us','نحن'],['them','خصم']].map(t=>'<button class="ghost sm'+(EVF.team===t[0]?' on':'')+'" onclick="evFilter(\'team\',\''+t[0]+'\')">'+t[1]+'</button>').join('')+'</div>';
  h+='<div class="pillbar"><button class="ghost sm'+(EVF.cat==='all'?' on':'')+'" onclick="evFilter(\'cat\',\'all\')">كل الأنواع</button>'+Object.keys(EV).map(k=>'<button class="ghost sm'+(EVF.cat===k?' on':'')+'" onclick="evFilter(\'cat\',\''+k+'\')">'+EV[k].t+'</button>').join('')+(S.customEvents.length?'<button class="ghost sm'+(EVF.cat==='custom'?' on':'')+'" onclick="evFilter(\'cat\',\'custom\')">مخصصة</button>':'')+'</div>';
  h+='<select id="evFPlayer" onchange="evFilter(\'player\',this.value)" style="margin-bottom:8px"><option value="">كل اللاعبين</option>'+S.squad.map(p=>'<option value="'+p.id+'"'+(EVF.player===p.id?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select>';
 }
 const fevs=evs.filter(e=>(EVF.team==='all'||e.team===EVF.team)&&(EVF.cat==='all'||evCat(e.type)===EVF.cat)&&(!EVF.player||e.player===EVF.player||e.passTo===EVF.player));
 if(evs.length&&(EVF.team!=='all'||EVF.cat!=='all'||EVF.player))h+='<div class="muted small">المعروض '+fevs.length+' من '+evs.length+' — <a href="#" style="color:var(--accent2)" onclick="EVF={team:\'all\',cat:\'all\',player:\'\'};render();return false">مسح الترشيح</a></div>';
 if(!evs.length)h+='<div class="muted small">لا أحداث بعد. سجّل أول حدث بالأعلى.</div>';
 if(evs.length&&!fevs.length)h+='<div class="muted small">لا أحداث تطابق الترشيح الحالي.</div>';
 fevs.slice().reverse().slice(0,60).forEach(e=>{
  h+='<div class="evItem row"><div><b>'+e.minute+'\'</b> ش'+e.half+' · '+(e.team==='us'?'نحن':'خصم')+' · <b>'+esc(evLabel(e.type))+'</b>';
  if(e.player)h+=' · '+esc(playerName(e.player));
  if(e.passTo)h+=' ← '+esc(playerName(e.passTo));
  if(e.outcome)h+=' · '+esc(e.outcome);
  if(e.ts)h+=' · ▶'+esc(e.ts);
  if(e.x!=null)h+=' · 📍';
  if(e.note)h+='<div class="muted small">'+esc(e.note)+'</div>';
  h+='</div><div style="flex:0;display:flex;gap:6px"><button class="sm ghost" onclick="evEdit(\''+e.id+'\')">تعديل</button><button class="sm danger" onclick="delEvent(\''+e.id+'\')">حذف</button></div></div>';
 });
 h+='</div>';
 $('#app').innerHTML=h;
 bindMatchPicker('evMatch',()=>render());
 const cv=$('#tPitch');
 mkPitch(cv,(ctx,w,h2)=>{
  const g=drawPitch(ctx,w,h2,{zones:true});
  if(TAG.loc)drawPlayerDot(ctx,g,TAG.loc.x,TAG.loc.y,'#f0a500','●');
 },(p,act)=>{if(act==='down'){TAG.loc={x:+p.x.toFixed(1),y:+p.y.toFixed(1)};render();}});
});
window.tagCat=c=>{TAG.cat=c;render();};
window.tagType=t=>{TAG.type=t;render();};
window.addEvent=()=>{
 const m=curMatch();if(!m)return;
 const min=Number($('#tMin').value);
 if(isNaN(min)||$('#tMin').value==='')return toast('أدخل الدقيقة');
 m.events=m.events||[];
 const data={type:TAG.type,team:$('#tTeam').value,half:Number($('#tHalf').value),minute:min,
  player:$('#tPlayer').value||null,passTo:$('#tTo').value||null,outcome:$('#tOutcome').value,
  ts:$('#tTs').value.trim(),note:$('#tNote').value.trim(),
  x:TAG.loc?TAG.loc.x:null,y:TAG.loc?TAG.loc.y:null};
 TAG.team=data.team;TAG.half=data.half;
 if(TAG.editId){const ex=m.events.find(e=>e.id===TAG.editId);if(ex)Object.assign(ex,data);TAG.editId=null;
  save();TAG.loc=null;render();toast('تم تعديل الحدث');return;}
 m.events.push(Object.assign({id:uid()},data));
 save();TAG.loc=null;render();toast('تم تسجيل: '+evLabel(TAG.type)+' د'+min);
};
window.evEdit=id=>{
 const m=curMatch();if(!m)return;
 const e=(m.events||[]).find(x=>x.id===id);if(!e)return;
 TAG.editId=id;TAG.type=e.type;
 const cat=evCat(e.type);TAG.cat=(cat&&EV[cat])?cat:(S.customEvents.some(c=>c.code===e.type)?'custom':TAG.cat);
 TAG.team=e.team;TAG.half=e.half;TAG.loc=e.x!=null?{x:e.x,y:e.y}:null;
 render();window.scrollTo(0,0);
};
window.delEvent=id=>{
 const m=curMatch();if(!m)return;
 m.events=(m.events||[]).filter(e=>e.id!==id);save();render();
};

window.evFilter=(k,v)=>{EVF[k]=v;render();};
