import {useCallback,useEffect,useRef,useState} from "react";
import {blank,filled,todayKey,type Entry,type RecordMap,type Saved} from "./model";
import {watch,saveDay,photoData,postPhoto,readDay} from "./cloud";

type Status="불러오는 중"|"저장 중"|"저장됨"|"대기 중"|"저장 실패"|"자동 저장"|"불러오기 실패"|"변경 확인";
export function useJournal(){
 const [entry,setEntry]=useState<Entry>(()=>blank(todayKey()));
 const [records,setRecords]=useState<RecordMap>({});
 const [status,setStatus]=useState<Status>("불러오는 중");
 const [conflict,setConflict]=useState<{current:Saved|null}|null>(null);
 const [loading,setLoading]=useState(true);
 const [live,setLive]=useState(true);
 const draft=useRef(entry),store=useRef<RecordMap>({}),dirty=useRef(false),syncing=useRef<Promise<boolean>|null>(null),blocked=useRef(false),ready=useRef(false);
 const observed=useRef<null|(()=>void)>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const select=useCallback((day:string)=>{
   const r=store.current[day];draft.current=r?.entry??blank(day);
   setEntry(draft.current);setStatus(r?"저장됨":"자동 저장");
 },[]);
 const load=useCallback(()=>{
   observed.current?.();
   if(!ready.current){setLoading(true);setStatus("불러오는 중")}
   const fail=()=>{if(!ready.current)setStatus("불러오기 실패");setLive(false)};
   try{
     observed.current=watch(rows=>{
       const all:RecordMap={};for(const r of rows)all[r.entry.day]=r;
       const day=draft.current.day;
       const old=store.current[day];
       const changed=!ready.current||all[day]?.revision!==old?.revision;
       const editing=dirty.current||blocked.current||!!syncing.current;
       if(editing){if(old)all[day]=old;else delete all[day]}
       store.current=all;setRecords(all);ready.current=true;setLoading(false);setLive(true);
       if(changed&&!editing)select(day);
     },fail);
   }catch{fail()}
 },[select]);
 const commit=useCallback(async():Promise<boolean>=>{
   if(blocked.current)return false;
   if(syncing.current)return syncing.current;
   if(!dirty.current)return true;
   const run=async()=>{
    while(dirty.current){
      const snapshot=draft.current,day=snapshot.day,old=store.current[day];
      if(!old&&!filled(snapshot)){dirty.current=false;setStatus("자동 저장");return true}
      setStatus("저장 중");
      try{
       const result=await saveDay(snapshot,old?.revision??null);
       const stored=result.current as Saved|null;
       if(result.conflict&&(!stored||JSON.stringify(stored.entry)!==JSON.stringify(snapshot))){
        blocked.current=true;setConflict({current:stored});setStatus("변경 확인");return false
       }
       if(!stored||!stored.revision)throw Error();
       store.current={...store.current,[day]:stored};setRecords(store.current);
       dirty.current=draft.current!==snapshot;
      }catch{setStatus("저장 실패");return false}
    }
    setStatus("저장됨");return true;
   };
   syncing.current=run();
   try{return await syncing.current}finally{syncing.current=null}
 },[]);
 useEffect(()=>{
  load();
  const goOffline=()=>setLive(false);
  const flush=()=>{if(document.visibilityState==="hidden")void commit()};
  const leaving=(e:BeforeUnloadEvent)=>{if(dirty.current){void commit();e.preventDefault();e.returnValue=true}};
  const retry=()=>{load();void commit()};
  document.addEventListener("visibilitychange",flush);
  window.addEventListener("beforeunload",leaving);
  window.addEventListener("online",retry);
  window.addEventListener("offline",goOffline);
  return ()=>{observed.current?.();document.removeEventListener("visibilitychange",flush);window.removeEventListener("beforeunload",leaving);window.removeEventListener("online",retry);window.removeEventListener("offline",goOffline);if(timer.current)clearTimeout(timer.current)}
 },[load,commit]);
 function change(patch:Partial<Entry>){
   if(loading||blocked.current)return;
   draft.current={...draft.current,...patch};
   setEntry(draft.current);dirty.current=true;setStatus("대기 중");
   if(timer.current)clearTimeout(timer.current);
   timer.current=setTimeout(()=>void commit(),850);
 }
 async function openDay(day:string){
   if(loading||!(await commit()))return false;
   select(day);return true;
 }
 async function erase(){
   if(!(await commit()))return false;
   const d=draft.current.day,old=store.current[d];
   if(old){
    const result=await saveDay(old.entry,old.revision,true);
    if(result.conflict)return false;
    const next={...store.current};delete next[d];store.current=next;setRecords(next);
   }
   select(d);return true;
 }
 async function resolve(keepLocal:boolean){
   if(!conflict)return;
   const d=draft.current.day,next={...store.current};
   const current=keepLocal?conflict.current:await readDay(d).catch(()=>conflict.current);
   if(current)next[d]=current;else delete next[d];
   store.current=next;setRecords(next);setConflict(null);blocked.current=false;
   if(keepLocal)await commit();else{dirty.current=false;select(d)}
 }
 return {entry,draft,records,store,load,loading,change,status,commit,openDay,erase,conflict,resolve,live};
}
export async function uploadPhoto(f:File){
 const img=await createImageBitmap(f);
 let factor=Math.min(1,1600/Math.max(img.width,img.height));
 try{
   const canvas=document.createElement("canvas");
   for(let pass=0;pass<5;pass++){
    canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const jpg=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/jpeg",.89-pass*.045));
    if(jpg&&jpg.size<=820000)return await postPhoto(jpg);
    factor*=.8;
   }
   throw Error();
 }finally{img.close()}
}
export function download(data:string,name:string,type="text/plain"){
 const a=document.createElement("a"),url=URL.createObjectURL(new Blob([data],{type}));
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function exportBook(records:RecordMap){
 const photos:Record<string,string>={};
 for(const record of Object.values(records))for(const p of record.entry.pieces)if(p.src&&!photos[p.src])photos[p.src]=await photoData(p.src);
 download(JSON.stringify({version:1,records,photos},null,2),"조이의_일기장_"+todayKey()+".json","application/json");
}
