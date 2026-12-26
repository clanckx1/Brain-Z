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
#panel button{white-space:pre-wrap}#panel button,#panel select,#panel input{padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:15px;text-align:left}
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
async function ai(prompt,cbtCall){
  if(!window.askAI)throw new Error('AI is still loading. Try again.');
  return window.askAI(prompt,null,{alone:true,cbt:!!cbtCall});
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
  panel.append(el('label',label));const s=el('select');
  const extra=Object.keys(bank()).filter(n=>!SUBJECTS.includes(n));
  Object.entries(extra.length?{...GROUPS,'Added by admin':extra}:GROUPS).forEach(([g,list])=>{
    const og=el('optgroup');og.label=g;list.filter(n=>n!==skip).forEach(n=>og.append(el('option',n)));s.append(og)});
  s.value=value;panel.append(s);return s;
}
async function collect(name,style,n,fresh,say){
  const key='bzAI_'+style+'_'+name,own=bank()[name]||[];
  let pool=fresh?[]:shuffle(own.concat(store.get(key,[]))),tries=0;
  // English always carries some literature questions (1 in 5)
  const lit=name==='English'?shuffle(style==='JAMB'?(window.BZ_NOVEL||[]).concat((bank().English||[]).filter(r=>/novel/i.test(r[6]))):bank()['Literature in English']||[]).slice(0,Math.round(n/5)):[];
  n-=lit.length;
  const seen=new Set();pool=pool.filter(r=>!seen.has(r[0])&&seen.add(r[0]));
  while(pool.length<n&&tries++<5){
    say(`${name}: ${pool.length} of ${n} questions ready. Writing more...`);
    const t=await ai(`Write ${Math.min(40,n-pool.length)} original multiple choice questions on ${name} in the style of Nigeria's ${style} exam. Do not copy real past questions. Do not repeat these: ${pool.slice(-40).map(r=>r[0].slice(0,50)).join('; ')}. Reply with only a JSON array. Each item is an array of 7 strings: question, correct option, wrong option, wrong option, wrong option, short explanation, topic.`,true);
    const found=t.match(/\[[\s\S]*\]/);
    if(!found)throw new Error(t.slice(0,200));
    const list=JSON.parse(found[0]).filter(r=>Array.isArray(r)&&r.length===7).map(r=>r.map(String)).filter(r=>!seen.has(r[0])&&seen.add(r[0]));
    pool=pool.concat(list);store.set(key,store.get(key,[]).concat(list).slice(-200));
  }
  return shuffle(pool.slice(0,n).concat(lit));
}
function cbt(){
  open('CBT Practice');
  button('Result history',()=>history_('Practice'));
  button('Weekly leaderboard',leaders);
  panel.append(el('p','Practice questions, not official WAEC, NECO or JAMB past questions.'));
  if(new Date().toLocaleDateString('en-CA')<=freeUntil())panel.append(el('p','🎉 CBT is free until '+freeUntil()+'. It does not use your daily messages.'));
  const style=select('Exam',['JAMB','WAEC','NECO','WAEC GCE','NECO GCE']);
  const how=select('How many subjects',['1 subject','4 subjects (English + 3)']);
  const box=el('div');panel.append(box);box.style.cssText='display:flex;flex-direction:column';
  const size=select('Number of questions',['Full (English 60, others 40)','Short (10 per subject)']);
  const mode=select('Mode',['Practice (answers shown at once)','Exam (timed, answers at the end)']);
  const mins=field('Exam time in minutes (maximum 120)','40','number');mins.min=1;mins.max=120;
  const fresh=select('Questions',['Use saved questions first','Make new AI questions']);
  let picks=[];
  function choose(){
    const four=how.selectedIndex===1,keep=panel.querySelector;
    box.replaceChildren();
    const before=panel.childElementCount;
    if(four){
      box.append(el('p','Subject 1: English'));
      picks=['Physics','Chemistry','Biology'].map((v,i)=>subjectSelect('Subject '+(i+2),v,'English'));
    }else picks=[subjectSelect('Subject','English')];
    while(panel.childElementCount>before)box.append(panel.children[before]);
    picks.forEach(p=>p.onchange=time);time();
  }
  function time(){mins.value=how.selectedIndex===1?120:picks[0].value==='English'?60:40}
  how.onchange=choose;choose();
  panel.append(el('p','When there are not enough saved questions, the AI writes them. This needs internet. After the free CBT period it uses messages (a full 4-subject test can use 5). AI can be wrong.'));
  const status=el('p','');
  const go=button('Start',async()=>{
    const names=how.selectedIndex===1?['English',...picks.map(p=>p.value)]:[picks[0].value];
    if(new Set(names).size<names.length){status.textContent='Choose different subjects.';return}
    go.disabled=true;
    const qs=[],short=[];
    for(const name of names){
      const n=size.selectedIndex?10:name==='English'?60:40;
      let rows=[];
      try{rows=await collect(name,style.value,n,fresh.selectedIndex===1,t=>status.textContent=t)}
      catch(e){
        rows=shuffle((bank()[name]||[]).concat(store.get('bzAI_'+style.value+'_'+name,[]))).slice(0,n);
        if(!rows.length){go.disabled=false;status.textContent=`Could not make ${name} questions: ${e.message}`;return}
      }
      if(!panel.contains(status))return;
      if(rows.length<n)short.push(`${name}: ${rows.length} of ${n}`);
      qs.push(...rows.map(r=>({...prep(r),sub:name})));
    }
    if(!qs.length){go.disabled=false;status.textContent='No questions came back. Try again.';return}
    if(short.length&&!confirm('Not all questions are ready.\n'+short.join('\n')+'\nStart anyway?')){go.disabled=false;return}
    run(qs,names.length>1?`${style.value}: ${names.join(', ')}`:names[0],mode.selectedIndex===1,Math.min(120,Math.max(1,+mins.value||40)));
  },'go');
  panel.append(status);
  button('Back to chat',close);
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
    button('New test',cbt,'go');button('Back to chat',close);
  }
  clearInterval(timer);
  if(exam){const end=Date.now()+left*1000;timer=setInterval(()=>{left=Math.max(0,Math.round((end-Date.now())/1000));if(clockEl)clockEl.textContent=clock();if(!left)finish()},1000)}
  show();
}

// ---------- Textbooks: one chapter per message, save as PDF ----------
const getJSON=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error(r.status);return r.json()};
const enc=encodeURIComponent;
window.bzLookup=async q=>{
  q=q.slice(0,200);
  const [w,d]=await Promise.allSettled([
    getJSON(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc(q)}&gsrlimit=2&prop=extracts&exintro=1&explaintext=1&exlimit=2&format=json&origin=*`),
    getJSON(`https://api.duckduckgo.com/?q=${enc(q)}&format=json&no_html=1&skip_disambig=1`)]);
  const out=[];
  if(d.status==='fulfilled'&&d.value.AbstractText)out.push({from:'DuckDuckGo',title:d.value.Heading||q,text:d.value.AbstractText.slice(0,700)});
  if(w.status==='fulfilled')Object.values(w.value.query?.pages||{}).sort((a,b)=>a.index-b.index).forEach(p=>{if(p.extract)out.push({from:'Wikipedia',title:p.title,text:p.extract.slice(0,700)})});
  return out;
};
function saveText(name,text){
  const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.download=(name.replace(/[^\p{L}\p{N} ]+/gu,'').trim()||'textbook')+'.txt';document.body.append(a);a.click();a.remove();
}
function textbook(){
  open('Create a textbook');
  button('Find free textbooks',findBooks,'go');
  const saved=store.get('bzBook_'+uid,null);
  if(saved)button('Open my last book: '+saved.name,()=>writeBook(saved));
  const topic=field('Subject or topic','');
  const level=field('Class or level','SS2');
  const count=select('Number of chapters',['1','2','3','5','10','15','20','30']);count.value='3';
  const long=select('Chapter length',['Normal (1 message per chapter)','Long (3 messages per chapter)']);
  button('Write it',()=>{
    if(!topic.value.trim())return alert('Type a subject first.');
    writeBook({name:topic.value.trim(),cls:level.value,total:+count.value,parts:long.selectedIndex?3:1,text:[],heads:[]});
  },'go');
  panel.append(el('p','The AI writes one part at a time. Keep this page open. Free users have 10 messages a day, and you can continue the same book later.'));
  button('Back to chat',close);
}
function writeBook(book){
  const full=book.total*book.parts;
  open(book.name+' ('+book.cls+')');
  const status=el('p','');panel.append(status);
  button('Back to chat',close);
  const body=el('div');status.before(body);book.text.forEach(t=>body.append(el('p',t)));
  const resume=button('Continue writing',run_,'go');
  button('Save as PDF',()=>window.print());
  button('Download as text file',()=>saveText(book.name,`${book.name} (${book.cls})\n\n${book.text.join('\n\n')}`));
  async function run_(){
    resume.style.display='none';
    while(book.text.length<full){
      const i=book.text.length,n=Math.floor(i/book.parts)+1,part=i%book.parts+1;
      status.textContent=`Writing chapter ${n} of ${book.total}${book.parts>1?`, part ${part} of ${book.parts}`:''}...`;
      const what=book.parts===1?'Start with the chapter title, explain clearly with examples, and end with 5 review questions and answers.':
        ['Write only the first part: the chapter title, introduction and main ideas, in detail.','Write only the middle part: deeper explanation with many worked examples. Do not repeat the introduction.','Write only the last part: applications, a summary, and 10 review questions with answers.'][part-1];
      try{
        const t=await ai(`Write chapter ${n} of ${book.total} of a textbook on "${book.name}" for ${book.cls}. ${book.heads.length?'Earlier chapters: '+book.heads.join('; ')+'. Do not repeat them. ':''}${part>1?'This chapter so far ends with: '+book.text[i-1].slice(-600)+' ':''}${what} Plain text only.`);
        if(!panel.contains(status))return;
        if(/^(You have used|Please log in|This account)/.test(t)){status.textContent=t;resume.style.display='';return}
        book.text.push(t);if(part===1)book.heads.push(t.split('\n')[0].slice(0,80));
        body.append(el('p',t));store.set('bzBook_'+uid,book);
      }catch(e){status.textContent='Stopped: '+e.message;resume.style.display='';return}
    }
    status.textContent='Finished. Check it for mistakes before using it.';
  }
  if(book.text.length>=full){resume.style.display='none';status.textContent='Finished. Check it for mistakes before using it.'}
  else if(book.text.length)status.textContent=`${book.text.length} of ${full} parts written.`;
  else run_();
}
function findBooks(){
  open('Find free textbooks');
  const q=field('Book title or subject','');
  const out=el('div');
  const go=button('Search',async()=>{
    const term=q.value.trim();if(!term)return alert('Type a title or subject.');
    go.disabled=true;out.replaceChildren(el('p','Searching... this can take some seconds.'));
    const res=await Promise.allSettled([
      getJSON(`https://openlibrary.org/search.json?q=${enc(term)}&has_fulltext=true&limit=20&fields=title,author_name,ebook_access,ia`).then(j=>j.docs.filter(d=>d.ebook_access==='public'&&d.ia?.length).slice(0,8).map(d=>({title:d.title,by:d.author_name?.[0],links:[['Open and download',`https://archive.org/details/${enc(d.ia[0])}`]]}))),
      getJSON(`https://gutendex.com/books/?search=${enc(term)}`).then(j=>j.results.slice(0,8).map(x=>({title:x.title,by:x.authors?.[0]?.name,links:[['Download EPUB',x.formats['application/epub+zip']],['Read online',x.formats['text/html']]].filter(l=>l[1])}))),
      getJSON(`https://en.wikibooks.org/w/api.php?action=query&list=search&srsearch=${enc(term)}&srlimit=8&format=json&origin=*`).then(j=>j.query.search.map(x=>({title:x.title,by:'Wikibooks',links:[['Read online','https://en.wikibooks.org/wiki/'+enc(x.title.replace(/ /g,'_'))]]})))]);
    go.disabled=false;out.replaceChildren();
    const found=res.flatMap(r=>r.status==='fulfilled'?r.value:[]);
    if(!found.length)out.append(el('p',res.every(r=>r.status==='rejected')?'Search failed. Check your network and try again.':'No free book found. Try a shorter word.'));
    found.forEach(f=>{
      const p=el('p',f.title+(f.by?' — '+f.by:'')+'\n');
      f.links.forEach(([label,href])=>{const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener';a.style.marginRight='18px';p.append(a)});
      out.append(p);
    });
  },'go');
  panel.append(el('p','Only free, legal books. Many are old, and most new school textbooks are not free.'),out);
  button('Back',textbook);
}

// ---------- Tools row, voice, read aloud, text size, saved chat ----------
const chat=$('chat'),box=$('box');
const tools=el('div');tools.id='tools';document.querySelector('nav').before(tools);
const tool=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;tools.append(b)};
document.querySelectorAll('nav button').forEach(b=>{
  if(b.textContent==='Practise CBT')b.onclick=cbt;
  if(b.textContent==='Create a textbook')b.onclick=textbook;
  if(b.textContent==='See plans')b.onclick=()=>window.bzPlans();
});
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
tool('🎤 Speak',()=>{
  if(!Speech)return alert('Voice typing does not work in this browser. Open Brain Z in Chrome.');
  const r=new Speech();r.lang='en-NG';
  r.onresult=e=>{box.value=e.results[0][0].transcript;box.focus()};
  r.onerror=e=>alert('Voice did not work: '+e.error);
  r.start();
});
tool('About me',()=>{
  const k='bzAbout_'+uid;let old='';try{old=localStorage.getItem(k)||''}catch(e){}
  const t=prompt('Tell Brain Z about you (name, school, course, level). Saved on this phone only.',old);
  if(t===null)return;
  try{localStorage.setItem(k,t.trim().slice(0,600));alert('Saved.')}catch(e){alert('Could not save on this browser.')}
});
tool('🎨 Create image',async()=>{
  const what=(prompt('Describe the picture you want')||'').trim();
  if(!what)return;
  add('Create image: '+what,true);
  const wait=add('Thinking...'),spin=document.createElement('span');spin.className='spin';wait.prepend(spin);
  try{
    const r=await window.bzImage(what);wait.remove();
    if(!r.url)return add(r.note||'I could not make that picture. Try again.');
    const img=new Image();img.alt=what;img.src=r.url;
    await img.decode();
    let url=r.url;
    if(!r.real){const c=document.createElement('canvas');c.width=c.height=800;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,800,800);g.drawImage(img,0,0,800,800);url=c.toDataURL('image/png');img.src=url}
    const m=add(r.real?'Here is your picture.':'Here is a simple drawing. Real photo-style images are not switched on yet.'),a=el('a','⬇ Download');
    a.href=url;a.download='brainz-image.png';a.style.display='block';m.prepend(img,a);chat.scrollTop=chat.scrollHeight;
  }catch(e){console.error(e);wait.remove();add('I could not make that picture: '+String(e.message||e).slice(0,200))}
});
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
if(!matchMedia('(display-mode: standalone)').matches)tool('📲 Install app',async()=>{
  if(installer){installer.prompt();await installer.userChoice;installer=null;return}
  alert('Open Brain Z in Chrome, tap the ⋮ menu, then tap "Add to Home screen" or "Install app".');
});
tool('👥 Invite friends',invite);
tool('Text size',()=>{const n=(store.get('bzSize',0)+1)%3;store.set('bzSize',n);size()});
const sizer=el('style');document.head.append(sizer);
function size(){sizer.textContent=`.msg,#panel p{font-size:${[16,19,22][store.get('bzSize',0)]}px}`}
size();
tool('Clear chat',()=>{
  if(!confirm('Clear this chat?'))return;
  store.set('bzChat_'+uid,[]);location.reload();
});

async function report(text){
  const note=prompt('What is wrong?');
  if(note===null)return;
  try{await cloud().report(text.slice(0,3000),note.slice(0,500));alert('Report sent. Thank you.')}catch(e){alert('Reports are not ready yet.')}
}
let searching=false;
tool('🌐 Search: off',()=>{});
const sb=tools.lastChild;
sb.onclick=()=>{searching=!searching;window.bzSearch=searching;sb.textContent='🌐 Search: '+(searching?'on':'off')};

// Owner tools
function manage(){
  if(!cloud()?.isOwner())return alert('Owner only.');
  document.getElementById('login').classList.remove('show');
  open('Manage Brain Z');
  button('Custom space',custom,'go');button('Add CBT questions',addQ,'go');button('Delete questions',delQ);button('Reports',showReports);button('Users',showUsers);button('Back to chat',close);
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
  panel.append(el('p','Or choose a photo or PDF of questions and let the AI type them out. Check every answer.'));
  const file=field('Document','', 'file');file.accept='image/*,application/pdf';
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    if(f.size>10*1024*1024)return alert('Choose a file under 10 MB.');
    area.value='Reading...';
    try{area.value=await window.askAI('Copy the multiple choice questions in this file. One per line, exactly: question | correct | wrong | wrong | wrong | short explanation | topic. No other text.',f,{alone:true})}catch(e){area.value='';alert(e.message)}
  };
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
    all.forEach(u=>button(`${u.email}\n${u.plan}${u.blocked?' — BLOCKED':''}`,()=>{
      open(u.email);
      const plan=select('Plan (free of charge)',['free','standard','pro','ultra']);plan.value=u.plan;
      button('Save plan',async()=>{await cloud().setUser(u.id,{plan:plan.value});showUsers()},'go');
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

const textOf=m=>[...m.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('');
function speakButton(m){
  if(m.classList.contains('me')||m.querySelector('.say')||textOf(m)==='Thinking...'||!window.speechSynthesis)return;
  const b=el('button','🔊 Listen','say');b.type='button';
  b.onclick=()=>{if(speechSynthesis.speaking)return speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(textOf(m)))};
  m.append(b);
  const rb=el('button','⚑ Report','say');rb.type='button';rb.onclick=()=>report(textOf(m));m.append(rb);
  if(window.bzSuggest){
    const f=el('iframe');f.sandbox='allow-popups allow-popups-to-escape-sandbox';f.srcdoc='<base target="_blank">'+window.bzSuggest;
    f.style.cssText='width:100%;height:60px;border:0;display:block;margin-top:6px';m.append(f);window.bzSuggest=null;
  }
}
let ready=false;
function save(){
  if(!ready||!uid)return;
  const list=[...chat.children].slice(1).filter(m=>textOf(m)!=='Thinking...').map(m=>[textOf(m),m.classList.contains('me')?1:0,m.querySelector('.time')?.textContent||'']);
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
refreshBank();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
// ---------- Plans ----------
window.bzPlans=()=>{
  open('Plans');
  [['Free — $0',['10 messages a day','Chat, photos, videos and PDF questions','CBT practice and textbooks (uses messages)']],
   ['Standard — $2.99 a month',['No 10-message limit','Everything in Free']],
   ['Pro — $6.99 a month',['Everything in Standard','Help building apps, websites and AI, with code']],
   ['Ultra — $14.99 a month',['Everything in Pro','Super Answer (coming later)']]].forEach(([name,list])=>{
    panel.append(el('h3',name),el('p',list.map(x=>'• '+x).join('\n')));
    if(!name.startsWith('Free'))button('Subscribe',()=>{const pay=window.bzSite?.pay;
      alert(pay?pay+'\n\nAfter paying, send your proof and your Brain Z email. Your plan is turned on after it is checked.':'Payments are not ready yet. Please check back soon.')},'go');
  });
  panel.append(el('p','Prices are proposed. CBT plans will come separately. Google also has its own usage limits.'));
  button('Back to chat',close);
};

// Ask the AI for a batch of new questions and save them for everyone
async function makePack(name,style,k){
  const have=bank()[name]||[],seen=new Set(have.map(r=>r[0]));
  const t=await ai(`Write ${k} original multiple choice questions on ${name} in the style of Nigeria's ${style} exam. Only include facts you are sure of. Do not copy real past questions. Do not repeat these: ${shuffle(have).slice(0,60).map(r=>r[0].slice(0,50)).join('; ')}. Reply with only a JSON array. Each item is an array of 7 strings: question, correct option, wrong option, wrong option, wrong option, short explanation, topic.`);
  const found=t.match(/\[[\s\S]*\]/);
  if(!found)throw new Error(t.slice(0,200));
  const list=JSON.parse(found[0]).filter(r=>Array.isArray(r)&&r.length===7).map(r=>r.map(String)).filter(r=>new Set(r.slice(1,5)).size===4&&!seen.has(r[0])&&seen.add(r[0]));
  if(list.length)await cloud().addPack(name,list);
  return list;
}
// ---------- Free CBT, invites, owner's custom space ----------
function freeUntil(){return window.bzSite?.freeCbtUntil||'2027-03-31'}
async function invite(){
  open('Invite friends');
  const link=location.origin+location.pathname+'?ref='+uid;
  panel.append(el('p','Each friend who creates a new account with your link gives you 5 extra messages (up to 20 friends).'),el('p',link));
  button('Share my link',async()=>{
    try{if(navigator.share)await navigator.share({title:'Brain Z',text:'Study with Brain Z',url:link});else{await navigator.clipboard.writeText(link);alert('Link copied.')}}
    catch(e){if(e.name!=='AbortError')prompt('Copy your link',link)}
  },'go');
  const status=el('p','Counting your friends...');panel.append(status);button('Back to chat',close);
  try{const n=(await cloud().myReferrals()).length;window.bzBonus=n*5;
    let spent=0;try{spent=+localStorage.getItem('bzBonusUsed_'+uid)||0}catch(e){}
    status.textContent=`Friends joined: ${n}. Extra messages left: ${Math.max(0,n*5-spent)}.`;
  }catch(e){status.textContent='Invites are not ready yet.'}
}
function area(label,value,rows){
  panel.append(el('label',label));const a=el('textarea');a.rows=rows;a.value=value||'';
  a.style.cssText='padding:12px;border-radius:14px;background:var(--card);color:var(--text);border:1px solid var(--line)';panel.append(a);return a;
}
function custom(){
  if(!cloud()?.isOwner())return alert('Owner only.');
  open('Custom space');
  const site=window.bzSite||{};
  const note=area('Notice shown to everyone (leave empty for none)',site.announce,2);
  const rules=area('Extra instructions for Brain Z AI',site.aiRules,4);
  const until=field('CBT is free until',freeUntil(),'date');
  const pay=area('Payment details shown when someone taps Subscribe (bank, account name and number, how to send proof)',site.pay,4);
  button('Save',async()=>{
    try{await cloud().saveSite({announce:note.value.trim().slice(0,500),aiRules:rules.value.trim().slice(0,1500),freeCbtUntil:until.value||'2027-03-31',pay:pay.value.trim().slice(0,600)});alert('Saved.')}
    catch(e){alert('Could not save. Publish the new database rules first. ('+(e.code||e.message)+')')}
  },'go');
  panel.append(el('h3','Make questions for all students'),el('p','The AI writes them once and they are saved for everyone. Check them, because AI can be wrong.'));
  const sub=subjectSelect('Subject','Physics');
  const exam=select('Exam style',['JAMB','WAEC','NECO','WAEC GCE','NECO GCE']);
  const status=el('p','');
  const make=button('Make 40 questions',async()=>{
    make.disabled=fill.disabled=true;status.textContent='Writing 40 '+sub.value+' questions. Keep this page open...';
    try{
      const list=await makePack(sub.value,exam.value,40);await refreshBank();
      status.textContent=`Saved ${list.length} new ${sub.value} questions. Total for ${sub.value}: ${(bank()[sub.value]||[]).length}.`;
      list.forEach((r,i)=>status.append(el('div',`\n${i+1}. ${r[0]}\nAnswer: ${r[1]}`)));
    }catch(e){status.textContent='Stopped: '+(e.code||e.message)}
    make.disabled=fill.disabled=false;
  },'go');
  const fill=button('Fill every subject to 100',async()=>{
    make.disabled=fill.disabled=true;let added=0;
    try{
      await refreshBank();
      for(const [i,name] of SUBJECTS.entries()){
        for(let tries=0;tries<4&&(bank()[name]||[]).length<100;tries++){
          const have=(bank()[name]||[]).length;
          status.textContent=`Subject ${i+1} of ${SUBJECTS.length}: ${name} has ${have}. Writing more... (${added} added). Keep this page open.`;
          const list=await makePack(name,exam.value,Math.min(40,100-have));added+=list.length;
          await refreshBank();
          if(!panel.contains(status))return;
        }
      }
      const short=SUBJECTS.filter(n=>(bank()[n]||[]).length<100).length;
      status.textContent=`Done. ${added} questions added. ${short?short+' subjects are still under 100; tap again.':'Every subject has 100 or more.'}`;
    }catch(e){status.textContent=`Stopped after adding ${added} questions: ${e.code||e.message}. They are saved. Tap the button again later to continue.`}
    make.disabled=fill.disabled=false;
  },'go');
  panel.append(status);
  panel.append(el('h3','Questions and documents'));
  button('Add questions, a new CBT subject, or read a document',addQ);button('Delete old questions or literature',delQ);
  panel.append(el('h3','Code test space'),el('p','Paste HTML code and run it. Only you see it, and it cannot change Brain Z.'));
  const code=area('Code','',6);
  const frame=el('iframe');frame.sandbox='allow-scripts';frame.style.cssText='min-height:260px;background:#fff;border:1px solid var(--line);border-radius:14px';
  button('Run code',()=>{frame.srcdoc=code.value});panel.append(frame);
  button('Back',manage);
}
const banner=el('div');banner.style.cssText='display:none;padding:8px 14px;background:var(--accent);color:#fff;font-size:14px;white-space:pre-wrap';chat.before(banner);
addEventListener('bzsite',()=>{const t=window.bzSite?.announce||'';banner.textContent=t;banner.style.display=t?'block':'none'});
})();
