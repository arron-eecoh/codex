/* Fitness-only mode: the Codex is archived behind one Settings switch. Training
   (Forge / Alchemy / Protocol) is the whole app; archived data is never touched,
   and flipping the switch off restores everything exactly. */
module.exports = async function(C){
  const src=require('fs').readFileSync(global.__APPFILE,'utf8');
  const html=()=>document.documentElement;

  // ---- defaults + additive migration ----
  ok('fresh installs start in fitness-only mode', C.seed().fitnessOnly===true);
  C.s=baseState(); delete C.s.fitnessOnly; C.migrateState();
  ok('existing states without the flag migrate INTO fitness-only', C.s.fitnessOnly===true);
  C.s=baseState(); C.s.fitnessOnly=false; C.migrateState();
  ok('an explicit "off" choice survives migration', C.s.fitnessOnly===false);

  // ---- navigation is pinned to Training ----
  C.s=baseState(); C.s.fitnessOnly=true;
  C.activateTab('shop');
  ok('any tab request lands on Training while archived', C.s.ui.tab==='training');
  C.activateTab('character');
  ok('even the old default (Character) redirects', C.s.ui.tab==='training');
  ok('Training dock (Forge/Alchemy/Protocol) is the nav', /data-tview="forge"/.test((global.__els['subDock']||{}).innerHTML||''));
  C.s.fitnessOnly=false; C.activateTab('shop');
  ok('switch off → other tabs reachable again', C.s.ui.tab==='shop');

  // ---- html class drives the layout ----
  let cls=new Set(); global.document.documentElement={classList:{toggle:(k,on)=>{ on?cls.add(k):cls.delete(k); }}};
  C.s.fitnessOnly=true; C.applyDensity();
  ok('applyDensity sets html.fit-only', cls.has('fit-only'));
  C.s.fitnessOnly=false; C.applyDensity();
  ok('and clears it when off', !cls.has('fit-only'));
  ok('CSS hides the 7-tab bar and promotes the Training dock to the bottom', /html\.fit-only #tabbar\{display:none !important\}/.test(src) && /html\.fit-only #subDock\{bottom:0/.test(src) && /html\.fit-only #subDock button\{flex:1/.test(src));
  ok('level/token chips, test day-shifters and Fortune are hidden', /html\.fit-only #topLvl,html\.fit-only #tokenChip,html\.fit-only #setAdvance,html\.fit-only #setRewind,html\.fit-only \.fortune-box\{display:none/.test(src));

  // ---- the Settings switch round-trips with zero data loss ----
  C.s=baseState(); C.s.fitnessOnly=true;
  C.s.habits=[{id:'h1',name:'Read',type:'build',stat:'mind',diff:'easy',history:{'2026-06-02':true}}];
  C.s.quests=[{id:'q1',title:'Build shed',steps:[]}]; C.s.totalXp=4321; C.s.tokens=7;
  const snap=JSON.stringify({h:C.s.habits,q:C.s.quests,x:C.s.totalXp,t:C.s.tokens});
  ok('Settings has the 🏋️ Fitness-only switch', /id="setFitOnly"/.test(src) && /id="fitOnlyDesc"/.test(src));
  global.__els['setFitOnly'].onclick();
  ok('tap → full Codex restored', C.s.fitnessOnly===false && /Full Codex restored/.test(global.__TOAST||''));
  global.__els['setFitOnly'].onclick();
  ok('tap again → archived again, back on Training', C.s.fitnessOnly===true && C.s.ui.tab==='training');
  ok('habits, quests, XP and tokens untouched by the round trip', JSON.stringify({h:C.s.habits,q:C.s.quests,x:C.s.totalXp,t:C.s.tokens})===snap);

  // ---- no leveling noise inside Training ----
  ok('level-up overlay is suppressed (queue drained silently)', /function flushLevelUps\(\)\{\n  if\(fitOnly\(\)\)\{ levelUpQueue=\[\]; return; \}/.test(src));
  ok('trophy unlock toasts are silent', /if\(!fitOnly\(\)\) toast\('🏅 '/.test(src));
  ok('dialed-in badge drops the ×1.5 XP hint', /\(fitOnly\(\)\?'':' \(×1\.5 XP\)'\)/.test(src));
  ok('protocol + fuel-seal toasts drop XP', /fitOnly\(\)\?'✓ Protocol complete'/.test(src) && /fitOnly\(\) \? \(cheatGained\?'🍔 Cheat Meal earned!':'✓ Fuel sealed'\)/.test(src));

  global.__CONFIRM=true; C.s=baseState(); C.s.fitnessOnly=true;
  await C.forgeStart('Leg A');
  C.fgState().active.blocks[0].exercises[0].sets.forEach(st=>{ st.done=true; st.reps=st.reps||'5'; });
  global.__TOAST=''; await C.forgeComplete();
  ok('finishing a workout toasts "Session logged", no XP', /Session logged/.test(global.__TOAST||'') && !/XP/.test(global.__TOAST||''));
  ok('...while XP still accrues underneath (restore is exact)', C.s.totalXp>0);

  // ---- trends show fitness panels only ----
  ok('📈 Trends: Training + Streaks only while archived', C.trendPanels().map(p=>p.key).join()==='training,streaks');
  C.s.fitnessOnly=false;
  ok('full panel list returns when off', C.trendPanels().length===C.TREND_PANELS.length);
};
