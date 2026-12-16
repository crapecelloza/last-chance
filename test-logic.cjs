const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/index.html','utf8').match(/<script>([\s\S]+)<\/script>/)[1];
const els=new Map(),storage=new Map();let timedCalls=0;
const make=()=>({classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},replaceChildren(){},querySelectorAll(){return[]},textContent:'',innerHTML:'',hidden:true,disabled:false});
function makeContext(){const context=vm.createContext({document:{getElementById(id){if(!els.has(id))els.set(id,make());return els.get(id)},createElement:make},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},clearTimeout(){},setTimeout(){timedCalls++;return 1},console,Math,window:{}});vm.runInContext(script,context);return context}
let context=makeContext();
const run=x=>vm.runInContext(x,context),state=()=>JSON.parse(storage.get('osw-last-chance-v1'));
run("beginMode('story')");assert.ok(els.get('modal').innerHTML.includes('Обучение'));run("tutorial(3,'story');$('tutorialNext').onclick()");assert.equal(state().deck.length,5);assert.equal(state().p,4);assert.equal(storage.get('lc-tutorial-v2'),'true');
run("itemUse('lens')");assert.equal(state().inventory.lens,0);assert.ok(state().scan);
run("itemUse('fuse')");assert.ok(state().pShield);
run("itemUse('coil')");assert.ok(state().boost);
run("s.deck=[1,0,1];playerAct('attack')");assert.equal(state().d,2);assert.equal(state().turn,'dealer');assert.equal(state().pending.title,'Активный заряд');assert.equal(els.get('actions').hidden,true);assert.equal(els.get('result').hidden,false);
let before=state();run("dealer();playerAct('attack');itemUse('talisman')");assert.deepEqual(state(),before);assert.equal(timedCalls,0);
context=makeContext();run("closeModal()");assert.deepEqual(state(),before);assert.equal(els.get('resultTitle').textContent,'Активный заряд');
run("s.deck=[1,1,1];continueTurn()");assert.equal(state().p,4);assert.equal(state().pShield,false);assert.equal(state().pending.actor,'Дилер · АТАКА');
run("continueTurn()");assert.equal(state().pending,null);assert.equal(els.get('actions').hidden,false);
run("s.deck=[0,1];playerAct('vent')");assert.equal(state().turn,'player');assert.equal(state().ventCount,1);before=state();run("playerAct('attack')");assert.deepEqual(state(),before);run("continueTurn()");assert.equal(state().pending,null);
run("sacrifice('talisman')");assert.equal(state().usedDeal,true);assert.equal(state().inventory.talisman,0);
run("s.d=1;s.deck=[1,0];playerAct('attack')");assert.equal(state().phase,'between');assert.ok(state().pending);run("continueTurn();advance()");assert.equal(state().round,2);assert.equal(state().p,5);
run("s.d=1;s.deck=[1,0];playerAct('attack');continueTurn();advance()");assert.equal(state().round,3);
run("s.d=1;s.deck=[1,0];playerAct('attack')");assert.equal(state().phase,'ended');assert.equal(state().outcome,'win');assert.ok(state().pending);run("continueTurn()");assert.equal(state().pending,null);
run("start('endless');s.round=3;s.d=1;s.deck=[1,0];playerAct('attack')");assert.equal(state().phase,'between');
run("start('nightmare');s.p=1;s.deck=[1,1,1];s.turn='dealer';continueTurn()");assert.equal(state().outcome,'loss');assert.ok(state().pending);
run("start('story');advance();s.ventCount=2;s.fear=20;escape();finish('escape')");assert.equal(state().outcome,'escape');
for(let n=0;n<100;n++){run("start('story')");let i=0;while(state().phase==='play'&&i++<200){run("s.pending||s.turn==='dealer'?continueTurn():playerAct('attack')")}assert.ok(i<200,'duel did not terminate')}
assert.equal(timedCalls,0,'no automatic moves allowed');
console.log('PASS: tutorial, manual progression for every turn, pending result persists after reload, repeat click protected while pending, all items, rounds, 3 outcomes, 3 modes, 100 simulated duels');
