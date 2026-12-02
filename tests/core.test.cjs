const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const core=require('../dist/core.js');const c={};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/../dist/data.js','utf8')+';globalThis.steps=STEPS;',c);const steps=c.steps;
test('control intent precedence preserves explicit resume and seek with looping',()=>{for(const [text,want] of [['继续播放','resume'],['退出循环','resume'],['回到打蛋，循环这一步','seek'],['画面里有什么','describe'],['为什么好笑','why'],['暂停视频','pause'],['下一步','next'],['取消','cancel'],['循环这一步','loop'],['嘿 Nemo','wake'],['天气怎么样','unknown']])assert.equal(core.classify(text),want);});
test('ambiguous seasoning request is not silently reduced to first result',()=>{assert.ok(core.findSteps('跳到加入调料',steps).length>1);const match=core.findSteps('回到第一种的调料',steps);assert.equal(match.length,1);assert.equal(match[0].start,61);});
test('next step tracks actual marked boundaries and handles last step',()=>{const egg=core.findSteps('打蛋',steps)[0];assert.equal(egg.start,55);assert.equal(core.nextStep(egg,steps).start,61);assert.equal(core.nextStep(steps.at(-1),steps),null);});
test('all cooking segments have valid media bounds',()=>{for(const s of steps){assert.ok(s.start>=0);assert.ok(s.end>s.start);assert.ok(s.end<=502.55);}});
test('preference types rejected and font/rate clamped',()=>{const p=core.cleanPrefs({sounds:true,captions:'false',captionSize:500,rate:0});assert.equal(p.sounds,true);assert.equal(p.captions,true);assert.equal(p.captionSize,24);assert.equal(p.rate,.75);});
test('ordinal parsing distinguishes candidate index from dish name',()=>{assert.deepEqual(core.parseOrdinal('第六个'),{n:6,kind:'candidate',explicitDish:false});assert.deepEqual(core.parseOrdinal('第六种'),{n:6,kind:'method',explicitDish:false});assert.deepEqual(core.parseOrdinal('第六种做法'),{n:6,kind:'method',explicitDish:true});assert.deepEqual(core.parseOrdinal('sixth'),{n:6,kind:'ordinal',explicitDish:false});assert.deepEqual(core.parseOrdinal('sixth method'),{n:6,kind:'method',explicitDish:true});assert.deepEqual(core.parseOrdinal('sixth candidate'),{n:6,kind:'candidate',explicitDish:false});assert.equal(core.parseOrdinal('天气怎么样'),null);});
test('chapter anchor resolves the named dish step to its seasoning action',()=>{assert.equal(core.chapterAnchor(6,steps).start,431);assert.equal(core.chapterAnchor(2,steps).start,186);assert.equal(core.chapterAnchor(1,steps).start,61);});
test('English commands and step keys resolve to the same cooking anchors',()=>{assert.equal(core.classify('go back to the egg-beating step and loop it'),'seek');assert.equal(core.classify('why is it funny?'),'why');assert.equal(core.classify('what is in the frame?'),'describe');assert.equal(core.classify('next step'),'next');assert.equal(core.classify('continue playing'),'resume');assert.equal(core.classify('pause the video'),'pause');assert.equal(core.classify('loop this step'),'loop');assert.equal(core.classify('hey nemo'),'wake');assert.equal(core.classify('cancel'),'cancel');assert.equal(core.classify('undo jump'),'undo');assert.equal(core.classify('undo'),'undo');assert.equal(core.findSteps('go back to the egg-beating step and loop it',steps)[0].start,70);assert.equal(core.findSteps('go back to where he cracks the eggs and loop it',steps)[0].start,55);assert.equal(core.findSteps('show me when he puts the eggs in the bowl',steps)[0].start,55);assert.equal(core.findSteps('go back to where he cracks the eggs and loop it',steps).length,1);assert.ok(core.findSteps('jump to seasoning',steps).length>1);});
test('spoken method numbers and explicit beginnings use chapter boundaries',()=>{
 const chapters=vm.runInContext('CHAPTERS',c);
 for(const q of ['Go to the beginning of method three','Jump to method 3','method3','Play the third method from the start','跳转到第三种做法开头','跳到method3开头部分']){
  assert.equal(core.classify(q),'seek',q);assert.equal(core.methodStart(q,chapters)?.start,220,q);
 }
 assert.equal(core.methodStart('Go to the beginning of method six',chapters)?.start,385);
 assert.equal(core.methodStart('method 30',chapters),null);
 assert.equal(core.methodStart('method seven',chapters),null);
 assert.equal(core.methodStart('third candidate',chapters),null);
 assert.equal(core.methodStart('seasoning in method three',chapters),null);
 assert.equal(core.methodStart('why method three',chapters),null);
 assert.equal(core.findSteps('Jump to seasoning in method three',steps)[0].start,251);
 assert.equal(core.findSteps('Jump to seasoning in method3',steps).length,1);
 assert.equal(core.nextStep(core.methodStart('method three',chapters),steps).start,229);
});
test('method references preserve control priority and candidate distinctions',()=>{
 assert.equal(core.classify('pause method three'),'pause');
 assert.equal(core.classify('why is method three funny?'),'why');
 assert.equal(core.parseOrdinal('method three').kind,'method');
 assert.equal(core.parseOrdinal('third candidate').kind,'candidate');
});
