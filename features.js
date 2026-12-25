// Brain Z features: CBT, textbooks, voice, saved chat, text size
(()=>{
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let uid=null,timer=null;

const css=el('style',`
#panel{position:fixed;inset:0;z-index:5;background:var(--bg);overflow-y:auto;padding:16px;display:none}
#panel>*{display:block;width:100%;margin:0 0 10px}
#panel h2{font-size:21px}#panel p{white-space:pre-wrap}
#panel button,#panel select,#panel input{padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:15px;text-align:left}
#panel button.go{background:var(--accent);color:#fff;text-align:center}
#panel button.right{background:#15803d;color:#fff}#panel button.wrong{background:#b91c1c;color:#fff}#panel button.sel{border:3px solid var(--accent)}
#tools{display:flex;gap:8px;overflow-x:auto;padding:8px 12px 0}
#tools button,.say{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:5px 11px;white-space:nowrap}
.say{margin-top:6px;font-size:12px}
header{flex-wrap:wrap;gap:8px}
@media print{body>*:not(#panel){display:none!important}body{height:auto}#panel{position:static;overflow:visible;background:#fff;color:#000}#panel button{display:none!important}}
`);
document.head.append(css);
const panel=el('div');panel.id='panel';document.body.append(panel);
function open(title){clearInterval(timer);panel.replaceChildren(el('h2',title));panel.style.display='block';panel.scrollTop=0}
function close(){clearInterval(timer);panel.style.display='none'}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;panel.append(b);return b}
function select(label,options){panel.append(el('label',label));const s=el('select');options.forEach(o=>s.append(el('option',o)));panel.append(s);return s}
function field(label,value,type){panel.append(el('label',label));const i=el('input');i.type=type||'text';i.value=value||'';panel.append(i);return i}
async function ai(prompt){
  if(!window.askAI)throw new Error('AI is still loading. Try again.');
  return window.askAI(prompt,null,{alone:true});
}

// ---------- CBT (original practice questions, not past questions) ----------
// format: [question, correct, wrong, wrong, wrong, explanation, topic]
const BANK={
English:[
['Choose the word nearest in meaning to "abundant".','plentiful','scarce','costly','distant','"Abundant" means present in large amounts.','Synonyms'],
['Choose the word opposite in meaning to "ancient".','modern','old','broken','famous','"Ancient" means very old, so its opposite is "modern".','Antonyms'],
['She ___ to school every day.','goes','go','going','gone','A singular subject takes "goes" in the simple present.','Agreement'],
['Neither of the boys ___ present.','was','were','are','have','"Neither of" is normally treated as singular in formal English.','Agreement'],
['Which word is a noun?','honesty','quickly','bright','run','"Honesty" names a quality.','Parts of speech'],
['He is good ___ Mathematics.','at','in','on','with','We say "good at" a subject or skill.','Prepositions'],
['The plural of "child" is ___.','children','childs','childes','childrens','"Child" has an irregular plural.','Plurals'],
['Choose the correctly spelt word.','necessary','neccessary','necesary','neccesary','One "c" and two "s".','Spelling'],
['If I ___ rich, I would build a school.','were','am','will be','have been','Unreal conditions use "were".','Tenses'],
['They have lived here ___ 2015.','since','for','from','during','"Since" is used with a starting point.','Prepositions']
],
Mathematics:[
['What is 15% of 200?','30','15','20','35','15/100 × 200 = 30.','Percentages'],
['Solve: 3x + 5 = 20','5','3','15','8','3x = 15, so x = 5.','Algebra'],
['What is the area of a rectangle 8 cm by 5 cm?','40 cm²','13 cm²','26 cm²','80 cm²','Area = length × breadth = 40.','Mensuration'],
['Simplify: 2³ × 2²','32','16','64','10','Add the powers: 2⁵ = 32.','Indices'],
['The sum of angles in a triangle is ___.','180°','90°','270°','360°','Interior angles of a triangle add up to 180°.','Geometry'],
['Find the mean of 4, 6, 8, 10.','7','6','8','28','(4+6+8+10) ÷ 4 = 7.','Statistics'],
['What is 3/4 + 1/8?','7/8','4/12','1/2','5/8','3/4 = 6/8, and 6/8 + 1/8 = 7/8.','Fractions'],
['A fair die is thrown once. The probability of an even number is ___.','1/2','1/6','1/3','2/3','2, 4 and 6 are three of six outcomes.','Probability'],
['Factorise: x² − 9','(x−3)(x+3)','(x−9)(x+1)','(x−3)(x−3)','x(x−9)','Difference of two squares.','Algebra'],
['A car travels 150 km in 3 hours. Its speed is ___.','50 km/h','45 km/h','147 km/h','450 km/h','Speed = 150 ÷ 3 = 50.','Speed']
]};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const prep=r=>({q:r[0],a:r[1],opts:shuffle(r.slice(1,5)),why:r[5],topic:r[6]});

function cbt(){
  open('CBT Practice');
  panel.append(el('p','These are original practice questions, not official WAEC, NECO or JAMB past questions.'));
  const sub=select('Subject',['English','Mathematics']);
  const mode=select('Mode',['Practice (answers shown at once)','Exam (timed, answers at the end)']);
  const mins=field('Exam time in minutes','10','number');
  button('Start',()=>run(shuffle(BANK[sub.value]).map(prep),sub.value,mode.selectedIndex===1,Math.min(180,Math.max(1,+mins.value||10))),'go');
  panel.append(el('p','Or let the AI write questions for any subject (uses one message; check them, AI can be wrong).'));
  const any=field('Subject or topic','Literature in English');
  const body=select('Exam style',['WAEC','NECO','JAMB','WAEC GCE','NECO GCE']);
  const go=button('Make AI questions',async()=>{
    go.disabled=true;go.textContent='Writing questions...';
    try{
      const t=await ai(`Write 10 original multiple choice questions in the style of Nigeria's ${body.value} exam on: ${any.value}. Do not copy real past questions. Reply with only a JSON array. Each item is an array of 7 strings: question, correct option, wrong option, wrong option, wrong option, short explanation, topic.`);
      const found=t.match(/\[[\s\S]*\]/);
      if(!found)throw new Error(t.slice(0,200));
      const list=JSON.parse(found[0]).filter(r=>Array.isArray(r)&&r.length===7);
      if(!list.length)throw new Error('No questions came back. Try again.');
      run(list.map(r=>prep(r.map(String))),any.value,mode.selectedIndex===1,Math.min(180,Math.max(1,+mins.value||10)));
    }catch(e){go.disabled=false;go.textContent='Make AI questions';panel.append(el('p','Could not make questions: '+e.message))}
  },'go');
  const past=store.get('bzScores_'+uid,[]);
  if(past.length)panel.append(el('h2','Past results'),el('p',past.slice(-5).reverse().map(p=>`${p.d}  ${p.s}: ${p.n}/${p.t}`).join('\n')));
  button('Back to chat',close);
}
function run(qs,subject,exam,minutes){
  let i=0,left=minutes*60,done=false;const picks=[];
  const clock=()=>`Time left ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
  let clockEl;
  function show(){
    const q=qs[i];
    panel.replaceChildren(el('h2',`${subject} — ${i+1} of ${qs.length}`));
    if(exam){clockEl=el('p',clock());panel.append(clockEl)}
    panel.append(el('p',q.q));
    const buttons=q.opts.map(o=>button(o,()=>{
      if(!exam&&picks[i]!=null)return;
      picks[i]=o;
      if(exam){buttons.forEach(b=>b.classList.toggle('sel',b.textContent===o));return}
      mark();
    }));
    function mark(){
      buttons.forEach(b=>{if(b.textContent===q.a)b.classList.add('right');else if(b.textContent===picks[i])b.classList.add('wrong')});
      const why=el('p',q.why);buttons[3].after(why);
    }
    if(picks[i]!=null){if(exam)buttons.forEach(b=>b.classList.toggle('sel',b.textContent===picks[i]));else mark()}
    if(i>0)button('Previous',()=>{i--;show()});
    if(i<qs.length-1)button('Next',()=>{i++;show()},'go');
    button('Finish',()=>{if(confirm('Finish now?'))finish()},'go');
    button('Quit',()=>{if(confirm('Quit without saving?'))cbt()});
  }
  function finish(){
    if(done)return;done=true;clearInterval(timer);
    const score=qs.filter((q,n)=>picks[n]===q.a).length;
    const all=store.get('bzScores_'+uid,[]);all.push({d:new Date().toLocaleDateString(),s:subject,n:score,t:qs.length});store.set('bzScores_'+uid,all.slice(-30));
    open(`Score: ${score} of ${qs.length}`);
    const weak=[...new Set(qs.filter((q,n)=>picks[n]!==q.a).map(q=>q.topic))];
    panel.append(el('p',weak.length?'Topics to revise: '+weak.join(', '):'Excellent, all correct!'));
    qs.forEach((q,n)=>panel.append(el('p',`${n+1}. ${q.q}\nYour answer: ${picks[n]??'none'}\nCorrect: ${q.a}\n${q.why}`)));
    button('New test',cbt,'go');button('Back to chat',close);
  }
  clearInterval(timer);
  if(exam){const end=Date.now()+left*1000;timer=setInterval(()=>{left=Math.max(0,Math.round((end-Date.now())/1000));if(clockEl)clockEl.textContent=clock();if(!left)finish()},1000)}
  show();
}

// ---------- Textbooks: one chapter per message, save as PDF ----------
function textbook(){
  open('Create a textbook');
  const topic=field('Subject or topic','');
  const level=field('Class or level','SS2');
  const count=select('Number of chapters (one message each)',['1','2','3','4','5']);
  const go=button('Write it',async()=>{
    if(!topic.value.trim())return alert('Type a subject first.');
    const name=topic.value.trim(),cls=level.value,total=+count.value,done=[];
    open(name+' ('+cls+')');
    const status=el('p','Writing chapter 1...');panel.append(status);
    button('Back to chat',close);
    for(let n=1;n<=total;n++){
      status.textContent=`Writing chapter ${n} of ${total}...`;
      try{
        const t=await ai(`Write chapter ${n} of ${total} of a textbook on "${name}" for ${cls}. ${done.length?'Earlier chapters: '+done.join('; ')+'. Do not repeat them.':''} Start with the chapter title, explain clearly with examples, and end with 5 review questions and answers. Plain text only.`);
        if(!panel.contains(status))return;
        if(/^(You have used|Please log in)/.test(t)){status.textContent=t;return}
        done.push(t.split('\n')[0].slice(0,80));
        status.before(el('p',t));
      }catch(e){status.textContent='Stopped: '+e.message;return}
    }
    status.textContent='Finished. Check it for mistakes before using it.';
    button('Save as PDF',()=>window.print(),'go');
  },'go');
  panel.append(el('p','Long books (hundreds of pages) are not available yet.'));
  button('Back to chat',close);
}

// ---------- Tools row, voice, read aloud, text size, saved chat ----------
const chat=$('chat'),box=$('box');
const tools=el('div');tools.id='tools';document.querySelector('nav').before(tools);
const tool=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;tools.append(b)};
document.querySelectorAll('nav button').forEach(b=>{
  if(b.textContent==='Practise CBT')b.onclick=cbt;
  if(b.textContent==='Create a textbook')b.onclick=textbook;
});
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
tool('🎤 Speak',()=>{
  if(!Speech)return alert('Voice typing does not work in this browser. Open Brain Z in Chrome.');
  const r=new Speech();r.lang='en-NG';
  r.onresult=e=>{box.value=e.results[0][0].transcript;box.focus()};
  r.onerror=e=>alert('Voice did not work: '+e.error);
  r.start();
});
tool('Text size',()=>{const n=(store.get('bzSize',0)+1)%3;store.set('bzSize',n);size()});
const sizer=el('style');document.head.append(sizer);
function size(){sizer.textContent=`.msg,#panel p{font-size:${[16,19,22][store.get('bzSize',0)]}px}`}
size();
tool('Clear chat',()=>{
  if(!confirm('Clear this chat?'))return;
  store.set('bzChat_'+uid,[]);location.reload();
});

const textOf=m=>[...m.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('');
function speakButton(m){
  if(m.classList.contains('me')||m.querySelector('.say')||textOf(m)==='Typing...'||!window.speechSynthesis)return;
  const b=el('button','🔊 Listen','say');b.type='button';
  b.onclick=()=>{if(speechSynthesis.speaking)return speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(textOf(m)))};
  m.append(b);
}
let ready=false;
function save(){
  if(!ready||!uid)return;
  const list=[...chat.children].slice(1).filter(m=>textOf(m)!=='Typing...').map(m=>[textOf(m),m.classList.contains('me')?1:0,m.querySelector('.time')?.textContent||'']);
  store.set('bzChat_'+uid,list.slice(-60));
}
new MutationObserver(()=>{[...chat.children].forEach(speakButton);save()}).observe(chat,{childList:true});
[...chat.children].forEach(speakButton);
addEventListener('bzuser',e=>{
  if(e.detail===uid)return;
  uid=e.detail;ready=false;
  [...chat.children].slice(1).forEach(m=>m.remove());
  if(!uid){close();return}
  store.get('bzChat_'+uid,[]).forEach(([text,me,time])=>{
    const m=el('div',text,'msg'+(me?' me':''));m.append(el('span',time,'time'));chat.append(m);
  });
  ready=true;chat.scrollTop=chat.scrollHeight;
});
})();
