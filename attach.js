// Photo, video and PDF picker with previews and a simple photo editor
(()=>{
const MAX=14*1024*1024,input=document.getElementById('file'),tray=document.getElementById('picked');
input.multiple=true;
document.getElementById('attach').onclick=()=>input.click();
let items=[],busy=false;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const once=(t,ev)=>new Promise((ok,no)=>{const x=setTimeout(()=>no(new Error('timeout')),15000);t.addEventListener(ev,()=>{clearTimeout(x);ok()},{once:true});t.addEventListener('error',()=>{clearTimeout(x);no(new Error('unreadable'))},{once:true})});
const toFile=(canvas,name)=>new Promise(ok=>canvas.toBlob(b=>ok(new File([b],name,{type:'image/jpeg'})),'image/jpeg',.85));
function canvasFrom(src,w,h,max){const s=Math.min(1,max/Math.max(w,h)),c=make('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c}
async function loadImage(file){const i=new Image(),p=once(i,'load');i.src=URL.createObjectURL(file);await p;return i}
async function frames(file){
  const v=make('video');v.muted=true;v.playsInline=true;v.preload='auto';
  const ready=once(v,'loadeddata');v.src=URL.createObjectURL(file);v.load();await ready;
  if(!isFinite(v.duration)||!v.videoWidth)throw new Error('unreadable');
  const out=[];
  for(let n=0;n<12;n++){const p=once(v,'seeked');v.currentTime=v.duration*(n+.5)/12;await p;out.push(await toFile(canvasFrom(v,v.videoWidth,v.videoHeight,640),`frame${n+1}.jpg`))}
  return out;
}
const size=()=>items.reduce((t,i)=>t+i.send.reduce((a,f)=>a+f.size,0),0);
async function addFile(f){
  if(items.length>=5)return alert('You can add up to 5 files at a time.');
  const kind=f.type.startsWith('image/')?'image':f.type.startsWith('video/')?'video':'pdf';
  const item={kind,name:f.name,file:f,send:[f],frames:false};
  try{
    if(kind==='image'&&f.size>2*1024*1024){const i=await loadImage(f);item.file=await toFile(canvasFrom(i,i.width,i.height,1600),'photo.jpg');item.send=[item.file]}
    if(kind==='video'&&f.size>10*1024*1024){item.send=await frames(f);item.frames=true}
  }catch(e){return alert('I could not read this '+kind+'. Try another one.')}
  if(size()+item.send.reduce((a,x)=>a+x.size,0)>MAX)return alert('Together the files are too big. Choose fewer or smaller files (under 14 MB).');
  item.url=URL.createObjectURL(item.file);items.push(item);
}
input.onchange=async()=>{
  const list=[...input.files];input.value='';busy=true;
  tray.hidden=false;tray.append(make('span','Preparing...'));
  for(const f of list)await addFile(f);
  busy=false;draw();
};
function preview(item){
  if(item.kind==='pdf')return make('span','📄 '+item.name,'pdf');
  const e=make(item.kind==='video'?'video':'img');e.src=item.url+(item.kind==='video'?'#t=0.1':'');
  if(item.kind==='video'){e.muted=true;e.preload='metadata'}else e.alt=item.name;
  return e;
}
function draw(){
  tray.replaceChildren();tray.hidden=!items.length;
  items.forEach(item=>{
    const box=make('div','','thumb'),x=make('button','✕');x.type='button';x.setAttribute('aria-label','Remove');
    x.onclick=e=>{e.stopPropagation();items=items.filter(i=>i!==item);draw()};
    box.onclick=()=>view(item);box.append(preview(item),x);tray.append(box);
  });
}
function view(item){
  if(item.kind==='pdf')return;
  const screen=make('div','','editor'),bar=make('div','','bar');
  const btn=(text,fn)=>{const b=make('button',text);b.type='button';b.onclick=fn;bar.append(b);return b};
  const shut=()=>screen.remove();
  if(item.kind==='video'){
    const v=make('video');v.src=item.url;v.controls=true;screen.append(v);
    if(item.frames)screen.append(make('p','This video is large, so Brain Z will look at 12 pictures from it (no sound).'));
    btn('Remove',()=>{items=items.filter(i=>i!==item);draw();shut()});btn('Done',shut);
  }else edit(item,screen,btn,shut);
  screen.append(bar);document.body.append(screen);
}
async function edit(item,screen,btn,shut){
  const img=await loadImage(item.file);
  let canvas=canvasFrom(img,img.width,img.height,1600),mode='draw',start=null,snap=null,changed=false;
  const holder=make('div','','holder'),hint=make('p','Draw on the picture with your finger.');
  screen.prepend(hint,holder);
  const show=c=>{canvas=c;holder.replaceChildren(c);
    const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
    const g=c.getContext('2d');
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);start=at(e);snap=g.getImageData(0,0,c.width,c.height)};
    c.onpointermove=e=>{
      if(!start)return;const p=at(e);
      g.strokeStyle='#ff2d2d';g.lineWidth=Math.max(4,c.width/150);g.lineCap='round';
      if(mode==='draw'){g.beginPath();g.moveTo(...start);g.lineTo(...p);g.stroke();start=p;changed=true}
      else{g.putImageData(snap,0,0);g.strokeRect(start[0],start[1],p[0]-start[0],p[1]-start[1])}
    };
    c.onpointerup=e=>{
      if(!start)return;const s=start;start=null;
      if(mode!=='crop')return;
      const p=at(e);g.putImageData(snap,0,0);
      const x=Math.max(0,Math.min(s[0],p[0])),y=Math.max(0,Math.min(s[1],p[1]));
      const w=Math.min(c.width-x,Math.abs(p[0]-s[0])),h=Math.min(c.height-y,Math.abs(p[1]-s[1]));
      if(w<30||h<30)return;
      const n=make('canvas');n.width=w;n.height=h;n.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h);changed=true;show(n);
    };
  };
  show(canvas);
  btn('✏️ Draw',()=>{mode='draw';hint.textContent='Draw on the picture with your finger.'});
  btn('✂️ Crop',()=>{mode='crop';hint.textContent='Drag your finger over the part to keep.'});
  btn('⟳ Rotate',()=>{const n=make('canvas');n.width=canvas.height;n.height=canvas.width;const g=n.getContext('2d');g.translate(n.width,0);g.rotate(Math.PI/2);g.drawImage(canvas,0,0);changed=true;show(n)});
  btn('Undo all',()=>{changed=false;show(canvasFrom(img,img.width,img.height,1600))});
  btn('Cancel',shut);
  btn('Done',async()=>{
    if(changed){item.file=await toFile(canvas,'edited.jpg');item.send=[item.file];item.url=URL.createObjectURL(item.file);draw()}
    shut();
  });
}
window.bzAttach={
  count:()=>items.length,
  busy:()=>busy,
  take(){const t=items;items=[];draw();return t}
};
})();
