// Brain Z online data (needs Firestore and firestore.rules)
import {getApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc,updateDoc,addDoc,deleteDoc,getDocs,collection,query,where,limit} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app=getApp(),auth=getAuth(app),db=getFirestore(app);
const OWNER='brainzcompany12@gmail.com';
const isOwner=()=>auth.currentUser?.email===OWNER&&auth.currentUser.emailVerified;
const list=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));
// remember who invited this visitor
const invited=new URLSearchParams(location.search).get('ref');
if(invited&&/^[A-Za-z0-9]{10,128}$/.test(invited))try{localStorage.setItem('bzRef',invited)}catch(e){}

window.bzCloud={
  isOwner,
  async questions(){
    return (await list(collection(db,'questions'))).flatMap(d=>d.pack?JSON.parse(d.pack).map((r,i)=>({id:d.id+'#'+i,subject:d.subject,r})):[d]);
  },
  addPack:(subject,rows)=>addDoc(collection(db,'questions'),{subject,pack:JSON.stringify(rows)}),
  addQuestion:(subject,r)=>addDoc(collection(db,'questions'),{subject,r}),
  // delete several questions at once; ids of packed questions look like doc#number
  async delQuestions(ids){
    const by={};ids.forEach(id=>{const [d,i]=id.split('#');(by[d]=by[d]||[]).push(i===undefined?-1:+i)});
    for(const [d,drop] of Object.entries(by)){
      const ref=doc(db,'questions',d),data=(await getDoc(ref)).data();
      const rest=data?.pack?JSON.parse(data.pack).filter((r,i)=>!drop.includes(i)):[];
      if(rest.length)await setDoc(ref,{subject:data.subject,pack:JSON.stringify(rest)});else await deleteDoc(ref);
    }
  },
  report:(text,note)=>addDoc(collection(db,'reports'),{uid:auth.currentUser.uid,text:text.slice(0,3000),note:note.slice(0,500),at:Date.now()}),
  reports:()=>list(query(collection(db,'reports'),limit(100))),
  delReport:id=>deleteDoc(doc(db,'reports',id)),
  users:()=>list(query(collection(db,'users'),limit(500))),
  setUser:(id,data)=>updateDoc(doc(db,'users',id),data),
  async score(week,name,pct){
    const id=auth.currentUser.uid+'_'+week,ref=doc(db,'scores',id),old=await getDoc(ref);
    if(!old.exists()||old.data().pct<pct)await setDoc(ref,{uid:auth.currentUser.uid,week,name,pct});
  },
  myReferrals:()=>list(query(collection(db,'referrals'),where('by','==',auth.currentUser.uid),limit(20))),
  async saveSite(data){await setDoc(doc(db,'config','site'),data);window.bzSite=data;dispatchEvent(new CustomEvent('bzsite'))},
  leaders:week=>list(query(collection(db,'scores'),where('week','==',week),limit(500)))
};

onAuthStateChanged(auth,async u=>{
  window.bzProfile=null;window.bzBonus=0;
  if(!u)return;
  try{
    const ref=doc(db,'users',u.uid);let snap=await getDoc(ref);
    if(!snap.exists()){await setDoc(ref,{email:u.email,plan:'free',blocked:false,created:Date.now()});snap=await getDoc(ref);
      let by=null;try{by=localStorage.getItem('bzRef');localStorage.removeItem('bzRef')}catch(e){}
      if(by&&by!==u.uid)await setDoc(doc(db,'referrals',u.uid),{by,at:Date.now()}).catch(e=>console.warn(e.code||e));
    }
    window.bzProfile=snap.data();
    dispatchEvent(new CustomEvent('bzprofile'));
    getDoc(doc(db,'config','site')).then(s=>{window.bzSite=s.data()||{};dispatchEvent(new CustomEvent('bzsite'))}).catch(e=>console.warn(e.code||e));
    window.bzCloud.myReferrals().then(r=>window.bzBonus=r.length*5).catch(e=>console.warn(e.code||e));
  }catch(e){console.warn('Online data not ready',e.code||e)}
});
