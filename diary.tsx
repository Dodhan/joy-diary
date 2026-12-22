"use client";
import {restoreBook} from "./restore";
import {logout} from "./cloud";
import {Picture} from "./picture";
import {LogOut,FileUp} from "lucide-react";
import {useState,useEffect,useRef,useLayoutEffect,type CSSProperties} from "react";
import {PenLine,BookOpen,Heart,Settings,CalendarDays,ChevronDown,Check,X,Download,Trash2,CheckCheck,ImagePlus,CloudAlert,RotateCcw,LoaderCircle,Search,Ellipsis,EyeOff,Eye,LockKeyhole,CloudCheck,ArrowUpToLine} from "lucide-react";
import {useJournal,download,exportBook,uploadPhoto} from "./useJournal";
import {Calendar,Archive,Shelf,Decal,tools,type Drawer} from "./studio";
import {Sticker,Face,Sky,Tape,Sparkles,ToolArt} from "./art";
import {type Piece,type Entry,dateLabel,validDay,todayKey,weekDay,moods,weather,fontFamilies,scales,inks,filled} from "./model";
const titles:Partial<Record<Drawer,string>>={"테이프":"마스킹테이프","달력":"날짜 선택","글씨":"글씨 꾸미기","종이":"노트 고르기","모아보기":"일기 모아보기","좋아요":"좋아하는 일기","새 글씨":"글씨 스티커","이동":"날짜로 이동","설정":"내 일기장","삭제":"일기 삭제","큰 사진":"사진"};
export default function Diary(){
 const j=useJournal(),e=j.entry;
 const [drawer,setDrawer]=useState<Drawer|null>(null);
 const [piece,setPiece]=useState<string|null>(null);
 const [msg,setMsg]=useState("");
 const [pending,setPending]=useState(false);
 const [hide,setHide]=useState(false);
 const [jump,setJump]=useState(e.day);
 const [today,setToday]=useState(e.day);
 const [zoom,setZoom]=useState("");
 const [photoToRemove,setPhotoToRemove]=useState<Piece|null>(null);
 const [undo,setUndo]=useState<{piece:Piece,day:string}|null>(null);
 const overlay=useRef<HTMLDialogElement>(null);
 const file=useRef<HTMLInputElement>(null);
 const restore=useRef<HTMLInputElement>(null);
 const note=useRef<HTMLTextAreaElement>(null);
 const scroll=useRef<HTMLDivElement>(null);
 const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const selected=e.pieces.find(p=>p.key===piece);
 const contentStyle={"--writing-font":fontFamilies[e.font],"--ink":inks[e.ink],"--scale":scales[e.font]*(.9+e.size*.1),"--line":(35+e.size*3)+"px"} as CSSProperties;
 const notify=(s:string,removed?:Piece)=>{
   setMsg(s);setUndo(removed?{piece:removed,day:e.day}:null);
   if(toastTimer.current)clearTimeout(toastTimer.current);
   toastTimer.current=setTimeout(()=>{setMsg("");setUndo(null)},removed?4000:2300);
 };
 const close=()=>{if(!pending)setDrawer(null)};
 const show=(d:Drawer)=>{if(j.loading||pending)return;setPiece(null);setDrawer(d)};
 const go=async(day:string)=>{
   if(pending||j.loading||!validDay(day))return;
   if(await j.openDay(day)){
    setDrawer(null);setPiece(null);setHide(false);setMsg("");setUndo(null);
    scroll.current?.scrollTo(0,0);
   }else if(!j.conflict){setDrawer(null);notify("저장이 끝나면 다른 날짜로 갈 수 있어.")}
 };
 const add=(a:Partial<Piece>)=>{
   const items=j.draft.current.pieces;
   if(items.length>=80){notify("한 페이지에 80개까지 붙일 수 있어.");return}
   const view=scroll.current;
   const y=view?(view.scrollTop+view.clientHeight*.52)/Math.max(view.scrollHeight,1):.5;
   const p:Piece={key:crypto.randomUUID(),kind:"sticker",index:0,x:[.55,.33,.65,.48][items.length%4],y,w:.215,r:0,...a};
   j.change({pieces:[...items,p]});setHide(false);setPiece(p.key);setDrawer(null);
 };
 const move=(p:Piece)=>j.change({pieces:j.draft.current.pieces.map(a=>a.key===p.key?p:a)});
 const remove=(p:Piece,confirmPhoto=false)=>{
   if(p.kind==="photo"&&!confirmPhoto){setPhotoToRemove(p);show("사진 떼기");return}
   j.change({pieces:j.draft.current.pieces.filter(a=>a.key!==p.key)});setPiece(null);
   if(p.kind!=="photo")notify("장식을 뗐어.",p);
 };
 const bringForward=()=>{
   if(!selected)return;
   j.change({pieces:[...e.pieces.filter(p=>p.key!==piece),selected]});setPiece(null);
 };
 const attach=async(f:File)=>{
   if(j.draft.current.pieces.length>=80){notify("한 페이지에 80개까지 붙일 수 있어.");return}
   setPending(true);setPiece(null);
   try{const src=await uploadPhoto(f);add({kind:"photo",src,w:.37,r:-5})}
   catch{notify("사진을 못 불러왔어. 다른 사진으로 다시 해 봐.")}
   finally{setPending(false)}
 };
 const save=async()=>{
   setPiece(null);
   if(!filled(e)&&!j.records[e.day]){notify("한 줄 쓰거나 스티커를 붙여 봐!");note.current?.focus();return}
   if(await j.commit())notify("일기장에 저장했어 ♡");
 };
 const backup=async()=>{
   setPending(true);
   try{if(!await j.commit())throw Error();await exportBook(j.store.current);setDrawer(null);notify("백업 파일을 만들었어.")}
   catch{notify("백업하지 못했어. 연결을 확인해 줘.")}
   finally{setPending(false)}
 };
 const bringBook=async(f:File)=>{
   setPending(true);
   try{if(!await j.commit())throw Error();const done=await restoreBook(f,j.store.current);if(done){setDrawer(null);notify(done)}}
   catch{notify("백업 파일과 인터넷 연결을 확인해 줘.")}
   finally{setPending(false)}
 };
 const erase=async()=>{
   setPending(true);
   try{if(!await j.erase())throw Error();setDrawer(null);setPiece(null);notify("이날의 일기를 삭제했어.")}
   catch{notify("삭제하지 못했어. 다시 열어서 확인해 줘.")}
   finally{setPending(false)}
 };
 useEffect(()=>{
   setToday(todayKey());
   const i=setInterval(()=>setToday(todayKey()),60000);
   return ()=>clearInterval(i);
 },[]);
 useEffect(()=>{
  if(drawer||j.conflict){
    if(!overlay.current?.open)overlay.current?.showModal();
    document.body.style.overflow="hidden";
  }else{overlay.current?.close();document.body.style.overflow=""}
  return ()=>{document.body.style.overflow=""}
 },[drawer,j.conflict]);
 useEffect(()=>{
   const key=(event:KeyboardEvent)=>{
    if(event.key==="Escape")setPiece(null);
    if(event.key==="s"&&(event.ctrlKey||event.metaKey)){event.preventDefault();void j.commit()}
   };
   document.addEventListener("keydown",key);
   return ()=>document.removeEventListener("keydown",key);
 },[j.commit]);
 useLayoutEffect(()=>{
   const t=note.current;if(!t)return;
   const resize=()=>{
     if(!t.isConnected)return;
     const sc=scroll.current,stored=sc?.scrollTop||0;
     t.style.height="1px";t.style.height=t.scrollHeight+"px";
     if(sc)sc.scrollTop=stored;
   };
   resize();document.fonts.ready.then(resize);
   const r=new ResizeObserver(resize);if(scroll.current)r.observe(scroll.current);
   return ()=>r.disconnect();
 },[e.day,e.text,e.font,e.size]);
 const openCalendar=()=>show("달력");
 const dateJump=()=>{setJump(e.day);show("이동")};
 const calendar=<Calendar day={e.day} records={j.records} choose={go} jump={dateJump}/>;
 const [year,month,day]=e.day.split("-").map(Number);
 const photo=()=>{file.current?.click()};
 return <main className="main" onPointerDown={ev=>{if(!(ev.target as Element).closest(".decal,.selectionBar"))setPiece(null)}}>
  <header className="mast">
   <button className="brand" onClick={()=>go(today)} aria-label="조이의 일기장 오늘로 가기"><Sticker n={0}/><span>조이의 일기장</span><svg viewBox="0 0 36 35" aria-hidden><path d="M16 31C-7 10 10-4 18 12 26-3 43 9 16 31Z" fill="#ff99af" stroke="#e26d86" strokeWidth="2.6" strokeLinejoin="round"/><path d="M9 11l1-1" stroke="#fff" strokeWidth="3" strokeLinecap="round"/></svg></button>
   <nav aria-label="주 메뉴">
    <button className="navwrite" onClick={()=>{if(e.day!==today)void go(today);else note.current?.focus()}}><PenLine/><span>일기 쓰기</span></button>
    <button className="calbtn" aria-label="달력" onClick={openCalendar}><CalendarDays/></button>
    <button aria-label="모아보기" onClick={()=>show("모아보기")}><BookOpen/><span>모아보기</span></button>
    <button aria-label="좋아요" onClick={()=>show("좋아요")}><Heart/><span>좋아요</span></button>
    <i/><button className="gear" aria-label="설정" onClick={()=>show("설정")}><Settings/></button>
   </nav>
  </header>
  <div className="book">
   <div className="spread">
    <aside className="leftpage">
     <div className="calendarTape"><Tape n={0}/></div>
     {calendar}
     <div className="bunnywrap"><img className="bunny" alt="분홍 리본을 매고 일기를 쓰는 토끼" draggable={false} src="./bunny.webp"/></div>
    </aside>
    <div className="spine" aria-hidden>{[0,1,2,3,4,5].map(i=><i key={i}><b/></i>)}</div>
    <article className="rightpage" style={contentStyle}>
      <button className={"ribbon"+(e.heart?" liked":"")} aria-label={e.heart?"좋아요 취소":"좋아요에 추가"} aria-pressed={e.heart} title="좋아하는 일기" disabled={j.loading} onClick={()=>{j.change({heart:!e.heart});notify(e.heart?"좋아요에서 뺐어.":"좋아요에 모아 뒀어 ♡")}}><Heart/></button>
      <div className="dateLine">
       <button className="date" title="달력 열기" onClick={openCalendar} aria-label={dateLabel(e.day)+" 달력 열기"}>
        <span className="dateName">{month}월 {day}일</span><span className="weekday">{weekDay(e.day)}</span><ChevronDown size={17}/></button>
       <button className={"weather"+(e.weather<0?" none":"")} onClick={()=>show("날씨")} aria-label={"날씨 선택 "+(weather[e.weather]||"미선택")}><Sky n={e.weather}/><span>{weather[e.weather]||"날씨"}</span><ChevronDown size={14}/></button>
      </div>
      <div className="moods">
       <span>{e.day===today?"오늘의 기분":"이날의 기분"}</span>
       <div>{moods.map((m,i)=><button key={m} disabled={j.loading} aria-label={m} title={m} aria-pressed={e.mood===i} onClick={()=>j.change({mood:e.mood===i?-1:i})}><Face n={i}/></button>)}</div>
       {!j.loading&&e.day!==today&&<button className="backToday" onClick={()=>go(today)}>오늘</button>}
      </div>
      <div className="writeBox">
       <input className="title" aria-label="일기 제목" placeholder="제목을 적어줘" maxLength={160} disabled={j.loading} value={e.title} onChange={ev=>j.change({title:ev.target.value})} onKeyDown={ev=>{if(ev.key==="Enter"&&!ev.nativeEvent.isComposing)note.current?.focus()}}/>
       <div className="writing" ref={scroll}>
        <div className={"canvas paper"+e.paper} onClick={ev=>{if(ev.target===ev.currentTarget)note.current?.focus()}}>
         <textarea aria-label="일기 내용" ref={note} rows={1} maxLength={50000} spellCheck={false} placeholder={e.day===today?"오늘은 어떤 하루였어?":"이날은 어떤 하루였어?"} disabled={j.loading} value={e.text} onChange={ev=>j.change({text:ev.target.value})}/>
         {!e.text&&!e.pieces.length&&<div className="hintSticker" aria-hidden><div className="hintTape"><Tape n={0}/></div><Sticker n={2}/><Sparkles className="sparks"/></div>}
         {!hide&&e.pieces.map(p=><Decal key={p.key} p={p} active={p.key===piece} onPick={()=>setPiece(p.key)} change={move} remove={()=>remove(p)} zoom={()=>{setZoom(p.src||"");show("큰 사진")}}/>)}
        </div>
       </div>
       {selected&&<div className="selectionBar"><button className="danger" aria-label="선택한 장식 삭제" onClick={()=>remove(selected)}><Trash2 size={15}/></button><button onClick={bringForward}><ArrowUpToLine size={15}/>맨 앞으로</button><button onClick={()=>move({...selected,x:.5,y:.5,r:0})}><RotateCcw size={15}/>가운데</button><button onClick={()=>setPiece(null)}><Check size={15}/>완료</button></div>}
      </div>
      <div className="statusbar">
       <span className="counter">{Array.from(e.text).length.toLocaleString()}자</span>
       {e.pieces.length>0&&<button onClick={()=>{setHide(!hide);setPiece(null)}}>{hide?<Eye size={15}/>:<EyeOff size={15}/>}{hide?"장식 보기":"장식 숨기기"}</button>}
       {j.status==="저장 실패"||j.status==="불러오기 실패"?<button className="error" onClick={()=>j.loading?j.load():j.commit()}><CloudAlert size={17}/>{j.status} · 다시 시도</button>:
       !j.live?<button className="error" onClick={j.load}>동기화 다시 연결</button>:<span className="status" aria-live="polite">{j.status==="저장됨"?<CheckCheck size={17}/>:<CloudCheck size={17}/>}{j.status==="대기 중"?"저장 중":j.status}</span>}
      </div>
      <div className="toolbar">
       {tools.map(t=><button key={t} className="tool" onClick={()=>t==="사진"?photo():show(t)} disabled={pending||j.loading} aria-label={titles[t]||t}><span><ToolArt n={t}/></span>{t}</button>)}
       <button className="primary save" disabled={pending||j.loading} onClick={save}>{pending?<LoaderCircle className="loading"/>:<Check strokeWidth={2.4}/>}<span>저장<span>하기</span></span></button>
       <input type="file" ref={file} accept="image/*" hidden onChange={ev=>{const f=ev.target.files?.[0];ev.target.value="";if(f)void attach(f)}}/>
      </div>
    </article>
   </div>
  </div>
  <dialog ref={overlay} className={"popup "+(drawer==="모아보기"||drawer==="좋아요"?"large":"")} onCancel={ev=>{ev.preventDefault();if(!j.conflict)close()}} onClick={ev=>{if(ev.target===ev.currentTarget&&!j.conflict)close()}}>
   {(drawer||j.conflict)&&<div className="inner" key={drawer}>
   <div className="modalHead"><h2>{j.conflict?"같은 날짜에 새 일기가 있어":drawer&&(titles[drawer]||drawer)}</h2>{!j.conflict&&<button onClick={close} disabled={pending} aria-label="닫기"><X/></button>}</div>
   <div className="modalBody">
   {j.conflict?<><p>다른 창에서 일기가 바뀌었어. 어느 쪽을 남길지 골라 줘.</p>
    <button className="linebtn" onClick={()=>download(e.title+"\n"+e.text,e.day+".txt")}><Download size={18}/>지금 쓴 글 파일로 받기</button>
    <button className="primary wide" onClick={()=>{setDrawer(null);void j.resolve(false)}}>다른 창의 변경 내용 사용</button>
    <button className="linebtn" onClick={()=>{setDrawer(null);void j.resolve(true)}}>지금 일기로 덮어쓰기</button></>:drawer&&<>
    {drawer==="달력"&&calendar}
    {drawer==="이동"&&<form onSubmit={ev=>{ev.preventDefault();void go(jump)}}>
     <input className="dateinput" type="date" min="1000-01-01" max="9999-12-31" value={jump} onChange={ev=>setJump(ev.target.value)} aria-label="이동할 날짜"/><button className="primary wide" disabled={!validDay(jump)}>이날 일기 열기</button>
    </form>}
    {(drawer==="모아보기"||drawer==="좋아요")&&<Archive records={j.records} liked={drawer==="좋아요"} choose={go}/>}
    {drawer==="설정"&&<>
      <div className="private"><LockKeyhole size={22}/><div>나만 보는 일기장<p>Google 계정에 연결된 개인 공간에 저장돼. 기기를 바꾸기 전에 ‘저장됨’을 확인해 줘.</p></div></div>
      <button className="linebtn" onClick={backup} disabled={pending}><Download size={20}/>{pending?"파일 처리 중…":"글과 사진 전체 백업 (.json)"}</button>
      <button className="linebtn" onClick={()=>restore.current?.click()} disabled={pending}><FileUp size={20}/>백업 가져오기 (.json)</button>
      <input ref={restore} type="file" accept=".json,application/json" hidden onChange={ev=>{const f=ev.target.files?.[0];ev.target.value="";if(f)void bringBook(f)}}/>
      <button className="linebtn" onClick={()=>download(dateLabel(e.day)+"\n"+e.title+"\n\n"+e.text,e.day+".txt")} disabled={!e.text&&!e.title||pending}><Download size={20}/>이날의 글만 받기 (.txt)</button>
      <button className="linebtn" disabled={pending} onClick={async()=>{if(await j.commit())await logout();else notify("저장을 마친 뒤 로그아웃해 줘.")}}><LogOut size={20}/>일기장 로그아웃</button>
      <button className="linebtn danger" disabled={(!j.records[e.day]&&!filled(e))||pending} onClick={()=>show("삭제")}><Trash2 size={20}/>이날의 일기 삭제</button>
    </>}
    {drawer==="삭제"&&<><p>{dateLabel(e.day)} 일기와 사진을 삭제할까? 삭제 후에는 되돌릴 수 없어.</p><div className="confirm"><button onClick={close} disabled={pending}>취소</button><button className="primary" onClick={erase} disabled={pending}>삭제하기</button></div></>}
    {drawer==="사진 떼기"&&photoToRemove&&<><p>이 사진을 일기에서 뗄까? 저장하면 일기장에 올린 사진도 삭제돼.</p><div className="confirm"><button onClick={close}>취소</button><button className="primary" onClick={()=>{remove(photoToRemove,true);setDrawer(null);setPhotoToRemove(null)}}>사진 떼기</button></div></>}
    {drawer==="큰 사진"&&zoom&&<Picture id={zoom} large/>}
    <Shelf mode={drawer} entry={e} patch={j.change} add={add} switchTo={setDrawer} photo={photo}/>
   </>}
   </div>{msg&&<div className="dialogmsg">{msg}</div>}
   </div>}
  </dialog>
  {msg&&!drawer&&<div className="toast" role="status">{msg}{undo&&undo.day===e.day&&<button onClick={()=>{add(undo.piece);setUndo(null);setMsg("")}}>되돌리기</button>}</div>}
 </main>
}
