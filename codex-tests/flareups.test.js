/* Flare-ups: 11 body areas, each a toggle on the Forge picker. Stress tags drive
   which movements get swapped; relief flows, warm-ups and run pauses follow;
   the flare log surfaces patterns (what you trained before each flare). */
module.exports = async function(C){
  const html=id=>(global.__els[id]||{}).innerHTML||'';
  const base=n=>Object.values(C.F_LIFT_DAYS).flatMap(d=>d.blocks.flatMap(b=>b.exercises)).find(e=>e.ex===n);
  const day=(k,care)=>{ C.s=baseState(); C.s.training.forge.care=care; return C.fgRotateDay(C.F_LIFT_DAYS[k]).blocks.flatMap(b=>b.exercises.map(e=>e.ex)); };

  // ---- stress tagging spot checks ----
  const has=(n,t)=>C.fgStress(n).indexOf(t)>=0;
  ok('tags: jumps = impact, pull-ups = hang+overhead, push-ups = wrist', has('Broad Jump','impact') && has('Pull-Up','hang') && has('Pull-Up','overhead') && has('Weighted Push Up','wristext'));
  ok('tags: squats = deep knee, RFESS = knee bend, Copenhagen = adductor', has('Goblet Squat','deepknee') && has('RFESS','kneebend') && has('Copenhagen Plank','adductor'));
  ok('tags: no false positives on safe moves', ['Dead Bug','Bird Dog','Glute Bridge','Band Pull Aparts','DB Bench Press','Chest Supported DB Row','Standing Pallof Press','Band External Rotation'].every(n=>C.fgStress(n).length===0));
  ok('tags: Waiter Curl is a curl, not a carry; Band High Pull Apart is not a hinge', has('Waiter Curl','elbowflex') && !has('Waiter Curl','carry') && !has('Band High Pull Apart','hinge'));

  // ---- each area swaps what it should, keeps what's safe ----
  const legA=day('Leg A',{knee:true});
  ok('knee: no squats/lunges/jumps on Leg A, slot count intact', !legA.some(n=>/Goblet Squat|RFESS|Broad Jump|Skater/.test(n)) && legA.length===8);
  const pushA=day('Push A',{shoulder:true});
  ok('shoulder: no overhead pressing or pike on Push A — DB Bench stays', !pushA.some(n=>/Shoulder Press|Pike/.test(n)) && pushA.indexOf('DB Bench Press')>=0);
  const pullA=day('Pull A',{shoulder:true});
  ok('shoulder: hanging + pull-ups out, rows stay', !pullA.some(n=>/Pull-Up|Hang/.test(n)) && pullA.indexOf('Single Arm DB Row')>=0);
  const pushAw=day('Push A',{wrist:true});
  ok('wrist: push-up family out, dumbbell pressing stays', !pushAw.some(n=>/push-?up/i.test(n)) && pushAw.indexOf('DB Bench Press')>=0 && pushAw.indexOf('Seated DB Shoulder Press')>=0);
  const pullAe=day('Pull A',{elbow:true});
  ok('elbow: curls + hanging out', !pullAe.some(n=>/Curl|Hang|Pull-Up/.test(n)));
  const pullBn=day('Pull B',{neck:true});
  ok('neck: shrugs out', !pullBn.some(n=>/Shrug/.test(n)));
  const legBh=day('Leg B',{hamstring:true});
  ok('hamstring: deadlifts, swings, RDLs, leg curls out', !legBh.some(n=>/Deadlift|Swing|RDL|Leg Curl|Hamstring Curl/.test(n)));
  const legAa=day('Leg A',{ankle:true});
  ok('ankle: jumps and single-leg work out', !legAa.some(n=>/Jump|RFESS|Skater|Lunge/.test(n)));
  const legAh=day('Leg A',{hip:true});
  ok('hip: deep squats + Copenhagen out', !legAh.some(n=>/Goblet Squat|Copenhagen|Hollow/.test(n)));
  const pushAupper=day('Push A',{knee:true,ankle:true});
  ok('a lower-body flare leaves upper days untouched', JSON.stringify(pushAupper)===JSON.stringify(day('Push A',{})));
  const travel=(()=>{ C.s=baseState(); C.s.training.forge.care={knee:true,shoulder:true}; return C.fgRotateDay(C.F_TRAVEL_DAYS['Push A']).blocks.flatMap(b=>b.exercises.map(e=>e.ex)); })();
  ok('travel stand-ins stay equipment-free (no DB rows)', travel.indexOf('Chest Supported DB Row')<0);
  const pushW=day('Push A',{wrist:true,shoulder:true}), pullE=day('Pull A',{elbow:true,shoulder:true});
  ok('stand-ins match the day: pressing on push days, rows on pull days', pushW.indexOf('DB Floor Press')>=0 && pushW.indexOf('Chest Supported DB Row')<0 && pullE.indexOf('Chest Supported DB Row')>=0);
  ok('upper-body power is not leg impact (Blast Off kept under a knee flare)', day('Push A',{knee:true}).indexOf('Blast Off Push-ups')>=0);

  // ---- stand-ins are labelled and pain-free ----
  C.s=baseState(); C.s.training.forge.care={knee:true}; const r=C.fgResolveSlot(base('Goblet Squat'),{lower:true,used:new Set()});
  ok('fully-flagged family gets a labelled stand-in', r && r.care===true && /stand-in/.test(r.note||'') && !C.fgCareRisky(r.ex));

  // ---- warm-ups, relief flows, run pause ----
  C.s=baseState(); C.s.training.forge.care={wrist:true,neck:true};
  const ua=C.fgActs('Upper Activation').map(x=>x[0]).join('|');
  ok('wrist + neck: warm-up drops push-ups, bear crawl, supermans', !/Push-Ups|Bear Crawl|Superman/.test(ua) && /Side Plank/.test(ua));
  ok('every area has a relief routine of 4+ moves', C.F_FLARES.every(x=>(C.F_RELIEF[x.k]||[]).length>=4));
  C.s.training.forge.care={knee:true,shoulder:true}; const fl=C.fgReliefFlow();
  ok('relief flow combines active areas, framed by breathing + an easy walk', /breathing/i.test(fl[0][0]) && /walk/i.test(fl[fl.length-1][0]) && fl.some(x=>/Quad sets/.test(x[0])) && fl.some(x=>/Pendulum/.test(x[0])));
  C.s.training.forge.care={};
  ok('no flare-ups → Relief falls back to the gentle yoga flow', C.fgReliefFlow()[0][0]===C.F_ACTIVATIONS['Gentle Yoga Flow'][0][0]);
  C.s.training.forge.care={shoulder:true,neck:true,elbow:true,wrist:true};
  ok('upper-body flare-ups never pause runs', !C.fgRunPaused());
  ['lowback','sciatica','hip','groin','hamstring','knee','ankle'].forEach(k=>{ C.s.training.forge.care={[k]:true}; ok(k+' pauses runs & sprints', C.fgRunPaused()); });

  // ---- toggling logs + pattern insight ----
  C.s=baseState(); const f=C.fgState(); f.care={}; f.flareLog=[];
  C.fgToggleFlare('knee');
  ok('chip tap turns the area on, logs it, toasts', f.care.knee===true && f.flareLog.length===1 && f.flareLog[0].on===true && /Knee flare-up on/.test(global.__TOAST||''));
  C.fgToggleFlare('knee');
  ok('second tap clears it and logs the clear', f.care.knee===false && f.flareLog.length===2 && /Knee cleared/.test(global.__TOAST||''));
  const ago=n=>C.dayShift(C.today(),-n);
  f.sessions=[{id:'1',date:ago(20),type:'Leg B',kind:'lift'},{id:'2',date:ago(8),type:'Leg B',kind:'lift'},{id:'3',date:ago(3),type:'Push A',kind:'lift'}];
  f.flareLog=[{area:'groin',on:true,date:ago(19)},{area:'groin',on:false,date:ago(12)},{area:'groin',on:true,date:ago(7)},{area:'shoulder',on:true,date:ago(2)}];
  const I=C.fgFlareInsights(f);
  ok('each flare is linked to the session before it', I.events[0].area==='shoulder' && I.events[0].after.type==='Push A' && I.events[1].after.type==='Leg B');
  ok('a repeat pairing becomes a pattern (groin after Leg B ×2)', I.pattern.length===1 && I.pattern[0].area==='groin' && I.pattern[0].type==='Leg B' && I.pattern[0].n===2);
  f.screen='dashboard'; C.renderForgeDashboard();
  ok('dashboard shows the history and the pattern', /Flare-up history/.test(html('forge-dashboard')) && /Groin<\/b> has flared 2× within 3 days of <b>Leg B/.test(html('forge-dashboard')));
};
