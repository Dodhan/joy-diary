import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {LockKeyhole,LoaderCircle} from "lucide-react";
import Diary from "./diary";
import {connect,login,logout} from "./cloud";
import {Tape} from "./art";
function App(){
 const [uid,setID]=useState(""),[status,setStatus]=useState("checking"),[hint,setHint]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
   let off:undefined|(()=>void);
   connect((id,s)=>{setID(id);setStatus(s);setHint("");setBusy(false);if(!id)document.body.style.overflow=""})
   .then(stop=>off=stop).catch(()=>setStatus("retry"));
   return ()=>off?.();
 },[]);
 const signIn=async()=>{
   setHint("");setBusy(true);
   try{await login()}catch(err:any){
    setBusy(false);const code=err?.code;
    if(code==="auth/popup-closed-by-user"||code==="auth/cancelled-popup-request")return;
    setHint(code==="auth/popup-blocked"?"팝업을 허용한 뒤 다시 눌러 줘.":"로그인 창이 열리지 않으면 Chrome이나 Safari에서 다시 열어 줘.");
   }
 };
 if(uid)return <Diary key={uid}/>;
 const loading=status==="checking";
 const blocked=status==="locked";
 const retry=status==="offline"||status==="retry";
 return <main className="front"><div className="cover"><section className="bookLabel">
  <div className="sealTape"><Tape n={0}/></div>
  <div className="privateTag"><LockKeyhole size={15}/>나만 보는</div>
  <h1>나의 일기장<span>♡</span></h1>
  <img src="./bunny.webp" alt="리본을 매고 일기 쓰는 토끼" draggable={false}/>
  {loading?<div className="logbtn"><LoaderCircle className="loading" size={20}/>일기장 여는 중…</div>:
  retry?<button className="logbtn" onClick={()=>location.reload()}>다시 연결하기</button>:
  blocked?<button className="logbtn" onClick={logout}>다른 계정으로 로그인</button>:
  <button disabled={busy} className="logbtn" onClick={signIn}>
  <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden><path fill="#4285f4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.95a5.1 5.1 0 0 1-2.21 3.34v2.78h3.57c2.1-1.93 3.29-4.78 3.29-8.13Z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.31-2.62l-3.57-2.78c-.99.66-2.26 1.05-3.74 1.05a6.64 6.64 0 0 1-6.24-4.59H2.09v2.85A11 11 0 0 0 12 23Z"/><path fill="#fbbc05" d="M5.76 14.06A6.6 6.6 0 0 1 5.42 12c0-.72.12-1.41.34-2.06V7.09H2.09A10.99 10.99 0 0 0 1 12c0 1.77.42 3.44 1.09 4.91Z"/><path fill="#ea4335" d="M12 5.35c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.57 10.57 0 0 0 12 1a11 11 0 0 0-9.91 6.09l3.67 2.85A6.64 6.64 0 0 1 12 5.35Z"/></svg>
  {busy?"로그인 기다리는 중…":"Google로 로그인"}</button>}
  <p role="status">{hint||(blocked?"이 일기장의 주인만 열 수 있어.":retry?"인터넷 연결을 확인하고 다시 열어 줘.":loading?"":"일기장 주인의 Google 계정으로 열어 줘.")}</p>
 </section></div></main>
}
createRoot(document.getElementById("root")!).render(<App/>);
