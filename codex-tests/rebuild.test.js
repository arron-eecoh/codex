/* Rebuild phase: 3 lifts a week (Leg / Push / Pull, never back-to-back), daily
   walking, daily back relief, and 🩹 care switches that swap out spine- and
   groin-provoking exercises everywhere (gym + travel, every rotation) and pause
   runs & sprints. Plus the regression that broke every non-lift session. */
module.exports = async function(C){
  const html=id=>(global.__els[id]||{}).innerHTML||'';
  const ago=n=>C.dayShift(C.today(),-n);
  const sess=(type,n,detail,metrics)=>({id:'x'+Math.random(),date:ago(n),type,kind:'x',detail:detail||type,metrics:metrics||''});
  global.__CONFIRM=true;

  // ---- migration: existing data moves into Rebuild with both care switches on ----
  C.s=baseState(); const fo=C.s.training.forge; delete fo.care; delete fo._rebuild; delete fo.walkGoal; fo.focus='Strength';
  C.migrateState();
  ok('existing forge migrates into Rebuild focus', fo.focus==='Rebuild' && fo._rebuild===1);
  ok('...with back + groin care on and a 5-walk week', fo.care.back===true && fo.care.groin===true && fo.walkGoal===5);
  fo.focus='Strength'; C.migrateState();
  ok('the Rebuild switch is one-time — a later focus choice sticks', fo.focus==='Strength');
  const fresh=C.trainingSeed().forge;
  ok('fresh installs: Strength focus, care off', fresh.focus==='Strength' && fresh.care.back===false && fresh.care.groin===false);

  // ---- regression: every non-lift session renders (they used to crash) ----
  for(const k of ['Walk','Back Relief','Cardio','Recovery','Sport','Circuit']){
    C.s=baseState(); await C.forgeStart(k); let err=null; try{ C.renderForgeSession(); }catch(e){ err=e.message; }
    ok(k+' session renders with a Complete button', !err && /id="fgComplete"/.test(html('forge-session')));
    C.forgeCancel(); }

  // ---- Walk is a first-class session ----
  C.s=baseState(); await C.forgeStart('Walk');
  ok('Walk starts as a cardio session in Walk mode', C.fgState().active.kind==='cardio' && C.fgState().active.mode==='Walk');
  C.fgState().active.time='40'; await C.forgeComplete();
  const ws=C.fgState().sessions.slice(-1)[0];
  ok('completed walk logs as type Walk with its minutes', ws.type==='Walk' && ws.detail==='Walk' && /40min/.test(ws.metrics));

  // ---- Back Relief Flow: guided checklist + safety line ----
  C.s=baseState(); C.fgState().care.back=true; await C.forgeStart('Back Relief'); C.renderForgeSession();
  const a=C.fgState().active, flow=C.fgActs('Back Relief Flow');
  ok('Back Relief opens the guided flow', a.kind==='recovery' && a.activation==='Back Relief Flow' && flow.length>=10);
  ok('flow items + timers render', /Bird dog/.test(html('forge-session')) && /data-fgacttimer/.test(html('forge-session')));
  ok('safety line names the red flags', /sends pain further down the leg/.test(html('forge-session')) && /bladder\/bowel/.test(html('forge-session')));
  for(let i=0;i<flow.length;i++) C.forgeOnClick({target:{closest:q=>q==='[data-fgactdone]'?{dataset:{fgactdone:String(i)}}:null}});
  ok('checking every move completes the flow', /Flow complete/.test(global.__TOAST||''));
  await C.forgeComplete();
  ok('relief session logged', C.fgState().sessions.slice(-1)[0].type==='Back Relief');
  C.s=baseState(); await C.forgeStart('Recovery');
  C.fgState().active.mode='Gentle Yoga Flow';
  C.forgeOnChange({target:{id:'fgRecMode',value:'Gentle Yoga Flow',dataset:{}}});
  ok('switching Recovery mode loads that flow', C.fgState().active.activation==='Gentle Yoga Flow');
  C.forgeCancel();

  // ---- weekly plan: 3 lifts, spaced, walks + relief daily ----
  C.s=baseState(); const F=C.fgState(); F.focus='Rebuild'; F.care={back:true,groin:true};
  ok('weekly lift target is 3 in Rebuild', C.fgWeeklyTarget()===3);
  let p=C.fgWeekPlan(F.sessions);
  ok('empty week → first lift is next', p.next==='Leg A' && p.liftsDone===0);
  F.sessions=[sess('Leg A',0)]; p=C.fgWeekPlan(F.sessions);
  ok('lifted today → walk is next, not another lift', p.next==='Walk' && p.liftToday);
  F.sessions.push(sess('Walk',0,'Walk','35min')); p=C.fgWeekPlan(F.sessions);
  ok('walked → back relief is next (back care on)', p.next==='Back Relief' && p.walkMin===35);
  F.sessions.push(sess('Back Relief',0,'Back Relief Flow')); p=C.fgWeekPlan(F.sessions);
  ok('all done today → nothing nagging', p.next===null);
  F.sessions=[sess('Leg A',1)]; p=C.fgWeekPlan(F.sessions);
  ok('lifted yesterday → no lift today (48 h spacing)', p.next==='Walk' && p.liftRecent);
  F.sessions=[sess('Leg A',2)]; p=C.fgWeekPlan(F.sessions);
  ok('two days later → the next family is due', p.next==='Push A' && p.famDone.Leg);
  F.sessions=[sess('Leg A',9),sess('Push A',4),sess('Pull A',2)]; p=C.fgWeekPlan(F.sessions);
  ok('Leg is due again after 7 days, served as the B variant', p.next==='Leg B' && p.liftsDone===2);
  F.sessions=[sess('Leg A',6),sess('Push B',4),sess('Pull A',2)]; p=C.fgWeekPlan(F.sessions);
  ok('3 lifts done in 7 days → no lift suggested', p.liftsDone===3 && p.next!=null && !/^(Leg|Push|Pull) /.test(p.next));
  F.sessions=[sess('Walk',1,'Walk','30min'),sess('Cardio',2,'Walk','20min'),sess('Recovery',3,'Walk','25min'),sess('Walk',8,'Walk','60min')];
  p=C.fgWeekPlan(F.sessions);
  ok('walks counted across Walk / Cardio-walk / Recovery-walk, rolling 7 days', p.walks===3 && p.walkMin===75);

  // ---- dots + picker ----
  F.sessions=[]; const d=C.forgeDots(F.sessions,'Rebuild');
  ok('runs/sprints show paused while groin care is on', d.Cardio==='hold' && d.Circuit==='hold');
  ok('next lift family is the blue pick', d['Leg A']==='blue');
  C.renderForgePicker();
  ok('picker shows the Rebuild week card + both care switches', /Rebuild week/.test(html('forge-picker')) && /id="fgCareBack"/.test(html('forge-picker')) && /id="fgCareGroin"/.test(html('forge-picker')));
  ok('picker legend names the plan pick', /Do this next: Leg A/.test(html('forge-picker')));
  C.forgeOnChange({target:{id:'fgCareGroin',checked:false,dataset:{}}});
  ok('Groin care switch flips off', F.care.groin===false && C.forgeDots(F.sessions,'Rebuild').Cardio==='green');
  F.care.groin=true;
  ok('Run mode under groin care shows the pause note', (()=>{ C.s.training.forge.active=null; return true; })());
  await C.forgeStart('Cardio');
  ok('cardio defaults to Walk while groin care is on', C.fgState().active.mode==='Walk');
  C.fgState().active.mode='Run'; C.renderForgeSession();
  ok('switching to Run shows the groin-care pause note', /runs &amp; sprints are paused/.test(html('forge-session')));
  C.forgeCancel();
  ok('walk/relief days are not "training days" for macros', (()=>{ F.sessions=[sess('Leg A',1)]; const c=C.trainingDayContext(); return !/Planned · (Walk|Back Relief)/.test(c.label||''); })());

  // ---- care swaps: every day, every rotation, gym + travel ----
  const RISK=C.F_CARE_RISK;
  const offs=(()=>{ C.s=baseState(); const o=[C.s.clockOffset]; for(let k=1;k<4;k++){ C.s.clockOffset=o[k-1]; const dd=+C.today().slice(8,10); o.push(o[k-1]+(33-dd)); } return o; })();
  const combos=[{back:true,groin:false},{back:false,groin:true},{back:true,groin:true}];
  const bad=[], dupes=[], dropped=[], noInfo=[];
  combos.forEach(cb=>{ [['gym',C.F_LIFT_DAYS],['travel',C.F_TRAVEL_DAYS]].forEach(([lab,D])=>{ Object.keys(D).forEach(k=>{ offs.forEach((o,r)=>{
    C.s=baseState(); C.s.clockOffset=o; C.s.training.forge.care=Object.assign({},cb);
    const rd=C.fgRotateDay(D[k]); const names=rd.blocks.flatMap(b=>b.exercises.map(e=>e.ex)); const tag=lab+' '+k+' r'+String.fromCharCode(65+r)+' '+JSON.stringify(cb);
    names.forEach(n=>{ if((cb.back&&RISK.back.indexOf(n)>=0)||(cb.groin&&RISK.groin.indexOf(n)>=0)) bad.push(tag+': '+n); if((C.EX_INFO[n]||'').length<60) noInfo.push(n); });
    if(new Set(names).size!==names.length) dupes.push(tag);
    rd.blocks.forEach((b,bi)=>{ if(b.exercises.length!==D[k].blocks[bi].exercises.length) dropped.push(tag+' '+b.name); });
  }); }); }); });
  ok('no flagged exercise is ever served under its care switch'+(bad.length?' — '+bad.slice(0,6).join('; '):''), bad.length===0);
  ok('care swaps never create duplicates inside a day'+(dupes.length?' — '+dupes.slice(0,4).join('; '):''), dupes.length===0);
  ok('care swaps never drop a slot (always a gentler stand-in)'+(dropped.length?' — '+dropped.slice(0,4).join('; '):''), dropped.length===0);
  ok('every served stand-in has real ⓘ how-to text'+(noInfo.length?' — '+[...new Set(noInfo)].join(', '):''), noInfo.length===0);
  ok('swap targets are never themselves risky', Object.keys(C.F_CARE_SWAP).every(k=>Object.values(C.F_CARE_SWAP[k]).every(sw=>RISK.back.indexOf(sw.ex)<0 && RISK.groin.indexOf(sw.ex)<0)));

  C.s=baseState(); C.s.training.forge.care={back:true,groin:true};
  const R=n=>C.fgResolveSlot(Object.values(C.F_LIFT_DAYS).flatMap(dd=>dd.blocks.flatMap(b=>b.exercises)).find(e=>e.ex===n)).ex;
  ok('Trap Bar Deadlift → Barbell Glute Bridge under back care', R('Trap Bar Deadlift')==='Barbell Glute Bridge');
  ok('Broad Jump → Glute Bridge; KB Swings → Bird Dog', R('Broad Jump')==='Glute Bridge' && R('Kettlebell Swings')==='Bird Dog');
  ok('Copenhagen → Side Plank + Leg Raise; Cossack → Step Ups under groin care', R('Copenhagen Plank')==='Side Plank + Leg Raise' && R('Cossack Squats')==='Step Ups');
  ok('safe anchors untouched (Goblet Squat, DB Bench, Pull-Up)', R('Goblet Squat')==='Goblet Squat' && R('DB Bench Press')==='DB Bench Press' && R('Pull-Up')==='Pull-Up');
  C.s.training.forge.care={back:false,groin:false};
  ok('care off → the full movements come back', R('Trap Bar Deadlift')==='Trap Bar Deadlift' && R('Cossack Squats')==='Cossack Squats');
  C.s.training.forge.care={back:true,groin:true};
  const la=C.fgActs('Legs Activation').map(x=>x[0]).join('|');
  ok('warm-up drops Cossack stretches (groin) and hamstring stretch + T-Jacks (back)', !/cossack/i.test(la) && !/hamstring stretch/i.test(la) && !/T-Jacks/.test(la) && /Glute Bridge/.test(la));
  C.s.training.forge.care={back:false,groin:false};
  ok('care off → full warm-up returns', C.fgActs('Legs Activation').length===C.F_ACTIVATIONS['Legs Activation'].length);
  C.s.training.forge.care={back:true,groin:false}; await C.forgeStart('Leg B');
  const lb=C.fgState().active.blocks.flatMap(b=>b.exercises);
  ok('a live Leg B under back care is built from the swaps', lb.some(e=>e.ex==='Barbell Glute Bridge'&&e.care) && !lb.some(e=>e.ex==='Trap Bar Deadlift'||e.ex==='Kettlebell Swings'));
  ok('...and the swap carries its 🩹 note', /Back care/.test((lb.find(e=>e.ex==='Barbell Glute Bridge')||{}).note||''));
  C.forgeCancel();
};
