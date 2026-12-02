(function(root){
const defaults={wake:true,continuous:true,timeout:'20',tone:'natural',rate:1,length:'balanced',remember:true,control:true,confirm:true,execution:true,loop:'request',description:true,autoIntro:false,descriptionDetail:'main',duck:40,captions:true,layout:'spatial',speaker:true,captionSize:16,captionOpacity:70,sounds:false,markers:true,hold:'600',mood:true,beats:false,intensity:'medium',beatVisual:true,theme:'light',largeText:false,reduced:false,cues:true,orbSize:'standard',history:false,improve:false};
const EN_ORDINALS={first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,'1st':1,'2nd':2,'3rd':3,'4th':4,'5th':5,'6th':6};
const METHOD_NUMBERS={...EN_ORDINALS,one:1,two:2,three:3,four:4,five:5,six:6,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6};
function methodReference(input){
 const q=input.toLowerCase();
 const suffix=q.match(/\b(?:method|version|way)\s*(?:number\s*)?(one|two|three|four|five|six|first|second|third|fourth|fifth|sixth|[1-6](?:st|nd|rd|th)?)(?![a-z0-9])/);
 const prefix=q.match(/\b(first|second|third|fourth|fifth|sixth|[1-6](?:st|nd|rd|th)?)\s+(?:method|version|way)\b/);
 const zh=q.match(/第?\s*([一二三四五六1-6])\s*(?:种(?:做法)?|个做法)/);
 const match=suffix||prefix||zh;
 return match?{n:METHOD_NUMBERS[match[1]]||Number(match[1]),text:match[0]}:null;
}
function methodStart(input,chapters){
 const ref=methodReference(input);if(!ref)return null;
 const q=input.toLowerCase();
 const explicit=/\b(?:beginning|start|begin|from the top)\b|开头|起点|从头|最开始/.test(q);
 const remainder=q.replace(ref.text,'').replace(/\b(?:please|go|jump|skip|back|take|bring|show|me|to|the|play|watch|from|and|loop|repeat|it)\b/g,'').replace(/请|帮我|跳转到|跳到|回到|播放|看一下|循环/g,'').replace(/[\s,.!?，。！？]/g,'');
 if(!explicit&&remainder)return null;
 const c=chapters[ref.n];
 return c?{id:`chapter-${ref.n}`,title:c.name,start:c.start,end:c.end,chapter:ref.n,keys:[]}:null;
}
function classify(input){
 const q=input.toLowerCase().replace(/[，。！？、,.!?\s]/g,'');
 if(/^(hey|hi)?nemo$/.test(q)||/^(嘿|嗨)?nemo$/.test(q))return 'wake';
 if(/cancel|nevermind|stoplistening|取消|不用了|结束对话/.test(q))return 'cancel';
 if(/continue|resume|exitloop|stoploop|继续播放|恢复播放|退出循环/.test(q))return 'resume';
 if(/undo|revert|撤销|撤销跳转/.test(q))return 'undo';
 if(/why|funny|explain|为什么|笑点|好笑|解释/.test(q))return 'why';
 if(/what.*(frame|scene|happening|see)|describe|description|画面|描述|解说|发生了什么|看到了什么/.test(q))return 'describe';
 if(/next(step|segment)?|下一步|下一段|下一个片段/.test(q))return 'next';
 if(/pause|holdon|^stop$|暂停|停一下/.test(q))return 'pause';
 if(methodReference(input))return 'seek';
 if(/goback|jump|seek|locate|backto|egg|season|pan|tomato|plate|回到|跳到|跳转|定位|打蛋|调料|热锅|蛋液|切番茄|出锅/.test(q))return 'seek';
 if(/loop|repeat|循环|重复/.test(q))return 'loop';
 if(/^(play|start)$/.test(q)||/^(播放|开始播放|开始)$/.test(q))return 'play';
 return 'unknown';
}
function findSteps(q,steps){
 const lower=q.toLowerCase();
 let chapter=methodReference(q)?.n??null;
 const zh=lower.match(/第([一二三四五六1-6])种/);
 if(zh)chapter='一二三四五六'.includes(zh[1])?'一二三四五六'.indexOf(zh[1])+1:+zh[1];
 else if(chapter===null){const en=lower.match(/\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th)\b/);if(en)chapter=EN_ORDINALS[en[1]];}
 return steps.filter(s=>(chapter===null||s.chapter===chapter)&&s.keys.some(k=>lower.includes(k.toLowerCase())));
}
function nextStep(step,steps){const index=steps.findIndex(s=>s.id===step?.id);if(index<0&&step)return steps.find(s=>s.start>step.start)||null;return steps[index+1]||null;}
function parseOrdinal(input){
 const zh=input.match(/第?\s*([一二三四五六1-6])\s*(个|种|条)(做法)?/);
 if(zh){const n='一二三四五六'.includes(zh[1])?'一二三四五六'.indexOf(zh[1])+1:+zh[1];const kind=zh[2]==='种'?'method':'candidate';return {n,kind,explicitDish:kind==='method'&&(!!zh[3]||/种做法/.test(input))};}
 const method=methodReference(input);if(method)return {n:method.n,kind:'method',explicitDish:true};
 const en=input.toLowerCase().match(/\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th)\b(?:\s+(method|version|way|candidate|option|item))?/);
 if(en){const n=EN_ORDINALS[en[1]],unit=en[2]||'';if(/method|version|way/.test(unit))return {n,kind:'method',explicitDish:true};if(/candidate|option|item/.test(unit))return {n,kind:'candidate',explicitDish:false};return {n,kind:'ordinal',explicitDish:false};}
 return null;
}
function chapterAnchor(n,steps){const list=steps.filter(s=>s.chapter===n);return list.find(s=>s.keys.includes('调料')||s.keys.includes('调味')||s.keys.includes('seasoning'))||list[0]||null;}
function cleanPrefs(raw){const p={...defaults};for(const k in p)if(typeof raw?.[k]===typeof p[k])p[k]=raw[k];p.captionSize=Math.min(24,Math.max(14,p.captionSize));p.rate=Math.min(1.5,Math.max(.75,p.rate));return p;}
const api={defaults,classify,findSteps,nextStep,parseOrdinal,chapterAnchor,methodReference,methodStart,cleanPrefs};if(typeof module!=='undefined')module.exports=api;else root.NemoCore=api;
})(globalThis);
