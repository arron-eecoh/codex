/* Strength-first guarantee (Workout Brain §1/§4: strength is priority #1, CAL is
   the mix-in). Monthly rotation may vary accessories and calisthenics skill work,
   but it can never trade loaded strength for bodyweight, and the main lifts never
   rotate at all, so double progression on load keeps building month over month. */
module.exports = async function(C){
  const days=C.F_LIFT_DAYS, A=C.F_EX_ALTS, ANCH=C.F_EX_ANCHORS;
  const gymNames=new Set(), travelNames=new Set();
  Object.values(days).forEach(d=>d.blocks.forEach(b=>b.exercises.forEach(e=>gymNames.add(e.ex))));
  Object.values(C.F_TRAVEL_DAYS).forEach(d=>d.blocks.forEach(b=>b.exercises.forEach(e=>travelNames.add(e.ex))));

  // ---- the strength spine ----
  ok('every anchor is a real gym-day exercise', Object.keys(ANCH).every(n=>gymNames.has(n)));
  ok('every gym day carries at least one anchored main lift', Object.keys(days).every(k=>days[k].blocks.some(b=>b.exercises.some(e=>ANCH[e.ex]))));
  ok('anchors are gym-only (travel rotation untouched)', Object.keys(ANCH).every(n=>!travelNames.has(n)));
  ok('anchors keep a 👎 fallback pool', Object.keys(ANCH).every(n=>(A[n]||[]).length>0 || n==='Scapular Pull-Up'));

  // ---- loaded slots never rotate to bodyweight ----
  const BW=/bodyweight|\bbw\b|banded push-up|band pullover|floor band/i;
  const drift=[];
  gymNames.forEach(n=>{ if(travelNames.has(n)||ANCH[n]) return;
    const base=Object.values(days).flatMap(d=>d.blocks.flatMap(b=>b.exercises)).find(e=>e.ex===n);
    if(base.bw) return;
    (A[n]||[]).forEach(a=>{ if(a.bw===true || BW.test(a.ex)) drift.push(n+' → '+a.ex); }); });
  ok('no loaded gym slot rotates to a bodyweight move'+(drift.length?' — '+drift.join('; '):''), drift.length===0);
  ok('the old bodyweight drifters are gone from gym pools', ['Bodyweight Skull Crusher','Banded Push-Up','Floor Band Pullover','Single Leg Hip Thrust','Adductor Slide Lunge'].every(x=>!JSON.stringify(Object.fromEntries([...gymNames].filter(n=>!travelNames.has(n)).map(n=>[n,A[n]||[]]))).includes('"'+x+'"')));

  // ---- across all four rotations, loaded volume never drops below the base program ----
  const loadedCount=(day)=>day.blocks.reduce((t,b)=>t+b.exercises.filter(e=>!e.bw).length,0);
  C.s=baseState();
  const offs=[C.s.clockOffset]; for(let k=1;k<4;k++){ C.s.clockOffset=offs[k-1]; const d=+C.today().slice(8,10); offs.push(offs[k-1]+(33-d)); }
  const fails=[];
  Object.keys(days).forEach(k=>{ const baseN=loadedCount(days[k]);
    offs.forEach((o,r)=>{ C.s.clockOffset=o; const rd=C.fgRotateDay(days[k]); const n=loadedCount(rd);
      const mains=Object.keys(ANCH).filter(a=>days[k].blocks.some(b=>b.exercises.some(e=>e.ex===a)));
      const names=rd.blocks.flatMap(b=>b.exercises.map(e=>e.ex));
      if(n<baseN) fails.push(k+' rot '+String.fromCharCode(65+r)+' loaded '+n+'<'+baseN);
      mains.forEach(m=>{ if(names.indexOf(m)<0) fails.push(k+' rot '+String.fromCharCode(65+r)+' lost main '+m); }); }); });
  ok('rotations A-D: every gym day keeps its mains and ≥ base loaded lifts'+(fails.length?' — '+fails.join('; '):''), fails.length===0);

  // ---- new spreadsheet-sourced alternates ship with real how-to text ----
  ['Single Leg RDL to Row','Kettlebell Cossack Switches','Barbell Floor Press','Close Grip DB Bench Press','DB Skull Crusher','Eccentric Pull-Up','Chest Supported Rear Delt Fly']
    .forEach(n=>ok('ⓘ how-to present: '+n, (C.EX_INFO[n]||'').length>=60));
};
