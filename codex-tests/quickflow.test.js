/* Quick flow through a Rebuild day: smart rest after the last box of a round,
   loaded stand-ins on gym leg days, focused Relief, auto-logged minutes,
   one-tap Start, a collapsible flare panel, and a "what's next" hint. */
module.exports = async function(C){
  const html=id=>(global.__els[id]||{}).innerHTML||'';
  const tap=(attr,val)=>C.forgeOnClick({target:{closest:q=>q==='[data-'+attr+']'?{dataset:{[attr.replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]:val}}:null, value:val}});
  global.__CONFIRM=true;

  // ---- smart rest ----
  C.s=baseState(); const f=C.fgState();
  ok('light block (bodyweight stand-ins) rests 1:30', C.fgBlockRest({exercises:[{ex:'Glute Bridge',care:true,bw:true,e:38},{ex:'Clamshells',care:true,bw:true,e:8}]})===90);
  ok('a loaded stand-in keeps the full 3:00', C.fgBlockRest({exercises:[{ex:'Barbell Glute Bridge',care:true,bw:false,e:38},{ex:'Clamshells',care:true,bw:true}]})===180);
  ok('light block (bodyweight activation-level) rests 1:30', C.fgBlockRest({exercises:[{ex:'Band Pull Aparts',bw:true,e:6},{ex:'Scapular Pull-Up',bw:true,e:8}]})===90);
  ok('any real lift in the block keeps the full 3:00', C.fgBlockRest({exercises:[{ex:'Goblet Squat',e:38},{ex:'X Band Walk',bw:true,e:8}]})===180);
  f.restSec=60; ok('a shorter custom break is never lengthened', C.fgBlockRest({exercises:[{ex:'Glute Bridge',care:true,bw:true}]})===60);
  f.restSec=180;

  // the real tap path: last box of a round starts the right countdown
  f.care={knee:true};
  await C.forgeStart('Leg A'); const a=f.active;
  const b0=a.blocks[0];
  ok('gym leg day under a knee flare keeps a loaded stand-in (Barbell Glute Bridge)', a.blocks.flatMap(b=>b.exercises).some(e=>e.ex==='Barbell Glute Bridge'&&!e.bw));
  const tickRound=(bi,si)=>a.blocks[bi].exercises.forEach((e,ei)=>tap('fgset',bi+':'+ei+':'+si));
  tickRound(0,0);
  ok('ticking the last box of round 1 auto-starts the rest', C.fgTimer && C.fgTimer.label==='Rest' && C.fgTimer.running);
  ok('...sized to the block ('+(C.fgBlockLight(b0)?'light 1:30':'full 3:00')+')', C.fgTimer.total===C.fgBlockRest(b0));
  const heavy=a.blocks.findIndex(b=>!C.fgBlockLight(b));
  ok('the loaded stand-in block keeps the full 3:00', heavy>=0 && a.blocks[heavy].exercises.some(e=>e.ex==='Barbell Glute Bridge'));
  C.fgTimerClose(); tickRound(heavy,1); ok('...and ticking its round starts 3:00', C.fgTimer && C.fgTimer.total===180 && C.fgTimer.running);
  const light=a.blocks.findIndex(b=>C.fgBlockLight(b));
  C.fgTimerClose(); tickRound(light,0); ok('an all-bodyweight rehab block starts 1:30', light>=0 && C.fgTimer && C.fgTimer.total===90 && C.fgTimer.running);
  C.forgeCancel();
  ok('travel leg days never get a barbell stand-in', (()=>{ C.s=baseState(); C.s.training.forge.care={knee:true}; return !C.fgRotateDay(C.F_TRAVEL_DAYS['Leg A']).blocks.flatMap(b=>b.exercises).some(e=>e.ex==='Barbell Glute Bridge'); })());

  // ---- focused Relief ----
  C.s=baseState(); C.fgState().care={lowback:true,sciatica:true,groin:true,knee:true};
  const fl=C.fgReliefFlow();
  ok('3+ areas → each contributes its top 3 moves, so the flow stays short ('+fl.length+' moves)', fl.length<=14 && fl.some(x=>/Quad sets/.test(x[0])) && fl.some(x=>/Adductor squeeze/.test(x[0])));
  C.fgState().care={knee:true};
  ok('1-2 areas → the full routine', C.fgReliefFlow().length===C.F_RELIEF.knee.length+2);

  // ---- minutes log themselves ----
  C.s=baseState(); await C.forgeStart('Walk'); global.__addNow(32*60000); await C.forgeComplete();
  ok('walk with a blank time logs the elapsed minutes', /32min/.test(C.fgState().sessions.slice(-1)[0].metrics));
  await C.forgeStart('Walk'); tap('fgmins','45'); C.renderForgeSession();
  ok('Walk shows 20/30/45/60 chips; a tap fills the time', C.fgState().active.time==='45' && /data-fgmins="60"/.test(html('forge-session')) && /fg-min-chip on" data-fgmins="45"/.test(html('forge-session')));
  global.__addNow(5*60000); await C.forgeComplete();
  ok('a chosen time beats the clock', /45min/.test(C.fgState().sessions.slice(-1)[0].metrics));
  C.fgState().care={knee:true}; await C.forgeStart('Relief'); global.__addNow(14*60000); await C.forgeComplete();
  ok('Relief logs its minutes automatically too', /14min/.test(C.fgState().sessions.slice(-1)[0].metrics));
  await C.forgeStart('Recovery'); C.renderForgeSession();
  ok('Recovery has the minute chips', /data-fgmins="30"/.test(html('forge-session')));
  ok('non-lift sessions hide the meaningless 0/0 sets counter', !/fg-sess-stats/.test(html('forge-session'))); C.forgeCancel();
  await C.forgeStart('Push A'); C.renderForgeSession(); ok('lift sessions keep the sets counter', /fg-sess-stats/.test(html('forge-session'))); C.forgeCancel();

  // ---- one-tap start + collapsible flare panel + next hint ----
  C.s=baseState(); const F=C.fgState(); F.focus='Rebuild'; F.care={lowback:true,groin:true};
  if(C.fgFlarePanelOpen()) tap('fgflareedit','1');
  C.renderForgePicker(); const pk=html('forge-picker');
  ok('flare panel collapses to a one-line summary when set', /fg-flare-min/.test(pk) && /Lower back · Groin/.test(pk) && !/data-fgflare="knee"/.test(pk));
  ok('plan card has a one-tap Start for the next session', /class="fg-plan-go" data-fgstart="Leg A"/.test(pk));
  tap('fgflareedit','1'); C.renderForgePicker();
  ok('Edit opens every chip', /data-fgflare="knee"/.test(html('forge-picker')));
  tap('fgflare','knee'); C.renderForgePicker();
  ok('tapping a chip keeps the panel open for the next tap', C.fgFlarePanelOpen() && /fg-flare-chip on" data-fgflare="knee"/.test(html('forge-picker')));
  await C.forgeStart('Leg A'); a.blocks; C.fgState().active.blocks.forEach(b=>b.exercises.forEach(e=>e.sets.forEach(st=>{ st.done=true; })));
  global.__TOAST=''; await C.forgeComplete();
  ok('finishing a lift says what is next (an easy walk)', /next: an easy walk/.test(global.__TOAST||''));
};
