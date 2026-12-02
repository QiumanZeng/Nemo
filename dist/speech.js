'use strict';
// Share an explicit, conversational English voice across the player and preview.
(function(root){
 const synth=root.speechSynthesis;
 const novelty=/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Superstar|Ralph|Trinoids|Whisper|Zarvox/i;
 function numberWords(n){
  const small=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  if(n<20)return small[n];
  if(n<100)return ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'][Math.floor(n/10)]+(n%10?' '+small[n%10]:'');
  if(n<1000)return small[Math.floor(n/100)]+' hundred'+(n%100?' '+numberWords(n%100):'');
  return String(n).split('').map(d=>small[+d]).join(' ');
 }
 function spokenEnglish(text){return text.replace(/\b\d+\b/g,d=>numberWords(Number(d)));}
 function selectVoice(voices){
  const english=voices.filter(v=>/^en[-_]/i.test(v.lang)&&!novelty.test(v.name));
  for(const name of [/^Samantha\b/i,/^Microsoft.*(Jenny|Aria|Sonia|Ava).*Natural/i,/^Google US English$/i,/^Google UK English Female$/i,/^Karen\b/i,/^Moira\b/i,/^Tessa\b/i]){
   const voice=english.find(v=>name.test(v.name));if(voice)return voice;
  }
  return english.find(v=>/natural|enhanced|premium/i.test(v.name))||english.find(v=>v.default)||english[0]||null;
 }
 function ready(){
  if(!synth)return Promise.resolve(null);
  const voice=selectVoice(synth.getVoices());if(voice)return Promise.resolve(voice);
  return new Promise(resolve=>{
   let timer;
   const finish=()=>{clearTimeout(timer);synth.removeEventListener('voiceschanged',changed);resolve(selectVoice(synth.getVoices()));};
   const changed=()=>{if(selectVoice(synth.getVoices()))finish();};
   synth.addEventListener('voiceschanged',changed);timer=setTimeout(finish,1000);changed();
  });
 }
 async function create(text,rate=1){
  const voice=await ready();
  const utterance=new SpeechSynthesisUtterance(spokenEnglish(text));
  if(voice)utterance.voice=voice;
  utterance.lang=voice?.lang||'en-US';
  utterance.rate=Math.min(1.5,Math.max(.75,rate))*1.03;
  utterance.pitch=1.06;utterance.volume=1;
  return utterance;
 }
 if(synth)synth.getVoices();
 root.NemoSpeech={create,selectVoice,spokenEnglish};
})(globalThis);
