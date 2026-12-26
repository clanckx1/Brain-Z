// JAMB CBT Practice: tests, history, leaderboard, owner tools
(()=>{
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let uid=null,timer=null;

const css=el('style',`
#panel{flex:1;min-height:0;overflow-y:auto;padding:16px}
#panel>*{display:block;width:100%;margin:0 0 10px}
#panel h2{font-size:21px}#panel p{white-space:pre-wrap}
#panel button{white-space:pre-wrap}#panel button,#panel select,#panel input{padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:15px;text-align:left}
#panel button.go{background:var(--accent);color:#fff;text-align:center}
#panel button.right{background:#15803d;color:#fff}#panel button.wrong{background:#b91c1c;color:#fff}#panel button.sel{border:3px solid var(--accent)}
header{flex-wrap:wrap;gap:8px}
`);
document.head.append(css);
const panel=el('div');panel.id='panel';$('app').append(panel);
function open(title){clearInterval(timer);panel.replaceChildren(el('h2',title));panel.scrollTop=0}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;panel.append(b);return b}
function select(label,options){panel.append(el('label',label));const s=el('select');options.forEach(o=>s.append(el('option',o)));panel.append(s);return s}
function field(label,value,type){panel.append(el('label',label));const i=el('input');i.type=type||'text';i.value=value||'';panel.append(i);return i}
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
Object.entries(window.BZ_BANK||{}).forEach(([k,v])=>BANK[k]=(BANK[k]||[]).concat(v));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const prep=r=>({q:r[0],a:r[1],opts:shuffle(r.slice(1,5)),why:r[5],topic:r[6]});

const cloud=()=>window.bzCloud;
const week=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return d.toLocaleDateString('en-CA')};
async function refreshBank(){
  if(!cloud())return;
  // students download the shared bank once a day, to save free database reads
  const today=new Date().toLocaleDateString('en-CA');
  if(!cloud().isOwner()&&store.get('bzExtraDay','')===today)return;
  try{store.set('bzExtra',(await cloud().questions()).map(q=>({s:q.subject,r:q.r})));store.set('bzExtraDay',today)}catch(e){console.warn(e.code||e)}
}
const bank=()=>{const all={};for(const k in BANK)all[k]=BANK[k].slice();store.get('bzExtra',[]).forEach(q=>(all[q.s]=all[q.s]||[]).push(q.r));return all};
addEventListener('bzprofile',refreshBank);

function history_(mode){
  open('Result history');
  button('Practice mode',()=>history_('Practice'),mode==='Practice'?'go':'');
  button('Exam mode',()=>history_('Exam'),mode==='Exam'?'go':'');
  const all=store.get('bzScores_'+uid,[]).filter(p=>(p.m||'Practice')===mode).reverse();
  if(!all.length)panel.append(el('p','No '+mode.toLowerCase()+' results yet.'));
  all.forEach(p=>button(`${p.d} — ${p.s}: ${p.n}/${p.t}`,()=>{
    open(`${mode}: ${p.s} ${p.n}/${p.t}`);
    (p.r||[]).forEach(line=>panel.append(el('p',line)));
    if(!p.r)panel.append(el('p','No answers were saved for this old result.'));
    button('Back to history',()=>history_(mode),'go');
  }));
  button('Back',cbt);
}
async function leaders(){
  open('This week\'s leaderboard');
  const status=el('p','Loading...');panel.append(status);button('Back',cbt);
  try{
    const rows=(await cloud().leaders(week())).sort((a,b)=>b.pct-a.pct).slice(0,20);
    status.textContent=rows.length?rows.map((r,i)=>`${i+1}. ${r.name} — ${r.pct}%`).join('\n'):'No scores yet. Take an English, Mathematics or 4-subject exam to join.';
  }catch(e){status.textContent='Leaderboard is not ready yet.'}
}

const GROUPS={
  'General':['English','Mathematics','Civic Education'],
  'Science':['Physics','Chemistry','Biology','Further Mathematics','Agricultural Science','Geography','Computer Studies','Animal Husbandry','Fisheries','Food and Nutrition','Health Education','Physical Education','Technical Drawing','Basic Electricity','Basic Electronics','Auto Mechanics','Building Construction','Woodwork','Metalwork'],
  'Art':['Literature in English','Government','History','Christian Religious Studies','Islamic Religious Studies','Yoruba','Hausa','Igbo','French','Arabic','Visual Art','Music','Home Management','Clothing and Textiles'],
  'Commercial':['Economics','Commerce','Financial Accounting','Book Keeping','Marketing','Office Practice','Insurance','Store Management','Salesmanship','Data Processing']
};
const SUBJECTS=Object.values(GROUPS).flat();
function subjectSelect(label,value,skip){
  panel.append(el('label',label));const s=el('select'),all=bank();
  const extra=Object.keys(all).filter(n=>!SUBJECTS.includes(n));
  Object.entries(extra.length?{...GROUPS,'Added by admin':extra}:GROUPS).forEach(([g,list])=>{
    const have=list.filter(n=>n!==skip&&all[n]?.length);if(!have.length)return;
    const og=el('optgroup');og.label=g;have.forEach(n=>{const o=el('option',n);o.value=n;og.append(o)});s.append(og)});
  s.value=value;if(!s.value)s.selectedIndex=0;panel.append(s);return s;
}
function collect(name,n){
  const all=bank();
  // English carries some novel and literature questions (1 in 5)
  const lit=name==='English'?shuffle((window.BZ_NOVEL||[]).concat((all.English||[]).filter(r=>/novel/i.test(r[6])))).slice(0,Math.round(n/5)):[];
  const seen=new Set(lit.map(r=>r[0]));
  const pool=shuffle(all[name]||[]).filter(r=>!seen.has(r[0])&&seen.add(r[0]));
  return shuffle(pool.slice(0,n-lit.length).concat(lit));
}
function cbt(){
  open('Start a test');
  button('Result history',()=>history_('Practice'));
  button('Weekly leaderboard',leaders);
  panel.append(el('p','Free. These are practice questions, not official JAMB past questions. This app is not part of JAMB.'));
  const how=select('How many subjects',['1 subject','4 subjects (English + 3)']);
  const box=el('div');panel.append(box);box.style.cssText='display:flex;flex-direction:column';
  const size=select('Number of questions',['Full (English 60, others 40)','Short (10 per subject)']);
  const mode=select('Mode',['Practice (answers shown at once)','Exam (timed, answers at the end)']);
  const mins=field('Exam time in minutes (maximum 120)','40','number');mins.min=1;mins.max=120;
  let picks=[];
  function choose(){
    box.replaceChildren();
    const before=panel.childElementCount;
    if(how.selectedIndex===1){
      box.append(el('p','Subject 1: English'));
      picks=['Physics','Chemistry','Biology'].map((v,i)=>subjectSelect('Subject '+(i+2),v,'English'));
    }else picks=[subjectSelect('Subject','English')];
    while(panel.childElementCount>before)box.append(panel.children[before]);
    picks.forEach(p=>p.onchange=time);time();
  }
  function time(){mins.value=how.selectedIndex===1?120:picks[0].value==='English'?60:40}
  how.onchange=choose;choose();
  const status=el('p','');
  button('Start',()=>{
    const names=how.selectedIndex===1?['English',...picks.map(p=>p.value)]:[picks[0].value];
    if(new Set(names).size<names.length){status.textContent='Choose different subjects.';return}
    const qs=[],short=[];
    for(const name of names){
      const n=size.selectedIndex?10:name==='English'?60:40,rows=collect(name,n);
      if(rows.length<n)short.push(`${name}: ${rows.length} of ${n}`);
      qs.push(...rows.map(r=>({...prep(r),sub:name})));
    }
    if(!qs.length){status.textContent='No questions yet for this subject.';return}
    if(short.length&&!confirm('We do not have the full number yet.\n'+short.join('\n')+'\nStart anyway?'))return;
    run(qs,names.length>1?`JAMB: ${names.join(', ')}`:names[0],mode.selectedIndex===1,Math.min(120,Math.max(1,+mins.value||40)));
  },'go');
  panel.append(status);
  if(cloud()?.isOwner())button('Manage app (owner)',manage);
}
function run(qs,subject,exam,minutes){
  let i=0,left=minutes*60,done=false;const picks=[];
  const clock=()=>`Time left ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
  let clockEl;
  function show(){
    const q=qs[i];
    const subs=[...new Set(qs.map(x=>x.sub))],mine=qs.filter(x=>x.sub===q.sub);
    panel.replaceChildren(el('h2',`${q.sub} — ${mine.indexOf(q)+1} of ${mine.length}`));
    if(subs.length>1)subs.forEach(n=>button(n,()=>{i=qs.findIndex(x=>x.sub===n);show()},n===q.sub?'go':''));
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
    const all=store.get('bzScores_'+uid,[]);all.push({d:new Date().toLocaleDateString(),s:subject,n:score,t:qs.length,m:exam?'Exam':'Practice',
      r:qs.map((q,n)=>`${n+1}. ${q.q}\nYour answer: ${picks[n]??'none'}\nCorrect: ${q.a}\n${q.why}`)});store.set('bzScores_'+uid,all.slice(-30));
    if(exam&&(BANK[subject]||new Set(qs.map(q=>q.sub)).size===4)&&qs.length>=10&&cloud()){
      let name=store.get('bzName',null);
      if(name===null){name=(prompt('Nickname for the leaderboard (leave empty to stay off it)')||'').trim().slice(0,20);store.set('bzName',name)}
      if(name)cloud().score(week(),name,Math.round(score*100/qs.length)).catch(e=>console.warn(e.code||e));
    }
    open(`Score: ${score} of ${qs.length}`);
    const subs=[...new Set(qs.map(q=>q.sub))];
    if(subs.length>1)panel.append(el('p',subs.map(n=>`${n}: ${qs.filter((q,k)=>q.sub===n&&picks[k]===q.a).length} of ${qs.filter(q=>q.sub===n).length}`).join('\n')));
    const weak=[...new Set(qs.filter((q,n)=>picks[n]!==q.a).map(q=>q.topic))];
    panel.append(el('p',weak.length?'Topics to revise: '+weak.join(', '):'Excellent, all correct!'));
    qs.forEach((q,n)=>panel.append(el('p',`${n+1}. ${q.q}\nYour answer: ${picks[n]??'none'}\nCorrect: ${q.a}\n${q.why}`)));
    button('Report a wrong question',()=>report(subject+' test: '+qs.map(q=>q.q).join(' | ')));
    button('New test',cbt,'go');
  }
  clearInterval(timer);
  if(exam){const end=Date.now()+left*1000;timer=setInterval(()=>{left=Math.max(0,Math.round((end-Date.now())/1000));if(clockEl)clockEl.textContent=clock();if(!left)finish()},1000)}
  show();
}

async function report(text){
  const note=prompt('What is wrong?');
  if(note===null)return;
  try{await cloud().report(text.slice(0,3000),note.slice(0,500));alert('Report sent. Thank you.')}catch(e){alert('Reports are not ready yet.')}
}
// ---------- Text size and install ----------
const headerButtons=$('mode').parentNode;
const headerButton=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;headerButtons.append(' ',b)};
headerButton('Aa',()=>{store.set('bzSize',(store.get('bzSize',0)+1)%3);size()});
const sizer=el('style');document.head.append(sizer);
function size(){sizer.textContent=`#panel p,#panel button{font-size:${[16,19,22][store.get('bzSize',0)]}px!important}`}
size();
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
if(!matchMedia('(display-mode: standalone)').matches)headerButton('Install',async()=>{
  if(installer){installer.prompt();await installer.userChoice;installer=null;return}
  alert('Open this page in Chrome, tap the ⋮ menu, then tap "Add to Home screen" or "Install app".');
});

// Owner tools
function manage(){
  if(!cloud()?.isOwner())return alert('Owner only.');
  document.getElementById('login').classList.remove('show');
  open('Manage app');
  button('Custom space',custom,'go');button('Add CBT questions',addQ,'go');button('Delete questions',delQ);button('Reports',showReports);button('Users',showUsers);button('Home',cbt);
}
async function load(title,fn){
  open(title);const status=el('p','Loading...');panel.append(status);button('Back',manage);
  try{await fn(status)}catch(e){status.textContent='Not ready: publish the database rules first. ('+(e.code||e.message)+')'}
}
function addQ(){
  open('Add CBT questions');
  const sub=field('Subject (for example Literature)','');
  panel.append(el('p','One question per line:\nquestion | correct | wrong | wrong | wrong | explanation | topic\nOnly add past questions you have permission to use.'));
  const area=el('textarea');area.rows=8;area.style.cssText='padding:12px;border-radius:14px;background:var(--card);color:var(--text);border:1px solid var(--line)';panel.append(area);
  button('Save questions',async()=>{
    const rows=area.value.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r.length===7&&r.every(Boolean));
    if(!sub.value.trim()||!rows.length)return alert('Type a subject and at least one complete line.');
    try{for(const r of rows)await cloud().addQuestion(sub.value.trim(),r);await refreshBank();area.value='';alert(rows.length+' questions saved.')}
    catch(e){alert('Could not save: '+(e.code||e.message))}
  },'go');
  button('Back',manage);
}
function delQ(subject){
  load(typeof subject==='string'?'Delete: '+subject:'Delete questions',async status=>{
    const all=await cloud().questions();
    if(typeof subject!=='string'){
      status.textContent=all.length?'Choose a subject.':'You have not added any.';
      [...new Set(all.map(q=>q.subject))].forEach(n=>button(`${n} (${all.filter(q=>q.subject===n).length})`,()=>delQ(n)));
      return;
    }
    const mine=all.filter(q=>q.subject===subject);
    status.textContent='Tap a question to delete it.';
    const drop=async(ids,msg)=>{if(confirm(msg)){await cloud().delQuestions(ids);await refreshBank();delQ(subject)}};
    button('Delete ALL in '+subject,()=>drop(mine.map(q=>q.id),'Delete every saved question in '+subject+'?'));
    mine.forEach(q=>button(q.r[0]+'  ✓ '+q.r[1],()=>drop([q.id],'Delete this question?')));
  });
}
function showReports(){
  load('Reports',async status=>{
    const all=await cloud().reports();status.textContent=all.length?'Tap a report to delete it.':'No reports.';
    all.forEach(r=>button(r.note+'\n'+r.text.slice(0,300),async()=>{if(confirm('Delete this report?')){await cloud().delReport(r.id);showReports()}}));
  });
}
function showUsers(){
  load('Users',async status=>{
    const all=await cloud().users();status.textContent=all.length+' users. Tap one to change.';
    all.forEach(u=>button(`${u.email}${u.blocked?' — BLOCKED':''}`,()=>{
      open(u.email);
      button(u.blocked?'Unblock':'Block',async()=>{await cloud().setUser(u.id,{blocked:!u.blocked});showUsers()});
      button('Back',showUsers);
    }));
  });
}
const sf=document.getElementById('sf');
if(sf){const b=el('button','Manage app');b.type='button';b.onclick=manage;sf.prepend(b)}
addEventListener('bzprofile',()=>{
  if(!window.bzProfile?.blocked)return;
  const wall=el('div','This account has been blocked. Contact the owner.','screen');wall.style.zIndex=40;
  const out=el('button','Log out');out.onclick=()=>document.getElementById('logout').click();wall.append(out);document.body.append(wall);
});

addEventListener('bzuser',e=>{
  if(e.detail===uid)return;
  uid=e.detail;cbt();
});
refreshBank();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
// ---------- Owner's custom space ----------
function area(label,value,rows){
  panel.append(el('label',label));const a=el('textarea');a.rows=rows;a.value=value||'';
  a.style.cssText='padding:12px;border-radius:14px;background:var(--card);color:var(--text);border:1px solid var(--line)';panel.append(a);return a;
}
function custom(){
  if(!cloud()?.isOwner())return alert('Owner only.');
  open('Custom space');
  const note=area('Notice shown to everyone (leave empty for none)',window.bzSite?.announce,2);
  button('Save notice',async()=>{
    try{await cloud().saveSite({...window.bzSite,announce:note.value.trim().slice(0,500)});alert('Saved.')}
    catch(e){alert('Could not save. Publish the database rules first. ('+(e.code||e.message)+')')}
  },'go');
  button('Add questions or a new subject',addQ);button('Delete questions',delQ);
  button('Back',manage);
}
const banner=el('div');banner.style.cssText='display:none;padding:8px 14px;background:var(--accent);color:#fff;font-size:14px;white-space:pre-wrap';$('app').before(banner);
addEventListener('bzsite',()=>{const t=window.bzSite?.announce||'';banner.textContent=t;banner.style.display=t?'block':'none'});
cbt();
})();
