// Brain Z online data (needs Firestore and firestore.rules)
import {getApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc,updateDoc,addDoc,deleteDoc,getDocs,collection,query,where,limit} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app=getApp(),auth=getAuth(app),db=getFirestore(app);
const OWNER='brainzcompany12@gmail.com';
const isOwner=()=>auth.currentUser?.email===OWNER&&auth.currentUser.emailVerified;
const list=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));

window.bzCloud={
  isOwner,
  questions:()=>list(collection(db,'questions')),
  addQuestion:(subject,r)=>addDoc(collection(db,'questions'),{subject,r}),
  delQuestion:id=>deleteDoc(doc(db,'questions',id)),
  report:(text,note)=>addDoc(collection(db,'reports'),{uid:auth.currentUser.uid,text:text.slice(0,3000),note:note.slice(0,500),at:Date.now()}),
  reports:()=>list(query(collection(db,'reports'),limit(100))),
  delReport:id=>deleteDoc(doc(db,'reports',id)),
  users:()=>list(query(collection(db,'users'),limit(500))),
  setUser:(id,data)=>updateDoc(doc(db,'users',id),data),
  async score(week,name,pct){
    const id=auth.currentUser.uid+'_'+week,ref=doc(db,'scores',id),old=await getDoc(ref);
    if(!old.exists()||old.data().pct<pct)await setDoc(ref,{uid:auth.currentUser.uid,week,name,pct});
  },
  leaders:week=>list(query(collection(db,'scores'),where('week','==',week),limit(500)))
};

onAuthStateChanged(auth,async u=>{
  window.bzProfile=null;
  if(!u)return;
  try{
    const ref=doc(db,'users',u.uid);let snap=await getDoc(ref);
    if(!snap.exists()){await setDoc(ref,{email:u.email,plan:'free',blocked:false,created:Date.now()});snap=await getDoc(ref)}
    window.bzProfile=snap.data();
    dispatchEvent(new CustomEvent('bzprofile'));
  }catch(e){console.warn('Online data not ready',e.code||e)}
});
