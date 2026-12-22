import {webConfig} from "./client";
import {type Entry,type Saved,validDay} from "./model";

let A:any,F:any,auth:any,db:any;
let userId="";
const sdk="https://www.gstatic.com/firebasejs/11.10.0/";
const photos=new Map<string,Promise<string>>();
export async function connect(updated:(user:string,error:string)=>void){
 const [app,a,f]=await Promise.all(["app","auth","firestore"].map(n=>import(sdk+"firebase-"+n+".js")));
 A=a;F=f;
 const instance=app.initializeApp(webConfig,"joy-diary");
 db=F.getFirestore(instance);auth=A.getAuth(instance);
 return A.onAuthStateChanged(auth,async(user:any)=>{
   userId="";photos.clear();
   if(!user){updated("","");return}
   updated("","checking");
   try{
    const uid=user.uid;
    await F.getDocsFromServer(F.query(F.collection(db,"joyDiary",uid,"entries"),F.limit(1)));
    if(auth.currentUser!==user)return;
    userId=uid;updated(userId,"");
   }catch(err:any){
    if(auth.currentUser!==user)return;
    updated("",err?.code==="permission-denied"?"locked":"offline");
   }
 });
}
export async function login(){
 const provider=new A.GoogleAuthProvider();
 provider.setCustomParameters({prompt:"select_account"});
 await A.signInWithPopup(auth,provider);
}
export async function logout(){await A.signOut(auth)}
function entries(){
 if(!userId||auth?.currentUser?.uid!==userId)throw Error("로그인이 필요해.");
 return F.collection(db,"joyDiary",userId,"entries");
}
function picture(key:string){
 if(!userId||auth?.currentUser?.uid!==userId||!/^[0-9a-f-]{36}$/.test(key))throw Error();
 return F.doc(db,"joyDiary",userId,"photos",key)
}
function record(doc:any):Saved|null{
 if(!doc.exists())return null;
 const data=doc.data(),entry=JSON.parse(data.body);
 if(!validDay(doc.id)||doc.id!==entry.day||!Array.isArray(entry.pieces))throw Error("일기 날짜 확인 필요");
 return {entry,revision:data.revision,updated:data.updated?.toMillis()??Date.now()};
}
export function watch(sync:(rows:Saved[])=>void,error:()=>void){
 return F.onSnapshot(entries(),{includeMetadataChanges:true},(s:any)=>{
   if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
   try{sync(s.docs.map(record))}catch{error()}
 },error);
}
export const readDay=async(day:string)=>record(await F.getDocFromServer(F.doc(entries(),day)));
export async function saveDay(entry:Entry,base:string|null,remove=false){
 const ref=F.doc(entries(),entry.day);
 const revision=crypto.randomUUID();
 return F.runTransaction(db,async(tx:any)=>{
   const previous=record(await tx.get(ref));
   if((previous?.revision??null)!==base)return {conflict:true,current:previous};
   const retained=new Set(remove?[]:entry.pieces.map(p=>p.src));
   for(const p of previous?.entry.pieces||[]){
    if(p.src&&!retained.has(p.src))tx.delete(picture(p.src));
   }
   if(remove)tx.delete(ref);
   else tx.set(ref,{body:JSON.stringify(entry),revision,base,updated:F.serverTimestamp()});
   return {conflict:false,current:remove?null:{entry,revision,updated:Date.now()}};
 });
}
export async function postPhoto(data:Blob){
 const key=crypto.randomUUID();
 const bytes=F.Bytes.fromUint8Array(new Uint8Array(await data.arrayBuffer()));
 await F.setDoc(picture(key),{jpg:bytes,updated:F.serverTimestamp()});
 return key;
}
export function photoData(key:string):Promise<string>{
 let p=photos.get(key);
 if(!p){
  p=F.getDocFromServer(picture(key)).then((doc:any)=>{
    if(!doc.exists())throw Error();
    return "data:image/jpeg;base64,"+doc.data().jpg.toBase64()
  }).catch((err:unknown)=>{photos.delete(key);throw err}) as Promise<string>;
  if(photos.size>=16)photos.delete(photos.keys().next().value!);
  photos.set(key,p);
 }
 return p;
}
