/* views: tactical board, local analyst, match report, education, settings */
'use strict';
/* ---------- tactical board ---------- */
let BD={tokens:[],lines:[],tool:'move',pen:null,half:false,drag:-1};
route('board',()=>{
 let h='<h1>السبورة التكتيكية <span class="en">Tactical board</span></h1>';
 h+='<div class="card"><div class="pillbar">';
 [['move','تحريك'],['pass','تمريرة —'],['run','حركة ⤍'],['def','دفاع ┄'],['cone','مخروط'],['goalc','مرمى'],['ball','كرة'],['zone','مساحة'],['erase','مسح']].forEach(t=>{
  h+='<button class="ghost'+(BD.tool===t[0]?' on':'')+'" onclick="bdTool(\''+t[0]+'\')">'+t[1]+'</button>';});
 h+='</div>';
 h+='<div class="row"><button class="ghost sm" onclick="bdAdd(\'us\')">+ لاعبنا</button><button class="ghost sm" onclick="bdAdd(\'them\')">+ خصم</button><button class="ghost sm" onclick="bdHalf()">'+( BD.half?'ملعب كامل':'نصف ملعب')+'</button><button class="ghost sm" onclick="BD.lines=[];BD.tokens=[];render()">تفريغ</button></div>';
 h+='<div class="muted small">تحريك: اسحب. تمريرة/حركة/دفاع: اضغط واسحب من نقطة لنقطة. مساحة: اضغط لرسم مربع. مسح: اضغط على عنصر.</div>';
 h+='<canvas id="bdCv" class="pitch" style="margin-top:8px"></canvas>';
 h+='<div class="row" style="margin-top:8px"><div><label>اسم الحفظ</label><input id="bdName" placeholder="سيناريو ١"></div>';
 h+='<div style="flex:0;align-self:end"><button onclick="bdSave()">حفظ</button></div><div style="flex:0;align-self:end"><button class="ghost" onclick="bdExport()">PNG</button></div></div></div>';
 h+='<div class="card"><h3 style="margin-top:0">محفوظة ('+S.diagrams.filter(d=>d.kind==='board').length+')</h3>';
 S.diagrams.filter(d=>d.kind==='board').forEach(d=>{
  h+='<div class="evItem row"><div><b>'+esc(d.name)+'</b></div><div class="row" style="flex:0"><button class="sm ghost" onclick="bdLoad(\''+d.id+'\')">فتح</button><button class="sm danger" onclick="delDiagram(\''+d.id+'\');render()">حذف</button></div></div>';});
 h+='<div class="muted small">التحريك المتسلسل (Animation) غير متاح في هذه النسخة — الحفظ والتصدير كصور ثابتة فقط.</div></div>';
 $('#app').innerHTML=h;
 bdDraw();
});
window.bdTool=t=>{BD.tool=t;BD.pen=null;render();};
window.bdHalf=()=>{BD.half=!BD.half;render();};
window.bdAdd=side=>{
 const n=BD.tokens.filter(t=>t.kind===(side==='us'?'us':'them')).length+1;
 BD.tokens.push({kind:side,x:side==='us'?35+Math.random()*10:60+Math.random()*10,y:20+Math.random()*60,num:side==='us'?String(n):'',label:side==='us'?'':'X'});
 render();
};
function bdDraw(){
 const cv=$('#bdCv');if(!cv)return;
 function draw(ctx,w,h){
  let g;
  if(BD.half){ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.translate(-w,0);
   g=drawPitch(ctx,w*2,h,{});}
  else g=drawPitch(ctx,w,h,{});
  BD.lines.forEach(l=>{
   ctx.strokeStyle=l.kind==='pass'?'#f0a500':(l.kind==='run'?'#e5484d':'#cfd6e4');
   ctx.lineWidth=3;ctx.setLineDash(l.kind==='run'?[10,7]:(l.kind==='def'?[3,5]:[]));
   ctx.beginPath();ctx.moveTo(g.X(l.x1),g.Y(l.y1));ctx.lineTo(g.X(l.x2),g.Y(l.y2));ctx.stroke();ctx.setLineDash([]);
   const ang=Math.atan2(g.Y(l.y2)-g.Y(l.y1),g.X(l.x2)-g.X(l.x1));
   ctx.beginPath();ctx.moveTo(g.X(l.x2),g.Y(l.y2));
   ctx.lineTo(g.X(l.x2)-12*Math.cos(ang-.4),g.Y(l.y2)-12*Math.sin(ang-.4));
   ctx.lineTo(g.X(l.x2)-12*Math.cos(ang+.4),g.Y(l.y2)-12*Math.sin(ang+.4));
   ctx.closePath();ctx.fillStyle=ctx.strokeStyle;ctx.fill();
  });
  BD.tokens.forEach(t=>{
   if(t.kind==='cone'){ctx.fillStyle='#f0a500';ctx.beginPath();ctx.moveTo(g.X(t.x),g.Y(t.y)-9);ctx.lineTo(g.X(t.x)+9,g.Y(t.y)+8);ctx.lineTo(g.X(t.x)-9,g.Y(t.y)+8);ctx.fill();}
   else if(t.kind==='goalc'){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(g.X(t.x)-18,g.Y(t.y)-12,36,24);}
   else if(t.kind==='ball'){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(g.X(t.x),g.Y(t.y),7,0,7);ctx.fill();ctx.strokeStyle='#000';ctx.stroke();}
   else if(t.kind==='zone'){ctx.globalAlpha=.2;ctx.fillStyle='#f0a500';ctx.fillRect(g.X(t.x)-g.iw*0.1,g.Y(t.y)-g.ih*0.1,g.iw*0.2,g.ih*0.2);ctx.globalAlpha=1;}
   else drawPlayerDot(ctx,g,t.x,t.y,t.kind==='us'?'#e5484d':'#3a3f49',t.num||'',null);
  });
  if(BD.half)ctx.restore();
 }
 mkPitch(cv,draw,(p0,act)=>{
  const p=BD.half?{x:50+p0.x/2,y:p0.y}:p0;
  if(act==='down'){
   if(BD.tool==='erase'){
    const ti=BD.tokens.findIndex(t=>Math.hypot(t.x-p.x,t.y-p.y)<6);
    if(ti>=0){BD.tokens.splice(ti,1);red();return;}
    const li=BD.lines.findIndex(l=>Math.min(l.x1,l.x2)-4<p.x&&p.x<Math.max(l.x1,l.x2)+4&&Math.min(l.y1,l.y2)-4<p.y&&p.y<Math.max(l.y1,l.y2)+4);
    if(li>=0)BD.lines.splice(li,1);red();return;
   }
   if(BD.tool==='move'){BD.drag=BD.tokens.findIndex(t=>Math.hypot(t.x-p.x,t.y-p.y)<6);return;}
   if(['pass','run','def'].includes(BD.tool)){BD.pen={x1:p.x,y1:p.y};return;}
   if(BD.tool==='cone'){BD.tokens.push({kind:'cone',x:p.x,y:p.y});red();}
   if(BD.tool==='goalc'){BD.tokens.push({kind:'goalc',x:p.x,y:p.y});red();}
   if(BD.tool==='ball'){BD.tokens.push({kind:'ball',x:p.x,y:p.y});red();}
   if(BD.tool==='zone'){BD.tokens.push({kind:'zone',x:p.x,y:p.y});red();}
  }
  else if(act==='move'&&BD.drag>=0){BD.tokens[BD.drag].x=+Math.max(2,Math.min(98,p.x)).toFixed(1);BD.tokens[BD.drag].y=+Math.max(2,Math.min(98,p.y)).toFixed(1);red();}
  else if(act==='up'){if(BD.pen){BD.lines.push({kind:BD.tool,x1:BD.pen.x1,y1:BD.pen.y1,x2:+p.x.toFixed(1),y2:+p.y.toFixed(1)});BD.pen=null;red();}BD.drag=-1;}
 });
 function red(){const ctx=cv.getContext('2d');draw(ctx,cv.width/2,cv.height/2);}
}
window.bdSave=()=>{
 const name=$('#bdName').value.trim()||'سبورة';
 S.diagrams.push({id:uid(),kind:'board',matchId:S.ui.currentMatch,name:name,tokens:JSON.parse(JSON.stringify(BD.tokens)),lines:JSON.parse(JSON.stringify(BD.lines))});
 save();toast('حُفظ الرسم');render();
};
window.bdLoad=id=>{const d=S.diagrams.find(x=>x.id===id);if(!d)return;BD.tokens=d.tokens||[];BD.lines=d.lines||[];render();};
window.bdExport=()=>{const a=document.createElement('a');a.download='board.png';a.href=$('#bdCv').toDataURL('image/png');a.click();toast('تم التصدير');};
/* ---------- local analyst ---------- */
route('analyst',()=>{
 const m=curMatch();
 let h='<h1>المحلل المحلي <span class="en">Local analyst</span></h1>';
 h+='<div class="honesty">محلل قواعد يعمل على جهازك — لا يستخدم ذكاءً اصطناعيًا خارجيًا ولا يخترع بيانات. كل استنتاج مرفق بالدليل المرصود الذي بُني عليه.</div>';
 h+=matchPicker('anMatch');
 if(!m){$('#app').innerHTML=h;return;}
 const st=calcStats(m);const evs=m.events||[];
 h+='<div class="card">';
 if(!evs.length){h+='<div class="muted">لا توجد بيانات مرصودة — لا يمكن إصدار أي ملخص. ارصد الأحداث أولًا.</div>';h+='</div>';$('#app').innerHTML=h;bindMatchPicker('anMatch',()=>render());return;}
 const src=t=>'<div class="srcNote">الدليل: '+t+'</div>';
 h+='<h2 style="margin-top:0">ملخص الأداء</h2>';
 const res=m.scoreUs!=null?(m.scoreUs>m.scoreThem?'فوز':(m.scoreUs<m.scoreThem?'خسارة':'تعادل')):'بدون نتيجة مسجلة';
 h+='<p>المباراة ضد <b>'+esc(m.opponent)+'</b> انتهت بـ'+res+' ('+(m.scoreUs!=null?m.scoreUs:'—')+'-'+(m.scoreThem!=null?m.scoreThem:'—')+'). رُصد '+evs.length+' حدثًا: '+st.eventCount[0]+' لفريقنا و'+st.eventCount[1]+' للخصم.</p>';
 h+='<p>التسديد: '+st.shots[0]+' تسديدة ('+st.shotsOn[0]+' على المرمى)'+(st.shots[0]?' — نسبة التحويل '+pct(st.goals[0],st.shots[0]):'')+'.</p>'+src(st.shots[0]+' تسديدة و'+st.goals[0]+' هدفًا مرصودة في سجل الأحداث');
 if(st.passTotal[0]>0){h+='<p>التمرير: '+st.passTotal[0]+' تمريرة مرصودة بدقة '+st.passPct[0]+'.</p>'+src(st.passOk[0]+' ناجحة مقابل '+st.passBad[0]+' خاطئة');}
 if(st.possession)h+='<p>الاستحواذ التقريبي من الأحداث: '+st.possession[0]+'٪ لنا.</p>';
 h+='<h2>مشاكل متكررة</h2>';
 let issues=0;
 if(st.defErrors[0]>=2){issues++;h+='<p>⚠ أخطاء دفاعية متكررة ('+st.defErrors[0]+') — راجع التمركز والتغطية في الحصة القادمة.</p>'+src(st.defErrors[0]+' حدث «خطأ دفاعي» مرصود');}
 if(st.ballLoss[0]>=5){issues++;h+='<p>⚠ فقدان كرة مرتفع ('+st.ballLoss[0]+' مرات) — ركز على جودة أول لمسة وخيارات التمرير.</p>'+src(st.ballLoss[0]+' حدث «فقدان كرة»');}
 if(st.fouls[0]>=8){issues++;h+='<p>⚠ مخالفات كثيرة ('+st.fouls[0]+') — خطر بطاقات وكرات ثابتة للخصم.</p>'+src(st.fouls[0]+' مخالفة مرصودة');}
 if(st.passTotal[0]>10&&st.passBad[0]/st.passTotal[0]>0.3){issues++;h+='<p>⚠ دقة تمرير تحت ٧٠٪ — تدريب على التمرير تحت الضغط.</p>'+src('دقة التمرير المحسوبة '+st.passPct[0]);}
 if(!issues)h+='<p class="muted">لا أنماط سلبية واضحة من البيانات المرصودة حتى الآن — كلما رصدت أكثر، كشف المحلل أكثر.</p>';
 h+='<h2>نقاط قوة</h2>';
 let pos=0;
 if(st.counters[0]>=2){pos++;h+='<p>✔ مرتدات فعالة ('+st.counters[0]+') — استثمرها بخطط ثابتة للتحول.</p>'+src(st.counters[0]+' هجمة مرتدة مرصودة');}
 if(st.recoveries[0]>=5){pos++;h+='<p>✔ استرجاع جيد للكرة ('+st.recoveries[0]+') — ضغط الفريق يعمل.</p>'+src(st.recoveries[0]+' استرجاعًا مرصودًا');}
 if(st.keypass[0]>=2){pos++;h+='<p>✔ صناعة لعب حاضرة ('+st.keypass[0]+' تمريرات مفتاحية).</p>'+src(st.keypass[0]+' تمريرة مفتاحية مرصودة');}
 if(!pos)h+='<p class="muted">لا نقاط قوة موثقة بعد — واصل الرصد.</p>';
 h+='<h2>أهداف تدريبية مقترحة</h2><ul>';
 if(st.defErrors[0]>=2)h+='<li>تدريب على التغطية والتوازن الدفاعي (مرتبط بالأخطاء المرصودة).</li>';
 if(st.ballLoss[0]>=5)h+='<li>تدريب استلام وتمرير تحت ضغط (Rondo) مرتين هذا الأسبوع.</li>';
 if(st.shots[0]>0&&st.shotsOn[0]/st.shots[0]<0.4)h+='<li>تدريب إنهاء من مواقع حقيقية — نسبة التسديد على المرمى '+pct(st.shotsOn[0],st.shots[0])+'.</li>';
 if(st.corners[1]>st.corners[0]+2)h+='<li>مراجعة الدفاع في الركنيات — الخصم حصل على '+st.corners[1]+' ركنية مقابل '+st.corners[0]+' لنا.</li>';
 h+='<li>واصل رصد الأحداث بدقة — جودة التحليل تساوي جودة الرصد.</li></ul>';
 h+='</div>';
 $('#app').innerHTML=h;
 bindMatchPicker('anMatch',()=>render());
});
/* ---------- report ---------- */
route('report',id=>{
 const m=getMatch(id)||curMatch();if(!m)return nav('#/matches');
 const st=calcStats(m);const o=m.opp||{};const ph=m.phases||{};
 let h='<div class="row noprint" style="margin-bottom:10px"><button onclick="window.print()">طباعة / حفظ PDF</button><a class="btn ghost" href="#/match/'+m.id+'">رجوع</a></div>';
 h+='<h1>تقرير ما بعد المباراة <span class="en">Post-match report</span></h1>';
 h+='<div class="card"><h2 style="margin-top:0">بيانات المباراة</h2>';
 h+='<table><tr><th>البند</th><th>القيمة</th></tr>';
 [['العنوان',m.title],['التاريخ',m.date],['البطولة',m.competition],['الخصم',m.opponent],['الملعب',m.venue],['الموقع',m.homeaway==='home'?'أرضنا':'خارج'],['الفئة',m.category],['التشكيل',m.formation],['النتيجة',(m.scoreUs!=null?m.scoreUs+' - '+m.scoreThem:'—')],['المدرب',m.coach],['المحلل',m.analyst]].forEach(r=>{if(r[1])h+='<tr><td>'+r[0]+'</td><td>'+esc(r[1])+'</td></tr>';});
 h+='</table>';
 if(m.lineup&&m.lineup.length)h+='<p class="small"><b>التشكيلة:</b> '+m.lineup.map(playerName).join('، ')+'</p>';
 if(m.subs&&m.subs.length)h+='<p class="small"><b>البدلاء:</b> '+m.subs.map(playerName).join('، ')+'</p>';
 if(m.notes)h+='<p class="small"><b>ملاحظات:</b> '+esc(m.notes)+'</p></div>';
 if((m.events||[]).length){
  h+='<div class="card"><h2 style="margin-top:0">إحصائيات الفريق</h2><table><tr><th>البند</th><th>نحن</th><th>الخصم</th></tr>';
  const row=(k,a,b)=>'<tr><td>'+k+'</td><td>'+a+'</td><td>'+b+'</td></tr>';
  h+=row('الأهداف',st.goals[0],st.goals[1])+row('التسديدات',st.shots[0],st.shots[1])+row('على المرمى',st.shotsOn[0],st.shotsOn[1]);
  h+=row('التمريرات',st.passTotal[0],st.passTotal[1])+row('دقة التمرير',st.passPct[0],st.passPct[1]);
  h+=row('مفتاحية',st.keypass[0],st.keypass[1])+row('مراوغات',st.dribbles[0],st.dribbles[1])+row('عرضيات',st.crosses[0],st.crosses[1]);
  h+=row('التحامات',st.tackles[0],st.tackles[1])+row('اعتراضات',st.intercepts[0],st.intercepts[1])+row('استرجاع',st.recoveries[0],st.recoveries[1]);
  h+=row('مخالفات',st.fouls[0],st.fouls[1])+row('ركنيات',st.corners[0],st.corners[1]);
  h+='</table><div class="srcNote">كلها محسوبة من '+num((m.events||[]).length)+' حدثًا مرصودًا يدويًا.</div></div>';
  const h1=(m.events||[]).filter(e=>e.half===1),h2=(m.events||[]).filter(e=>e.half===2);
  if(h1.length&&h2.length){
   const gl=(arr,t)=>arr.filter(e=>e.type==='goal'&&e.team===t).length;
   const sh=(arr,t)=>arr.filter(e=>(e.type==='shot'||e.type==='shot_on')&&e.team===t).length;
   h+='<div class="card"><h2 style="margin-top:0">شوطًا بشوط</h2><table><tr><th>البند</th><th>الشوط ١</th><th>الشوط ٢</th></tr>';
   h+='<tr><td>أهدافنا</td><td>'+gl(h1,'us')+'</td><td>'+gl(h2,'us')+'</td></tr>';
   h+='<tr><td>أهداف الخصم</td><td>'+gl(h1,'them')+'</td><td>'+gl(h2,'them')+'</td></tr>';
   h+='<tr><td>تسديداتنا</td><td>'+sh(h1,'us')+'</td><td>'+sh(h2,'us')+'</td></tr>';
   h+='<tr><td>تسديدات الخصم</td><td>'+sh(h1,'them')+'</td><td>'+sh(h2,'them')+'</td></tr>';
   h+='<tr><td>أحداث مرصودة</td><td>'+num(h1.length)+'</td><td>'+num(h2.length)+'</td></tr></table></div>';
  }
 } else h+='<div class="card"><h2 style="margin-top:0">إحصائيات الفريق</h2><div class="muted">لا أحداث مرصودة — لا إحصائيات.</div></div>';
 h+='<div class="card"><h2 style="margin-top:0">التحليل التكتيكي</h2>';
 PHASES.forEach(p=>{
  const d=ph[p[0]];if(!d||(!d.notes&&!Object.keys(d.checks||{}).length))return;
  h+='<h3>'+p[1]+'</h3>';
  const scored=Object.entries(d.checks||{});
  if(scored.length)h+='<p class="small">تقييم البنود: '+scored.map(s=>p[3][s[0]]+': '+s[1]+'/٢').join(' · ')+'</p>';
  if(d.notes)h+='<p>'+esc(d.notes)+'</p>';
  if(d.examples)h+='<p class="small muted">أمثلة مرصودة: '+esc(d.examples)+'</p>';
 });
 if(!Object.keys(ph).length)h+='<div class="muted">لم يُملأ التحليل التكتيكي.</div>';
 h+='</div>';
 const evals=S.evals.filter(e=>e.matchId===m.id);
 if(evals.length){
  h+='<div class="card"><h2 style="margin-top:0">تحليل اللاعبين</h2><table><tr><th>اللاعب</th><th>المتوسط</th><th>إيجابيات</th><th>سلبيات</th></tr>';
  evals.forEach(ev=>{const avg=Math.round(CRIT.reduce((a,c,i)=>a+num(ev.ratings&&ev.ratings[i]),0)/CRIT.length*10)/10;
   h+='<tr><td>'+esc(playerName(ev.player))+'</td><td>'+avg+'</td><td class="small">'+esc(ev.plus||'—')+'</td><td class="small">'+esc(ev.minus||'—')+'</td></tr>';});
  h+='</table></div>';
 }
 const PW={goal:3,keypass:2,through:1.5,shot_on:1,shot:0.5,dribble:1,cross:0.5,counter:1,third_entry:0.5,box_entry:0.5,corner:0.3,freekick:0.3,throwin:0.2,tackle:1,intercept:1,recovery:1,block:1,clearance:0.5,press:0.5,pass_ok:0.5,pass_short:0.5,pass_long:0.5,switch:1,retention:0.5,def_error:-1,foul:-0.5,pass_bad:-0.5,ball_loss:-0.5};
 const sc={};
 (m.events||[]).filter(e=>e.player&&e.team==='us').forEach(e=>{sc[e.player]=+((sc[e.player]||0)+(PW[e.type]!=null?PW[e.type]:0)).toFixed(2);});
 const scRows=Object.entries(sc).sort((a,b)=>b[1]-a[1]);
 if(scRows.length&&scRows[0][1]>0){
  h+='<div class="card"><h2 style="margin-top:0">أفضل لاعب — ترشيح آلي مبسّط</h2>';
  h+='<p style="font-size:1.15em"><b>'+esc(playerName(scRows[0][0]))+'</b> — '+scRows[0][1]+' نقطة</p>';
  if(scRows.length>1)h+='<p class="small muted">التالي: '+scRows.slice(1,4).map(p=>esc(playerName(p[0]))+' ('+p[1]+')').join(' · ')+'</p>';
  h+='<div class="srcNote">ترشيح آلي بسيط من الأحداث المرصودة فقط، وليس حكمًا نهائيًا. الأوزان معروضة في لوحة الإحصائيات.</div></div>';
 }
 if(Object.keys(o).length){
  h+='<div class="card"><h2 style="margin-top:0">تحليل الخصم</h2>';
  [['التشكيلات',o.op_form],['أسلوب اللعب',o.op_style],['الضغط',o.op_press],['التنظيم الدفاعي',o.op_def],['الأنماط الهجومية',o.op_att],['المؤثرون',o.op_key],['نقاط القوة',o.op_str],['نقاط الضعف',o.op_weak],['توصيات المباراة القادمة',o.op_rec]].forEach(r=>{
   if(r[1])h+='<h3>'+r[0]+'</h3><p>'+esc(r[1])+'</p>';});
  h+='</div>';
 }
 h+='<div class="card"><h2 style="margin-top:0">أولويات التحسين والتوصيات التدريبية</h2><div class="muted small">استخرجها من قسم «المحلل المحلي» المبني على بياناتك المرصودة، وأضف قراراتك هنا قبل الطباعة.</div>';
 h+=(o.op_rec?'<p>'+esc(o.op_rec)+'</p>':'<p class="muted">—</p>')+'</div>';
 h+='<div class="muted small">أُنشئ بواسطة Match Analysis Studio Pro — كل الأرقام من رصد يدوي موثق، ولا يتضمن التقرير أي تحليل آلي للفيديو.</div>';
 $('#app').innerHTML=h;
});
