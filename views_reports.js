/* views: player analysis, opponent scouting, stats dashboard */
'use strict';
/* ---------- player analysis ---------- */
const CRIT=['التمركز Positioning','اتخاذ القرار Decision-making','التنفيذ الفني Technique','الانضباط التكتيكي','الحركة بدون كرة','المساهمة الدفاعية','المساهمة الهجومية','التواصل Communication','تنفيذ الدور Role'];
route('players',()=>{
 const m=curMatch();
 let h='<h1>تحليل اللاعبين الفردي <span class="en">Player analysis</span></h1>';
 h+=matchPicker('plMatch');
 if(!m){$('#app').innerHTML=h;return;}
 h+='<div class="card"><div class="row"><div><label>اللاعب</label><select id="plSel"><option value="">اختر لاعبًا…</option>'+S.squad.map(p=>'<option value="'+p.id+'">'+esc(p.number)+'. '+esc(p.name)+'</option>').join('')+'</select></div>';
 h+='<div style="flex:0;align-self:end"><button class="sm" onclick="plOpen()">فتح التقييم</button></div></div>';
 h+='<a class="btn ghost sm" style="margin-top:8px" href="#/compare">مقارنة لاعبين ←</a></div>';
 const evals=S.evals.filter(e=>e.matchId===m.id);
 h+='<div class="card"><h3 style="margin-top:0">التقييمات المحفوظة ('+evals.length+')</h3>';
 evals.forEach(ev=>{
  const avg=Math.round(CRIT.reduce((a,c,i)=>a+num(ev.ratings&&ev.ratings[i]),0)/CRIT.length*10)/10;
  h+='<div class="evItem row"><div><b>'+esc(playerName(ev.player))+'</b> · متوسط <b>'+avg+'</b>/١٠</div>';
  h+='<div class="row" style="flex:0"><button class="sm ghost" onclick="plEdit(\''+ev.id+'\')">فتح</button><button class="sm danger" onclick="plDel(\''+ev.id+'\')">حذف</button></div></div>';
 });
 if(!evals.length)h+='<div class="muted small">لا تقييمات بعد لهذه المباراة.</div>';
 h+='</div>';
 $('#app').innerHTML=h;
 bindMatchPicker('plMatch',()=>render());
});
window.plOpen=()=>{const pid=$('#plSel').value;if(!pid)return toast('اختر لاعبًا');
 const m=curMatch();const ex=S.evals.find(e=>e.matchId===m.id&&e.player===pid);
 plEdit(ex?ex.id:null,pid);};
window.plDel=id=>{if(!confirm('حذف التقييم؟'))return;S.evals=S.evals.filter(e=>e.id!==id);save();render();};
window.plEdit=(id,pid)=>{
 const m=curMatch();
 const ev=id?S.evals.find(e=>e.id===id):{matchId:m.id,player:pid||$('#plSel').value,ratings:{},plus:'',minus:'',comments:'',objectives:''};
 const pevs=(m.events||[]).filter(e=>e.player===ev.player);
 let h='<h1>تقييم: '+esc(playerName(ev.player))+'</h1>';
 h+='<div class="card"><h3 style="margin-top:0">أحداثه المرصودة في المباراة ('+pevs.length+')</h3>';
 pevs.slice(0,15).forEach(e=>{h+='<div class="evItem"><b>'+e.minute+'\'</b> '+esc(evLabel(e.type))+(e.outcome?' · '+esc(e.outcome):'')+(e.ts?' · ▶'+esc(e.ts):'')+'</div>';});
 if(!pevs.length)h+='<div class="muted small">لا أحداث مرصودة لهذا اللاعب — التقييم أدناه يدوي بالكامل.</div>';
 h+='</div><div class="card"><h3 style="margin-top:0">التقييم (١-١٠)</h3>';
 CRIT.forEach((c,i)=>{
  const v=ev.ratings[i]!=null?ev.ratings[i]:5;
  h+='<label>'+c+' — <b id="plRv'+i+'">'+v+'</b></label><input type="range" min="1" max="10" value="'+v+'" id="plR'+i+'" oninput="$(\'#plRv'+i+'\').textContent=this.value">';
 });
 h+='<div class="grid c2"><div><label>أفعال إيجابية</label><textarea id="plPlus">'+esc(ev.plus)+'</textarea></div>';
 h+='<div><label>أفعال سلبية</label><textarea id="plMinus">'+esc(ev.minus)+'</textarea></div></div>';
 h+='<label>تعليق المحلل</label><textarea id="plCom">'+esc(ev.comments)+'</textarea>';
 h+='<label>أهداف التطوير الفردية</label><textarea id="plObj">'+esc(ev.objectives)+'</textarea>';
 h+='<div class="row" style="margin-top:10px"><button onclick="plSave(\''+(id||'')+'\',\''+ev.player+'\')">حفظ التقييم</button><a class="btn ghost" href="#/players">رجوع</a></div></div>';
 $('#app').innerHTML=h;
};
window.plSave=(id,pid)=>{
 const ratings={};CRIT.forEach((c,i)=>ratings[i]=Number($('#plR'+i).value));
 const data={matchId:curMatch().id,player:pid,ratings:ratings,plus:$('#plPlus').value,minus:$('#plMinus').value,comments:$('#plCom').value,objectives:$('#plObj').value};
 if(id)Object.assign(S.evals.find(e=>e.id===id),data);
 else S.evals.push(Object.assign({id:uid()},data));
 save();toast('حُفظ التقييم');nav('#/players');
};
let heatTeam='us';
window.stHeatTeam=t=>{heatTeam=t;render();};
let shotTeam='all',shotHalf=0;
window.stShotTeam=t=>{shotTeam=t;render();};
window.stShotHalf=t=>{shotHalf=t;render();};
/* ---------- opponent analysis ---------- */
route('opponent',()=>{
 const m=curMatch();
 let h='<h1>تحليل الخصم <span class="en">Opponent scouting</span></h1>';
 h+=matchPicker('opMatch');
 if(!m){$('#app').innerHTML=h;return;}
 m.opp=m.opp||{};
 const o=m.opp;
 const fld=(id,label)=>'<label>'+label+'</label><textarea id="'+id+'">'+esc(o[id]||'')+'</textarea>';
 h+='<div class="card"><h3 style="margin-top:0">ملف الخصم: '+esc(m.opponent)+'</h3>';
 h+='<div class="grid c2"><div>'+fld('op_form','التشكيلات المستخدمة')+'</div><div>'+fld('op_style','أسلوب اللعب')+'</div></div>';
 h+='<div class="grid c2"><div>'+fld('op_build','بناء اللعب')+'</div><div>'+fld('op_press','سلوك الضغط')+'</div></div>';
 h+='<div class="grid c2"><div>'+fld('op_def','التنظيم الدفاعي')+'</div><div>'+fld('op_att','الأنماط الهجومية')+'</div></div>';
 h+='<div class="grid c2"><div>'+fld('op_key','اللاعبون المؤثرون')+'</div><div>'+fld('op_set','الكرات الثابتة')+'</div></div>';
 h+='<div class="grid c2"><div>'+fld('op_str','نقاط القوة')+'</div><div>'+fld('op_weak','نقاط الضعف')+'</div></div>';
 h+=fld('op_changes','التغييرات التكتيكية أثناء المباراة');
 h+=fld('op_rec','توصيات عملية للمباراة القادمة');
 h+='<button style="margin-top:10px" onclick="opSave()">حفظ ملف الخصم</button></div>';
 const evs=(m.events||[]).filter(e=>e.team==='them');
 if(evs.length){h+='<div class="card"><h3 style="margin-top:0">أحداث الخصم المرصودة ('+evs.length+')</h3>';
  evs.slice(0,20).forEach(e=>{h+='<div class="evItem"><b>'+e.minute+'\'</b> '+esc(evLabel(e.type))+(e.outcome?' · '+esc(e.outcome):'')+(e.note?' · '+esc(e.note):'')+'</div>';});h+='</div>';}
 $('#app').innerHTML=h;
 bindMatchPicker('opMatch',()=>render());
});
window.opSave=()=>{
 const m=curMatch();m.opp=m.opp||{};
 ['op_form','op_style','op_build','op_press','op_def','op_att','op_key','op_set','op_str','op_weak','op_changes','op_rec'].forEach(id=>m.opp[id]=$('#'+id).value);
 save();toast('حُفظ ملف الخصم');
};
/* ---------- stats dashboard ---------- */
route('stats',()=>{
 const m=curMatch();
 let h='<h1>لوحة الإحصائيات <span class="en">Statistics dashboard</span></h1>';
 h+=matchPicker('stMatch');
 if(!m){$('#app').innerHTML=h;return;}
 const st=calcStats(m);
 if(!(m.events||[]).length){h+='<div class="honesty">لا أحداث مرصودة لهذه المباراة — لا توجد إحصائيات لعرضها. التطبيق لا يولّد أرقامًا من لا شيء. ارصد الأحداث أولًا.</div>';$('#app').innerHTML=h;bindMatchPicker('stMatch',()=>render());return;}
 h+='<div class="honesty">كل الأرقام هنا محسوبة من الأحداث المرصودة يدويًا ('+st.eventCount[0]+' حدث لنا / '+st.eventCount[1]+' للخصم).'+(m.manualStats&&m.manualStats.poss!=null?' الاستحواذ المدخل يدويًا: '+m.manualStats.poss+'%.':'')+'</div>';
 const row=(k,a,b)=>'<tr><td>'+k+'</td><td>'+a+'</td><td>'+b+'</td></tr>';
 h+='<div class="card"><h3 style="margin-top:0">مقارنة الفريقين</h3><div class="row" style="margin-bottom:6px"><div class="small" style="text-align:center;color:var(--accent2)">نحن</div><div style="flex:2"></div><div class="small" style="text-align:center;color:var(--muted)">الخصم</div></div>';
 h+='<table><tr><th>البند</th><th>نحن</th><th>الخصم</th></tr>';
 h+=row('الأهداف',st.goals[0],st.goals[1])+row('التسديدات',st.shots[0],st.shots[1])+row('على المرمى',st.shotsOn[0],st.shotsOn[1]);
 h+=row('الاستحواذ (من الأحداث)',st.possession?st.possession[0]+'%':'—',st.possession?st.possession[1]+'%':'—');
 h+=row('التمريرات',st.passTotal[0],st.passTotal[1])+row('دقة التمرير',st.passPct[0],st.passPct[1]);
 h+=row('تمريرات مفتاحية',st.keypass[0],st.keypass[1])+row('مراوغات',st.dribbles[0],st.dribbles[1])+row('عرضيات',st.crosses[0],st.crosses[1]);
 h+=row('التحامات',st.tackles[0],st.tackles[1])+row('اعتراضات',st.intercepts[0],st.intercepts[1])+row('استرجاع',st.recoveries[0],st.recoveries[1]);
 h+=row('مخالفات',st.fouls[0],st.fouls[1])+row('ركنيات',st.corners[0],st.corners[1])+row('أخطاء دفاعية',st.defErrors[0],st.defErrors[1]);
 h+='</table></div>';
 h+='<div class="card"><h3 style="margin-top:0">المقارنة البيانية</h3><canvas id="stBars" style="width:100%;height:190px"></canvas></div>';
 const plStat={};
 (m.events||[]).filter(e=>e.player&&e.team==='us').forEach(e=>{const p=plStat[e.player]=plStat[e.player]||{n:0,goals:0,keypass:0,pok:0,pbad:0};p.n++;if(e.type==='goal')p.goals++;if(e.type==='keypass')p.keypass++;if(e.type==='pass_ok'||e.type==='pass_short'||e.type==='pass_long')p.pok++;if(e.type==='pass_bad')p.pbad++;});
 const plRows=Object.entries(plStat).sort((a,b)=>b[1].n-a[1].n);
 if(plRows.length){
  h+='<div class="card"><h3 style="margin-top:0">إحصائيات اللاعبين (من الأحداث)</h3><table><tr><th>اللاعب</th><th>أحداث</th><th>أهداف</th><th>ت.مفتاحية</th><th>دقة التمرير</th></tr>';
  plRows.forEach(p=>{const pt=p[1].pok+p[1].pbad;h+='<tr><td>'+esc(playerName(p[0]))+'</td><td>'+num(p[1].n)+'</td><td>'+p[1].goals+'</td><td>'+p[1].keypass+'</td><td>'+(pt?p[1].pok+'/'+pt+' ('+Math.round(p[1].pok/pt*100)+'%)':'—')+'</td></tr>';});
  h+='</table></div>';
 }
 // player-of-match heuristic (transparent weights, recorded events only)
 const PW={goal:3,keypass:2,through:1.5,shot_on:1,shot:0.5,dribble:1,cross:0.5,counter:1,third_entry:0.5,box_entry:0.5,corner:0.3,freekick:0.3,throwin:0.2,tackle:1,intercept:1,recovery:1,block:1,clearance:0.5,press:0.5,pass_ok:0.5,pass_short:0.5,pass_long:0.5,switch:1,retention:0.5,def_error:-1,foul:-0.5,pass_bad:-0.5,ball_loss:-0.5};
 const sc={};
 (m.events||[]).filter(e=>e.player&&e.team==='us').forEach(e=>{sc[e.player]=+((sc[e.player]||0)+(PW[e.type]!=null?PW[e.type]:0)).toFixed(2);});
 const scRows=Object.entries(sc).sort((a,b)=>b[1]-a[1]);
 if(scRows.length&&scRows[0][1]>0){
  h+='<div class="card"><h3 style="margin-top:0">أفضل لاعب — ترشيح آلي مبسّط</h3>';
  h+='<div style="font-size:1.2em;color:var(--accent2);margin-bottom:6px">'+esc(playerName(scRows[0][0]))+' — '+scRows[0][1]+' نقطة</div>';
  if(scRows.length>1)h+='<div class="small muted">التالي: '+scRows.slice(1,4).map(p=>esc(playerName(p[0]))+' ('+p[1]+')').join(' · ')+'</div>';
  h+='<div class="honesty" style="margin-top:8px">هذا ترشيح آلي بسيط من أحداثك المرصودة فقط، وليس حكمًا نهائيًا: هدف=٣ · تمريرة مفتاحية=٢ · تسديدة على المرمى=١ · التحام/اعتراض/استرجاع/بلوك=١ · تمريرة ناجحة=٠٫٥ · خطأ دفاعي=−١ · مخالفة/تمريرة خاطئة/فقدان=−٠٫٥. لاعب بلا أحداث مرصودة لا يظهر هنا — هذا لا يعني أنه لعب سيئًا.</div></div>';
 }
 h+='<div class="card"><h3 style="margin-top:0">الخريطة الحرارية</h3>';
 h+='<div class="row" style="margin-bottom:8px">'+[['us','نحن'],['them','الخصم'],['all','الكل']].map(t=>'<button class="sm '+(heatTeam===t[0]?'':'ghost')+'" onclick="stHeatTeam(\''+t[0]+'\')">'+t[1]+'</button>').join('')+'</div>';
 const pts=(m.events||[]).filter(e=>e.x!=null&&(heatTeam==='all'||e.team===heatTeam));
 h+=pts.length>=5?'<canvas id="stHeat" class="pitch"></canvas><div class="small muted">'+(heatTeam==='us'?'أحداث فريقنا':heatTeam==='them'?'أحداث الخصم':'كل الأحداث')+' — '+pts.length+' نقطة.</div>':'<div class="muted small">تحتاج ٥ أحداث على الأقل بمواقع مسجلة على الملعب لهذا الاختيار — الموجود: '+pts.length+'.</div>';
 h+='</div>';
 const evs=matchEvents(m);
 if(evs.length){h+='<div class="card"><h3 style="margin-top:0">الخط الزمني للأحداث</h3>';
  const h1=evs.filter(e=>e.half===1).length,h2=evs.filter(e=>e.half===2).length;
  h+='<div class="small">الشوط الأول: '+num(h1)+' حدثًا</div><div class="bar"><i style="width:'+pct2(h1,h1+h2)+'%"></i></div>';
  h+='<div class="small">الشوط الثاني: '+num(h2)+' حدثًا</div><div class="bar"><i style="width:'+pct2(h2,h1+h2)+'%"></i></div></div>';}
 // half-by-half comparison (from recorded events only)
 const stH1=calcStats({events:(m.events||[]).filter(e=>e.half===1)});
 const stH2=calcStats({events:(m.events||[]).filter(e=>e.half===2)});
 if((m.events||[]).length){
  h+='<div class="card"><h3 style="margin-top:0">تفصيل الأشواط</h3><table><tr><th>البند</th><th>ش1 نحن</th><th>ش1 الخصم</th><th>ش2 نحن</th><th>ش2 الخصم</th></tr>';
  h+='<tr><td>الأهداف</td><td>'+stH1.goals[0]+'</td><td>'+stH1.goals[1]+'</td><td>'+stH2.goals[0]+'</td><td>'+stH2.goals[1]+'</td></tr>';
  h+='<tr><td>التسديدات</td><td>'+stH1.shots[0]+'</td><td>'+stH1.shots[1]+'</td><td>'+stH2.shots[0]+'</td><td>'+stH2.shots[1]+'</td></tr>';
  h+='<tr><td>التمريرات</td><td>'+stH1.passTotal[0]+'</td><td>'+stH1.passTotal[1]+'</td><td>'+stH2.passTotal[0]+'</td><td>'+stH2.passTotal[1]+'</td></tr>';
  h+='<tr><td>دقة التمرير</td><td>'+stH1.passPct[0]+'</td><td>'+stH1.passPct[1]+'</td><td>'+stH2.passPct[0]+'</td><td>'+stH2.passPct[1]+'</td></tr>';
  h+='<tr><td>الاستحواذ %</td><td>'+(stH1.possession?stH1.possession[0]:'—')+'</td><td>'+(stH1.possession?stH1.possession[1]:'—')+'</td><td>'+(stH2.possession?stH2.possession[0]:'—')+'</td><td>'+(stH2.possession?stH2.possession[1]:'—')+'</td></tr>';
  h+='<tr><td>ركنيات</td><td>'+stH1.corners[0]+'</td><td>'+stH1.corners[1]+'</td><td>'+stH2.corners[0]+'</td><td>'+stH2.corners[1]+'</td></tr></table></div>';
 }
 const shots=(m.events||[]).filter(e=>e.x!=null&&(e.type==='goal'||e.type==='shot'||e.type==='shot_on')&&(shotTeam==='all'||e.team===shotTeam)&&(shotHalf===0||e.half===shotHalf));
 h+='<div class="card"><h3 style="margin-top:0">خريطة التسديدات ('+shots.length+')</h3>';
 h+='<div class="row" style="margin-bottom:8px">'+[['all','الكل'],['us','نحن'],['them','الخصم']].map(t=>'<button class="sm '+(shotTeam===t[0]?'':'ghost')+'" onclick="stShotTeam(\''+t[0]+'\')">'+t[1]+'</button>').join('')+[['0','الكل'],['1','ش1'],['2','ش2']].map(t=>'<button class="sm '+(shotHalf===Number(t[0])?'':'ghost')+'" onclick="stShotHalf('+t[0]+')">'+t[1]+'</button>').join('')+'</div>';
 h+=shots.length?'<canvas id="stShots" class="pitch"></canvas><div class="small muted">نحن: كهرمان · الخصم: رمادي · ★ = هدف · ممتلئ = على المرمى · فارغ = خارج المرمى</div>':'<div class="muted small">لا تسديدات بمواقع مسجلة بعد — سجّل موقع التسديدة على الملعب أثناء الرصد لتظهر هنا.</div>';
 h+='</div>';
 h+='<div class="card"><button class="ghost" onclick="exportCSV()">تصدير أحداث المباراة (CSV)</button></div>';
 $('#app').innerHTML=h;
 bindMatchPicker('stMatch',()=>render());
 barChart($('#stBars'),[
  {k:'أهداف',v1:st.goals[0],v2:st.goals[1]},{k:'تسديدات',v1:st.shots[0],v2:st.shots[1]},
  {k:'تمريرات',v1:st.passTotal[0],v2:st.passTotal[1]},{k:'التحامات',v1:st.tackles[0],v2:st.tackles[1]},
  {k:'ركنيات',v1:st.corners[0],v2:st.corners[1]}],['#e5484d','#8a8577']);
 if(pts.length>=5)heatmap($('#stHeat'),pts);
 if(shots.length){const cv=$('#stShots');mkPitch(cv,(ctx,w,h2)=>{const g=drawPitch(ctx,w,h2,{});
  shots.forEach(e=>{const on=e.type!=='shot';drawPlayerDot(ctx,g,e.x,e.y,e.team==='us'?'#f0a500':'#8a8577',e.type==='goal'?'\u2605':(on?'\u25CF':'\u25CB'));});});}
});
function pct2(a,b){return b?Math.round(a/b*100):0;}

window.exportCSV=()=>{
 const m=curMatch();if(!m)return toast('لا مباراة محددة');
 const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 const rows=[['half','minute','team','type','label','player','pass_to','outcome','x','y','video_ts','note'].join(',')];
 matchEvents(m).forEach(e=>rows.push([e.half,e.minute,e.team,e.type,q(evLabel(e.type)),q(e.player?playerName(e.player):''),q(e.passTo?playerName(e.passTo):''),q(e.outcome||''),e.x==null?'':e.x,e.y==null?'':e.y,q(e.ts||''),q(e.note||'')].join(',')));
 const blob=new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='match-events.csv';a.click();toast('تم تصدير CSV');
};
/* ---------- player comparison ---------- */
let cmpA='',cmpB='';
window.cmpSet=(w,v)=>{if(w==='a')cmpA=v;else cmpB=v;render();};
route('compare',()=>{
 const m=curMatch();
 let h='<h1>مقارنة لاعبين <span class="en">Player comparison</span></h1>';
 h+=matchPicker('cmpMatch');
 if(!m){$('#app').innerHTML=h;return;}
 const opts=v=>S.squad.map(p=>'<option value="'+p.id+'"'+(p.id===v?' selected':'')+'>'+esc(p.number)+'. '+esc(p.name)+'</option>').join('');
 h+='<div class="card"><div class="row"><div><label>اللاعب الأول</label><select id="cmpA" onchange="cmpSet(\'a\',this.value)"><option value="">اختر…</option>'+opts(cmpA)+'</select></div>';
 h+='<div><label>اللاعب الثاني</label><select id="cmpB" onchange="cmpSet(\'b\',this.value)"><option value="">اختر…</option>'+opts(cmpB)+'</select></div></div></div>';
 if(cmpA&&cmpB&&cmpA!==cmpB){
  const evs=m.events||[];
  const cnt=(pid,code)=>evs.filter(e=>e.player===pid&&e.type===code).length;
  const pcnt=(pid,codes)=>evs.filter(e=>e.player===pid&&codes.includes(e.type)).length;
  const passOk=p=>pcnt(p,['pass_ok','pass_short','pass_long']),passBad=p=>cnt(p,'pass_bad');
  const rows=[
   ['الأهداف',p=>cnt(p,'goal')],
   ['التسديدات',p=>pcnt(p,['shot','shot_on','goal'])],
   ['على المرمى',p=>pcnt(p,['shot_on','goal'])],
   ['تمريرات ناجحة',passOk],
   ['تمريرات خاطئة',passBad],
   ['دقة التمرير %',p=>pct(passOk(p),passOk(p)+passBad(p))],
   ['تمريرات حاسمة',p=>cnt(p,'keypass')],
   ['مراوغات ناجحة',p=>cnt(p,'dribble')],
   ['عرضيات',p=>cnt(p,'cross')],
   ['التحامات',p=>cnt(p,'tackle')],
   ['اعتراضات',p=>cnt(p,'intercept')],
   ['استرجاع الكرة',p=>cnt(p,'recovery')],
   ['أخطاء مرتكبة',p=>cnt(p,'foul')],
   ['فقدان الكرة',p=>cnt(p,'ball_loss')]
  ];
  h+='<div class="card"><h3 style="margin-top:0">من الأحداث المرصودة يدويًا</h3>';
  h+='<table><tr><th>البند</th><th>'+esc(playerName(cmpA))+'</th><th>'+esc(playerName(cmpB))+'</th></tr>';
  rows.forEach(r=>{h+='<tr><td>'+r[0]+'</td><td>'+r[1](cmpA)+'</td><td>'+r[1](cmpB)+'</td></tr>';});
  h+='</table></div>';
  const ea=S.evals.find(e=>e.matchId===m.id&&e.player===cmpA),eb=S.evals.find(e=>e.matchId===m.id&&e.player===cmpB);
  if(ea||eb){
   const avg=e=>e?Math.round(CRIT.reduce((a,c,i)=>a+num(e.ratings&&e.ratings[i]),0)/CRIT.length*10)/10:null;
   h+='<div class="card"><h3 style="margin-top:0">التقييم اليدوي</h3><table><tr><th>البند</th><th>'+esc(playerName(cmpA))+'</th><th>'+esc(playerName(cmpB))+'</th></tr>';
   h+='<tr><td>متوسط التقييم</td><td>'+(avg(ea)!=null?avg(ea)+'/١٠':'—')+'</td><td>'+(avg(eb)!=null?avg(eb)+'/١٠':'—')+'</td></tr></table></div>';
  }
 } else if(cmpA&&cmpA===cmpB) h+='<div class="card"><div class="muted">اختر لاعبين مختلفين للمقارنة.</div></div>';
 else h+='<div class="card"><div class="muted small">اختر لاعبين من القائمة لمقارنة أرقامهما المرصودة في المباراة الحالية.</div></div>';
 $('#app').innerHTML=h;
 bindMatchPicker('cmpMatch',()=>render());
});
