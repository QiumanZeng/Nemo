'use strict';
const $=id=>document.getElementById(id),STORAGE='nemo-next-settings-v1';
let prefs={...NemoCore.defaults};try{prefs=NemoCore.cleanPrefs(JSON.parse(localStorage.getItem(STORAGE)||'{}'));}catch{}
const sourceData={
 bird:{title:'Bird song',text:'Short, bright bird calls come from the upper right of the frame.',x:76,y:24},
 bell:{title:'Bell',text:'Clear, evenly spaced bells ring from the clock tower on the left, some distance away.',x:23,y:40},
 car:{title:'Traffic',text:'A vehicle passes on the road, its low engine sound moving from near to far.',x:61,y:65}
};
const scenes={
 cook:{kind:'COOK ALONG / 01',title:'Leave your hands to the cooking.',copy:'Go back to a step and follow along.\nYou set the pace.',foot:'Video: 美食作家王刚R · BV1Py4y1S7EF\nChapter and action times are manually annotated.',duration:502.55,examples:['Go back to where he cracks the eggs and loop it','Next step','Continue playing'],steps:STEPS},
 cat:{kind:'HEAR THE PICTURE / 02',title:'The picture can be heard.',copy:'Details you cannot see\ncan be described, one line at a time.',foot:'Video: 大苟教教教 · BV1tmh16dEGU\nPreset description; no live AI.',duration:31.74,examples:['What is in the frame?','Why is it funny?','Continue playing'],steps:[{id:'cat-0',title:'Two ice cubes',start:0,end:10,keys:['ice','ice cube','cubes','冰块'],chapter:0},{id:'cat-1',title:'Dancing with the ice',start:10,end:20,keys:['dance','dancing','跳舞'],chapter:0},{id:'cat-2',title:'The beat repeats',start:20,end:31.74,keys:['beat','music','节拍'],chapter:0}]},
 street:{kind:'FIND THE SOUNDS / 03',title:'Every sound leaves a trace.',copy:'See the dialogue, and see the sound.\nPause for a moment and explore.',foot:'Original geometric animation · dialogue and sounds are preset annotations\nTurn on B, pause, then tap or hold a sound source.',duration:15,examples:['Pause the video','What is in the frame?','Continue playing'],steps:[{id:'street-0',title:'Walk to the square',start:0,end:5,keys:['square','walk','广场'],chapter:0},{id:'street-1',title:'Spot the clock tower',start:5,end:10,keys:['clock','tower','钟楼'],chapter:0},{id:'street-2',title:'The hour chimes',start:10,end:15,keys:['bell','chime','钟声'],chapter:0}]}
};
let scene='cook',playing=false,clock=0,loopStep=null,onceStep=null,replyTimer,renderKey='',clean=false,question=false,savedVolume=null,lastTick=performance.now();
let commandEntry=null,dialogEntry=null,undoState=null;
const video=$('video'),catVideo=$('catVideo');
const media=()=>scene==='cook'?video:scene==='cat'?catVideo:null;
const duration=()=>{const m=media();return m?(Number.isFinite(m.duration)?m.duration:scenes[scene].duration):15;};
const time=()=>{const m=media();return m?m.currentTime:clock;};
const activeStep=()=>scenes[scene].steps.find(s=>time()>=s.start&&time()<s.end)||(scene==='cook'?CHAPTERS.map((c,i)=>({id:`chapter-${i}`,title:c.name,start:c.start,end:c.end,chapter:i})).find(c=>time()>=c.start&&time()<c.end):null)||scenes[scene].steps[0];
const fmt=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
function status(text){$('status').textContent=text;}
function savePrefs(){try{localStorage.setItem(STORAGE,JSON.stringify(prefs));}catch{status('This setting is active, but the browser could not save your preference.');}applyPrefs();}
function applyPrefs(){
 document.body.classList.toggle('dark',prefs.theme==='dark'||prefs.theme==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
 document.body.classList.toggle('large-text',prefs.largeText);
 document.body.classList.toggle('reduced',prefs.reduced);
 $('orb').classList.toggle('small',prefs.orbSize==='small');
 document.querySelectorAll('[data-pref]').forEach(b=>{const label={captions:'Dialogue captions',sounds:'Scene sounds',beats:'Music beat'}[b.dataset.pref];b.setAttribute('aria-label',label);b.setAttribute('aria-checked',prefs[b.dataset.pref]);b.textContent=prefs[b.dataset.pref]?'On':'Off';});
 document.querySelectorAll('[data-quick]').forEach(b=>b.checked=prefs[b.dataset.quick]);
 renderKey='';renderOverlays();
 $('settingsFrame').contentWindow?.postMessage({type:'nemo-sync',value:prefs},location.origin);
}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==$('settingsFrame').contentWindow||e.data?.type!=='nemo-preferences')return;prefs=NemoCore.cleanPrefs(e.data.value);applyPrefs();status('Settings applied to the player.');});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyPrefs);
function setPlaying(on){const m=media();if(m){if(on)m.play().catch(()=>{playing=false;render();status('Playback did not start. Tap play to try again.');});else m.pause();}else{playing=on;if(on&&clock>=duration())clock=0;render();}}
function seek(value){const v=Math.max(0,Math.min(duration(),value)),m=media();if(m)m.currentTime=v;else clock=v;renderKey='';render();}
function restoreSound(){const m=media();if(savedVolume!==null&&m)m.volume=savedVolume;savedVolume=null;question=false;}
function resume(){stopSpeech();restoreSound();loopStep=null;onceStep=null;setPlaying(true);render();}
function captureState(){return {scene,time:time(),playing,loopStep:loopStep?{...loopStep}:null,onceStep:onceStep?{...onceStep}:null,question,savedVolume};}
function applyState(s){
 if(!s||s.scene!==scene)return false;
 const m=media();
 const same=Math.abs(time()-s.time)<0.05&&playing===s.playing&&(loopStep?.id||null)===(s.loopStep?.id||null)&&(onceStep?.id||null)===(s.onceStep?.id||null)&&question===s.question&&savedVolume===s.savedVolume;
 stopSpeech();pendingChoices=null;
 if(same)return true;
 loopStep=s.loopStep?{...s.loopStep}:null;onceStep=s.onceStep?{...s.onceStep}:null;question=!!s.question;
 if(question){savedVolume=s.savedVolume;if(savedVolume!==null&&m)m.volume=savedVolume*prefs.duck/100;}
 else{if(savedVolume!==null&&m)m.volume=savedVolume;savedVolume=null;}
 if(m){m.currentTime=Math.max(0,Math.min(duration(),s.time));playing=!!s.playing;if(playing)m.play().catch(()=>{playing=false;render();});else m.pause();}
 else{clock=Math.max(0,Math.min(duration(),s.time));playing=!!s.playing;}
 renderKey='';render();return true;
}
function updateUndoButton(){const b=$('undoJump');if(!b)return;b.hidden=!undoState;if(undoState)b.setAttribute('aria-label',`Undo jump, return to ${fmt(undoState.time)}`);}
function buildChapterList(){
 const list=$('chapterList');list.replaceChildren();
 CHAPTERS.forEach((chapter,index)=>{
  const group=document.createElement('details');group.open=index===1;
  const summary=document.createElement('summary');summary.append(document.createTextNode(chapter.name));
  const stamp=document.createElement('time');stamp.textContent=fmt(chapter.start);summary.append(stamp);group.append(summary);
  const steps=document.createElement('div');steps.className='chapter-steps';
  STEPS.filter(step=>step.chapter===index).forEach(step=>{
   const button=document.createElement('button');button.type='button';button.className='chapter-step';button.dataset.stepId=step.id;
   const timeLabel=document.createElement('time');timeLabel.textContent=fmt(step.start);
   const title=document.createElement('span');title.textContent=step.title;button.append(timeLabel,title);
   button.onclick=()=>{if(scene!=='cook')return;chooseStep(step,'jump');button.focus({preventScroll:true});};
   steps.append(button);
  });
  group.append(steps);list.append(group);
 });
}
function updateChapterList(){
 $('chapterPanel').hidden=scene!=='cook';if(scene!=='cook')return;
 const current=activeStep().id;
 $('chapterList').querySelectorAll('[data-step-id]').forEach(button=>{
  if(button.dataset.stepId===current)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
 });
}
function undoJump(){if(!undoState)return;const s=undoState;undoState=null;updateUndoButton();applyState(s);tell('Jump undone. Back to the previous viewing state.',{speak:false});$('play').focus({preventScroll:true});}
function cancelChoices(){const entry=pendingChoices?.entry;pendingChoices=null;$('reply').hidden=true;$('replyActions').hidden=true;$('choices').replaceChildren();if(entry)applyState(entry);status('Choice cancelled. Playback state preserved.');$('typeOpen').focus({preventScroll:true});}
function render(){
 const t=time();
 $('playState').textContent=question?'Paused · Describing':loopStep?`${playing?'Looping':'Paused'} · ${loopStep.title}`:playing?'Playing':'Paused';
 $('segment').textContent=activeStep().title;
 $('play').textContent=playing?'Ⅱ':'▶';
 $('play').setAttribute('aria-label',playing?'Pause video':'Play video');
 $('surface').setAttribute('aria-label',playing?'Pause video':'Play video');
 $('time').textContent=fmt(t);$('duration').textContent=fmt(duration());
 $('progress').max=duration();$('progress').value=t;
 $('animation').classList.toggle('moving',playing);
 renderOverlays();updateUndoButton();updateChapterList();
}
function renderOverlays(){
 const t=time(),frame=Math.min(2,Math.floor(t/5));
 const key=[scene,frame,playing,prefs.captions,prefs.sounds,prefs.beats,prefs.layout,activeStep().id,clean].join('|');
 if(key===renderKey)return;renderKey=key;
 const captions=$('captions');captions.className='captions '+prefs.layout;captions.replaceChildren();
 if(prefs.captions){
  let lines;
  if(scene==='street'){
   lines=[['Speaker A','This way.'],['Speaker B','I’m following.']];
   if(frame===1)lines=[['Speaker A','There is a clock tower ahead.'],['Speaker B','Let’s take a look.']];
   if(frame===2)lines=[['Speaker A','Listen, the hour bell.'],['Speaker B','It is coming from the square.']];
  }else if(scene==='cat')lines=[['Music cue',activeStep().title]];
  else lines=[['Action cue · manual annotation',activeStep().title]];
  if(prefs.layout==='bottom')lines=[[lines.map(l=>prefs.speaker?l[0]:'').filter(Boolean).join(' / '),lines.map(l=>l[1]).join('  ')]];
  lines.forEach((l,i)=>{const c=document.createElement('div');c.className='caption'+(i?' second':'');c.style.fontSize=prefs.captionSize+'px';c.style.background=`rgba(9,29,56,${prefs.captionOpacity/100})`;if(prefs.speaker){const tag=document.createElement('small');tag.textContent=l[0];c.append(tag);}c.append(document.createTextNode(l[1]));captions.append(c);});
 }
 const sounds=$('sounds');sounds.replaceChildren();
 if(prefs.sounds){
  if(scene==='cook'){if(!playing)addSoundText('No scene-sound annotations for this video; try the street scene.');}
  else if(playing){addSoundText(scene==='cat'?(prefs.mood?'Music · light, regular beat':'Ice cubes · crisp'):frame===2?'Bell · distant echo':frame===1?'Traffic · near to far':'Bird song · upper right');}
  else if(prefs.markers){
   const sources=scene==='cat'?{ice:{title:'Ice cubes',text:'The two ice cubes in the cat’s paws click together, a crisp sound that matches the repeated “ice” in the music.',x:25,y:40}}:sourceData;
   Object.values(sources).forEach(s=>{
    const b=document.createElement('button');b.className='sound-marker';b.style.left=`calc(${s.x}% - 37px)`;b.style.top=`calc(${s.y}% - 37px)`;b.textContent=s.title;
    const small=document.createElement('small');small.textContent='Tap or hold';b.append(small);
    b.setAttribute('aria-label',`${s.title}. Tap, hold, or press Enter for details.`);
    let hold,start,opened=false;
    const cancel=()=>clearTimeout(hold);
    const open=()=>{cancel();opened=true;$('detailTitle').textContent=s.title;$('detailText').textContent=s.text;openDialog('detailDialog');};
    b.onpointerdown=e=>{if(e.button!==0)return;opened=false;start=[e.clientX,e.clientY];hold=setTimeout(open,+prefs.hold);};
    b.onpointermove=e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>12)cancel();};
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,cancel));
    b.onclick=()=>{const wasOpened=opened;opened=false;if(!wasOpened)open();};
    b.oncontextmenu=e=>e.preventDefault();
    b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
    sounds.append(b);
   });
  }
 }
 $('beat').hidden=!(prefs.beats&&prefs.beatVisual&&playing&&scene!=='cook');
}
function addSoundText(t){const el=document.createElement('div');el.className='sound-text';el.textContent=t;$('sounds').append(el);}
function tell(text,{speak=true,speechText=null,choices=[],sticky=false,cancel=false}={}){
 clearTimeout(replyTimer);$('reply').hidden=false;
 $('replyStage').textContent=choices.length?'Choose a target':'NEMO · '+(question?'Description':'Reply');
 $('replyText').textContent=prefs.length==='short'&&!choices.length?text.split('.')[0]+'.':text;
 $('choices').replaceChildren();
 choices.forEach(({label,action})=>{const b=document.createElement('button');b.textContent=label;b.onclick=action;$('choices').append(b);});
 if(cancel){$('replyActions').hidden=false;}else{$('replyActions').hidden=true;}
 const first=$('choices').querySelector('button:not(.choice-cancel)');if(first)first.focus({preventScroll:true});
 if(!prefs.execution&&!choices.length&&!question)$('reply').hidden=true;
 if(speak&&prefs.confirm)say(speechText||(prefs.length==='short'?text.split('.')[0]+'.':text));
 if(!sticky&&!choices.length)replyTimer=setTimeout(()=>$('reply').hidden=true,10000);
 status(text);
}
function chooseStep(s,q,entry=null){
 const before=entry||captureState();stopSpeech();restoreSound();
 const explicitOnce=/play once|only once/i.test(q);
 loopStep=!explicitOnce&&(/loop|repeat/i.test(q)||prefs.loop==='loop')?s:null;
 onceStep=!loopStep&&(explicitOnce||prefs.loop==='once')?s:null;
 seek(s.start);setPlaying(true);pendingChoices=null;undoState=before;updateUndoButton();
 tell(`Back to ${s.title}${loopStep?'. Looping. Say “next step” when ready.':'. Playing.'}`,{speak:false});
 $('play').focus({preventScroll:true});
}
let pendingChoices=null;
function chapterLabel(s){return CHAPTERS[s.chapter]?CHAPTERS[s.chapter].name.split(' · ')[0]:'';}
function findNamedItem(n,items){return items.find(s=>s.chapter===n)||null;}
function confirmAmbiguous(n,pending){
 const byName=findNamedItem(n,pending.items),byIndex=pending.items[n-1]||null;
 const word=['first','second','third','fourth','fifth','sixth'][n-1]||n;
 if(!byName||!byIndex||byName===byIndex)return false;
 pendingChoices={items:[byName,byIndex],query:pending.query,entry:pending.entry,mode:'index'};
 tell(`“${word}” can mean two different clips. Choose one:`,{sticky:true,cancel:true,choices:[
  {label:`A. ${chapterLabel(byName)} · ${byName.title}  ${fmt(byName.start)}`,action:()=>chooseStep(byName,pending.query,pending.entry)},
  {label:`B. Candidate ${n} · ${chapterLabel(byIndex)} · ${byIndex.title}  ${fmt(byIndex.start)}`,action:()=>chooseStep(byIndex,pending.query,pending.entry)}
 ]});
 return true;
}
function command(raw,{entry=null,source='text'}={}){
 const q=raw.trim();
 if(!q){if(entry)applyState(entry);tell('Type a command first, or close this dialog.');return;}
 stopSpeech();
 const start=pendingChoices?.entry||entry||captureState();
 const intent=NemoCore.classify(q);
 if(['seek','loop','next','pause','play'].includes(intent)&&!prefs.control&&source==='voice'){applyState(start);tell('Voice control is off. Turn it on in Nemo Settings, or type a command.');return;}
 const methodStart=scene==='cook'&&intent==='seek'?NemoCore.methodStart(q,CHAPTERS):null;
 if(methodStart&&(!pendingChoices||/\b(beginning|start|begin|from the top)\b|开头|起点|从头|最开始/i.test(q))){chooseStep(methodStart,q,start);return;}
 if(pendingChoices){
  const choice=NemoCore.parseOrdinal(q);
  if(choice){
   const pending=pendingChoices;
   if(choice.kind==='candidate'||scene!=='cook'){
    const item=pending.items[choice.n-1];if(item){chooseStep(item,pending.query,pending.entry);return;}
   }else{
    const byName=findNamedItem(choice.n,pending.items),byIndex=pending.items[choice.n-1]||null;
    if(choice.kind==='ordinal'&&byName&&byIndex&&byName!==byIndex){confirmAmbiguous(choice.n,pending);return;}
    const item=byName||byIndex;if(item){chooseStep(item,pending.query,pending.entry);return;}
   }
  }
 }
 pendingChoices=null;
 if(intent==='undo'){if(undoState)undoJump();else{applyState(start);tell('There is no jump to undo.');}return;}
 if(intent==='wake'){awake=true;armTimeout();tell('I’m here. Go ahead.',{speak:false});return;}
 if(intent==='cancel'){pendingChoices=null;awake=false;stopSpeech();$('reply').hidden=true;applyState(start);status('Conversation ended. Playback and loop state are preserved.');return;}
 if(intent==='resume'){resume();pendingChoices=null;tell('Okay, continuing. Loop and Q&A ended.',{speak:false});return;}
 if(intent==='pause'){setPlaying(false);tell('Video paused. Say “continue playing” when ready.');return;}
 if(intent==='play'){restoreSound();setPlaying(true);tell('Playing.',{speak:false});return;}
 if(intent==='loop'){const before=start;onceStep=null;loopStep=activeStep();seek(loopStep.start);setPlaying(true);undoState=before;updateUndoButton();tell(`Looping: ${loopStep.title}.`,{speak:false});return;}
 if(intent==='next'){
  const next=NemoCore.nextStep(loopStep||activeStep(),scenes[scene].steps);
  if(!next){applyState(start);tell('This is the last segment. Say “continue playing” to end the loop.');return;}
  const before=start,looping=!!loopStep;restoreSound();onceStep=onceStep?next:null;loopStep=looping?next:null;seek(next.start);setPlaying(true);undoState=before;updateUndoButton();
  tell(`Moved to ${next.title}${looping?', still looping.':'.'}`,{speak:false});return;
 }
 if(intent==='seek'){
  let matches=NemoCore.findSteps(q,scenes[scene].steps);
  if(!matches.length){applyState(start);tell('No matching clip. '+(scene==='cook'?'Try “go back to where he cracks the eggs” or “go back to the first seasoning”.':'Try asking about the scene.'));return;}
  if(matches.length>1){
   pendingChoices={items:matches,query:q,entry:start};
   tell(`Found ${matches.length} clips. Say the number or tap one.`,{speechText:`Found ${matches.length} related clips. ${matches.map((s,i)=>`${i+1}, ${scene==='cook'?CHAPTERS[s.chapter].name.split(' · ')[0]+', ':''}${s.title}`).join('; ')}. Say the number.`,sticky:true,cancel:true,choices:matches.map((s,i)=>({label:`${i+1}. ${scene==='cook'?CHAPTERS[s.chapter].name.split(' · ')[0]+' · ':''}${s.title}  ${fmt(s.start)}`,action:()=>chooseStep(s,q,start)}))});
   return;
  }
  chooseStep(matches[0],q,start);return;
 }
 if(intent==='describe'||intent==='why'){
  if(!prefs.description){applyState(start);tell('Scene description is off. Turn it on in Nemo Settings.');return;}
  if(intent==='why'&&scene==='cook'){applyState(start);tell('This cooking demo uses manual action cues and cannot answer arbitrary why questions. Ask about the current step or say “continue playing”.');return;}
  if(intent==='why'&&scene==='cat'&&!/funny|joke|humou?r/i.test(q)){applyState(start);tell('This scene supports questions like “Why is it funny?”. Try that, or say “continue playing”.');return;}
  if(intent==='why'&&scene==='street'&&!/bell|clock|street|sound|source/i.test(q)){applyState(start);tell('This street scene supports sound-source and scene questions. Try “Where is the bell coming from?”, or say “continue playing”.');return;}
  const m=media();
  if(savedVolume===null&&m)savedVolume=m.volume;
  setPlaying(false);if(m&&savedVolume!==null)m.volume=savedVolume*prefs.duck/100;
  question=true;
  let text;
  if(scene==='cat')text=intent==='why'?'The joke is in the sound–picture match: the music repeats “ice”, and the cat really holds ice cubes while dancing, turning the sound into a visible action.':prefs.descriptionDetail==='full'?'In the centre, a small pale cat stands upright, holding one ice cube in each paw and swaying to the music. The background is white.':'A small cat holds two ice cubes and dances to the music.';
  else if(scene==='street')text=intent==='why'?'This street demo links the clock tower in the picture to the sound source on the left. Turn on scene sounds, pause, and explore the source.':'Two people stand on either side of the street. There is a clock tower on the left, a bird in the upper right, and a vehicle passing on the road.';
  else text=`This is a tomato-and-egg tutorial. The current annotated action is: ${activeStep().title}.${prefs.descriptionDetail==='full'?' The video shows six methods; you can name a method or action to jump to it.':''}`;
  render();tell(text,{sticky:true,speak:false});say(text);return;
 }
 applyState(start);
 tell('I couldn’t match that to an action. Try “pause the video”, “loop this step”, or “what is in the frame?”. Playback state is unchanged.');
}
function switchScene(id){
 if(!scenes[id])return;
 stopMic();stopSpeech();video.pause();catVideo.pause();restoreSound();
 scene=id;clock=0;loopStep=null;onceStep=null;pendingChoices=null;commandEntry=null;dialogEntry=null;undoState=null;playing=false;clean=false;
 $('player').classList.remove('clean');$('clean').setAttribute('aria-pressed','false');$('reply').hidden=true;
 const s=scenes[id],isCook=id==='cook',isCat=id==='cat';
 video.hidden=!isCook;catVideo.hidden=!isCat;$('animation').hidden=id!=='street';
 if(isCook){if(video.getAttribute('src')!=='assets/cooking.mp4'){video.src='assets/cooking.mp4';video.load();}video.poster='assets/poster.jpg';try{video.currentTime=0;}catch{}}
 if(isCat){if(catVideo.getAttribute('src')!=='assets/cat.mp4'){catVideo.src='assets/cat.mp4';catVideo.load();}catVideo.poster='assets/cat-poster.jpg';try{catVideo.currentTime=0;}catch{}}
 if(id==='street')$('animation').innerHTML=videoScene('deaf');else $('animation').innerHTML='';
 $('sceneKind').textContent=s.kind;$('sceneTitle').textContent=s.title;$('sceneCopy').innerText=s.copy;$('sceneFoot').innerText=s.foot;
 $('mediaBadge').textContent=isCook?'Real video · 08:22':isCat?'Real video · 00:31':'Animation · 00:15';
 $('examples').replaceChildren();
 s.examples.forEach(text=>{const b=document.createElement('button');b.textContent='“'+text+'”';b.onclick=()=>command(text);$('examples').append(b);});
 document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===id));
 renderKey='';render();updateUndoButton();
 status(isCook?'Tap play, or try “Go back to where he cracks the eggs and loop it”.':isCat?'Ask what is happening, or why it is funny.':'Content and sounds use preset annotations.');
 if(prefs.autoIntro&&prefs.description)command('What is in the frame?');
}
function openDialog(id){stopMic();stopSpeech();setPlaying(false);if(id!=='commandDialog'&&!dialogEntry)dialogEntry=captureState();$(id).showModal();}
function closeDialog(id,{restore=true}={}){
 const d=$(id);if(!d||!d.open)return;d.close();if(!restore)return;
 if(id==='commandDialog'){if(commandEntry){const s=commandEntry;commandEntry=null;applyState(s);}return;}
 if(!document.querySelector('dialog[open]')&&dialogEntry){const s=dialogEntry;dialogEntry=null;applyState(s);}
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d.id);});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(d.id);}});});
function quick(){if(!dialogEntry)dialogEntry=captureState();applyPrefs();openDialog('quickDialog');}
function fullSettings(){if(!dialogEntry)dialogEntry=captureState();if($('quickDialog').open)closeDialog('quickDialog',{restore:false});$('settingsFrame').src='settings.html#home';$('settingsFrame').contentWindow?.postMessage({type:'nemo-sync',value:prefs},location.origin);openDialog('settingsDialog');}
$('orb').onclick=quick;$('quickOpen').onclick=quick;$('allSettings').onclick=fullSettings;$('fullFromQuick').onclick=fullSettings;$('helpOpen').onclick=()=>openDialog('helpDialog');
$('typeOpen').onclick=()=>{commandEntry=captureState();$('command').setCustomValidity('');openDialog('commandDialog');$('command').focus();};
$('commandForm').onsubmit=e=>{e.preventDefault();const input=$('command'),text=input.value;if(!text.trim()){input.setCustomValidity('Type a command first, or close this dialog.');input.reportValidity();return;}input.setCustomValidity('');const entry=commandEntry;commandEntry=null;closeDialog('commandDialog',{restore:false});command(text,{entry,source:'text'});};
$('command').addEventListener('input',()=>$('command').setCustomValidity(''));
$('undoJump').onclick=undoJump;$('cancelChoices').onclick=cancelChoices;
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>switchScene(b.dataset.scene));
document.querySelectorAll('[data-pref]').forEach(b=>b.onclick=()=>{prefs[b.dataset.pref]=!prefs[b.dataset.pref];savePrefs();const label={captions:'Dialogue captions',sounds:'Scene sounds',beats:'Music beat'}[b.dataset.pref];status(`${label} ${prefs[b.dataset.pref]?'on':'off'}${b.dataset.pref==='beats'?'. The beat is shown while animated scenes play.':'.'}`);});
document.querySelectorAll('[data-quick]').forEach(b=>b.onchange=()=>{prefs[b.dataset.quick]=b.checked;savePrefs();});
$('play').onclick=$('surface').onclick=()=>{stopSpeech();restoreSound();setPlaying(!playing);};
$('progress').oninput=e=>{loopStep=null;onceStep=null;restoreSound();seek(+e.target.value);};
$('mute').onclick=()=>{const m=media();if(!m)return;m.muted=!m.muted;$('mute').textContent=m.muted?'Muted':'Sound';$('mute').setAttribute('aria-pressed',m.muted);$('mute').setAttribute('aria-label',m.muted?'Unmute':'Mute');if(scene==='street')status('This animation has no real audio track; sound information is shown as text.');};
$('clean').onclick=()=>{clean=!clean;$('player').classList.toggle('clean',clean);$('clean').textContent=clean?'Show helpers':'Clean view';$('clean').setAttribute('aria-pressed',clean);status(clean?'Helper overlays hidden; the Nemo entry and sound feedback remain available.':'Helper overlays restored.');};
function wireVideo(el,sceneId){
 el.addEventListener('play',()=>{if(scene===sceneId){playing=true;render();}});
 el.addEventListener('pause',()=>{if(scene===sceneId){playing=false;render();}});
 el.addEventListener('loadedmetadata',()=>{if(scene===sceneId)render();});
 el.addEventListener('error',()=>{if(scene===sceneId)status(sceneId==='cook'?'Video failed to load. Check assets/cooking.mp4.':'Video failed to load. Check assets/cat.mp4.');});
 el.addEventListener('timeupdate',()=>{
  if(scene!==sceneId)return;
  if(loopStep&&el.currentTime>=loopStep.end)el.currentTime=loopStep.start;
  if(onceStep&&el.currentTime>=onceStep.end){el.pause();onceStep=null;status('This segment has finished playing.');}
  render();
 });
 el.addEventListener('ended',()=>{if(scene!==sceneId)return;if(loopStep){el.currentTime=loopStep.start;el.play().catch(()=>{});}else{playing=false;render();}});
}
wireVideo(video,'cook');wireVideo(catVideo,'cat');
setInterval(()=>{const now=performance.now(),delta=(now-lastTick)/1000;lastTick=now;if(scene==='street'&&playing){clock+=Math.min(delta,.5);if(onceStep&&clock>=onceStep.end){clock=onceStep.end;onceStep=null;playing=false;}if(loopStep&&clock>=loopStep.end)clock=loopStep.start;else if(clock>=duration()){clock=duration();playing=false;}render();}},100);
// Microphone sessions only begin with an explicit click. No recording is stored.
let recognition=null,micEnabled=false,awake=false,sessionTimer=null,restartTimer=null,speaking=false,speechVolume=null,speechToken=0,micGeneration=0;
function micUI(text){$('mic').classList.toggle('active',micEnabled);$('orb').classList.toggle('listening',micEnabled&&!speaking);$('mic').setAttribute('aria-label',micEnabled?'Turn off microphone':'Turn on microphone');$('voiceLabel').textContent=text||'Tell Nemo where to go';$('voiceHint').textContent=micEnabled?'Tap the microphone again to stop':'Tap the microphone or type a command';}
const WAKE_GREETING=/^(hey|hi|hello|ok|okay|嘿|嗨|海|黑)[\s,，.。!?！？]*/i;
const WAKE_NAME=/^(nemo|nimo|neemo|memo|糯米|(?:尼|妮|泥|你|呢|内|奈)(?:莫|摩|膜|默|茉|摸|模))[\s,，.。!?！？]*/i;
function stripWake(text){let s=text,matched=false;for(let i=0;i<2;i++){if(WAKE_GREETING.test(s))s=s.replace(WAKE_GREETING,'');if(WAKE_NAME.test(s)){s=s.replace(WAKE_NAME,'');matched=true;}}return {rest:s.trim(),matched};}
function armTimeout(){clearTimeout(sessionTimer);if(micEnabled)sessionTimer=setTimeout(()=>{stopMic();status('No new command for a while. The microphone is off; the current loop stays.');},(+prefs.timeout||20)*1000);}
function stopMic(){micEnabled=false;awake=false;micGeneration++;clearTimeout(sessionTimer);clearTimeout(restartTimer);if(recognition){recognition.onend=null;try{recognition.abort();}catch{}recognition=null;}micUI();}
function stopSpeech(){speechToken++;speaking=false;if(speechVolume!==null){const m=media();if(m)m.volume=speechVolume;speechVolume=null;}if('speechSynthesis'in window)speechSynthesis.cancel();if(micEnabled){armTimeout();scheduleRecognition();}}
async function say(text){if(!('speechSynthesis'in window))return;stopSpeech();const token=speechToken;speaking=true;const m=media();speechVolume=m?m.volume:null;if(m)speechVolume=m.volume,m.volume=speechVolume*prefs.duck/100;clearTimeout(sessionTimer);if(recognition)try{recognition.abort();}catch{}const u=await NemoSpeech.create(text,prefs.rate);if(token!==speechToken)return;const done=()=>{if(token!==speechToken)return;speaking=false;const mm=media();if(speechVolume!==null&&mm){mm.volume=speechVolume;speechVolume=null;}if(micEnabled){armTimeout();scheduleRecognition();}};u.onend=done;u.onerror=done;speechSynthesis.speak(u);}
function scheduleRecognition(){clearTimeout(restartTimer);restartTimer=setTimeout(()=>{if(micEnabled&&!speaking&&!recognition)startRecognition();},350);}
function startRecognition(){
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){stopMic();status('This browser does not support speech recognition. Type a command or use an example.');return;}
 const generation=micGeneration,r=new R();recognition=r;r.lang='en-US';r.continuous=true;r.interimResults=true;
 r.onstart=()=>{if(generation!==micGeneration)return;micUI(awake?'Listening…':'Microphone on. Say “Hey Nemo” or “Hey, Neemo”.');armTimeout();};
 r.onresult=e=>{
  if(generation!==micGeneration||speaking)return;armTimeout();
  for(let i=e.resultIndex;i<e.results.length;i++){
   const text=e.results[i][0].transcript.trim();$('voiceLabel').textContent=text||'Listening…';
   if(!e.results[i].isFinal)continue;
   if(!awake&&prefs.wake){
    const w=stripWake(text);
    if(!w.matched){status(`Waiting for “Hey Nemo” or “Hey, Neemo”. Heard: “${text}”`);continue;}
    awake=true;command(w.rest||'Hey Nemo',{source:'voice'});
   }else{
    const w=stripWake(text);command(w.matched?(w.rest||'Hey Nemo'):text,{source:'voice'});
   }
   if(!prefs.continuous){stopMic();break;}
  }
 };
 r.onerror=e=>{if(generation!==micGeneration)return;if(e.error==='aborted'||e.error==='no-speech')return;const messages={'not-allowed':'Microphone permission was not granted. Allow it in the browser, or type a command.','audio-capture':'No microphone was found. Connect one and try again.','network':'The speech service could not connect. Check the network, or type a command.','service-not-allowed':'The browser does not allow the speech service. Type a command.'};stopMic();status(messages[e.error]||'Speech recognition did not finish. Try again.');};
 r.onend=()=>{if(generation!==micGeneration)return;recognition=null;if(micEnabled&&!speaking)scheduleRecognition();};
 try{r.start();}catch{recognition=null;stopMic();status('The microphone could not start. Tap it again to retry.');}
}
$('mic').onclick=()=>{if(micEnabled){stopMic();stopSpeech();status('Microphone off.');return;}stopSpeech();micEnabled=true;awake=!prefs.wake;status('Allow microphone access. Say “Hey Nemo” or “Hey, Neemo”. Your browser may process speech online; Nemo does not store recordings.');startRecognition();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMic();stopSpeech();setPlaying(false);}});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(document.querySelector('dialog[open]'))return;
 if(pendingChoices){e.preventDefault();cancelChoices();return;}
 stopMic();stopSpeech();
});
$('settingsFrame').addEventListener('load',()=>$('settingsFrame').contentWindow?.postMessage({type:'nemo-sync',value:prefs},location.origin));
buildChapterList();applyPrefs();switchScene('cook');
