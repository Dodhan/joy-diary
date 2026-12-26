"use client";
import {createElement,useState,useRef,useEffect,type PointerEvent as PE} from "react";
import {Move,Scissors,ChevronLeft,ChevronRight,Check,X,RotateCw,Scaling,Plus,CalendarDays,Heart,Search,Trash2,Download,ChevronDown,ImagePlus,PenLine} from "lucide-react";
import {type Cut,mergeCuts,stripMask,type Entry,type Piece,type RecordMap,pad,weekDay,todayKey,dateLabel,moods,weather,names,fonts,fontFamilies,inks,papers,tapeNames,scales} from "./model";
import {Sticker,Tape,Artwork,Face,ToolArt,Sky,Sparkles} from "./art";

export const tools=["스티커","테이프","글씨","사진","종이"] as const;
export type Tool=typeof tools[number];
export type Drawer=Tool|"달력"|"날씨"|"모아보기"|"좋아요"|"설정"|"삭제"|"큰 사진"|"사진 떼기"|"테이프 부분 삭제"|"새 글씨"|"이동";
export function Calendar({day,records,choose,jump}:{day:string,records:RecordMap,choose:(d:string)=>void,jump:()=>void}){
 const [y,m]=day.split("-").map(Number);
 const [month,setMonth]=useState(y*12+(m-1));
 useEffect(()=>{setMonth(y*12+(m-1))},[day,y,m]);
 const year=Math.floor(month/12),mm=month%12;
 const first=new Date(year,mm,1).getDay(),last=new Date(year,mm+1,0).getDate();
 const today=todayKey();
 return <div className="calendar">
  <div className="calheading">
   <button aria-label="이전 달" disabled={year===1000&&!mm} onClick={()=>setMonth(month-1)}><ChevronLeft size={20}/></button>
   <button className="calmonth" onClick={jump}>{year}년 {mm+1}월<ChevronDown size={15}/></button>
   <button aria-label="다음 달" disabled={year===9999&&mm===11} onClick={()=>setMonth(month+1)}><ChevronRight size={20}/></button>
  </div>
  <div className="gridcal">{"일월화수목금토".split("").map(v=><span key={v}>{v}</span>)}
   {Array.from({length:first},(_,i)=><i key={-i}/>)}
   {Array.from({length:last},(_,i)=>{
    const d=i+1,k=year+"-"+pad(mm+1)+"-"+pad(d),record=records[k]?.entry;
    return <button type="button" className={(k===day?"chosen ":"")+(k===today?"today ":"")+(record?"has":"")} key={k} aria-current={k===day?"date":undefined} aria-label={dateLabel(k)+(record?" 일기 있음":"")} onClick={()=>choose(k)}>
     {k===day&&<svg viewBox="0 0 50 46" className="calheart" fill="#fa8fa7"><path d="M24 44C17 39 1 29 2 15 2 2 15-2 25 9 35-2 48 3 48 16 47 28 34 39 24 44Z"/></svg>}
     <span>{d}</span>{record&&<i className={record.heart?"heartdot":""}/>}
    </button>
   })}
  </div>
  {(day!==today||month!==Number(today.slice(0,4))*12-1+Number(today.slice(5,7)))&&<button className="toToday" onClick={()=>choose(today)}>오늘로 돌아가기</button>}
 </div>
}
export function Archive({records,choose,liked}:{records:RecordMap,choose:(d:string)=>void,liked:boolean}){
 const [q,setQ]=useState(""),[mood,setMood]=useState(-1);
 const matches=Object.values(records).map(r=>r.entry).filter(e=>(!liked||e.heart)&&(mood<0||e.mood===mood)&&[e.title,e.text,dateLabel(e.day),e.day,e.pieces.map(p=>p.label||"").join(" ")].join(" ").toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>b.day.localeCompare(a.day));
 return <>
 <div className="finder"><Search size={20}/><input placeholder="날짜나 기억나는 단어로 찾기" value={q} aria-label="일기 검색" onChange={e=>setQ(e.currentTarget.value)}/>{q&&<button aria-label="검색어 지우기" onClick={()=>setQ("")}><X size={18}/></button>}</div>
 <div className="filters">{moods.map((m,i)=><button key={m} title={m} aria-label={m} aria-pressed={i===mood} onClick={()=>setMood(mood===i?-1:i)}><Face n={i}/></button>)}</div>
 <div className="archiveList">
 {!matches.length?<div className="empty"><Sticker n={liked?3:12}/><p>{q||mood>=0?"찾는 일기가 없어. 다른 단어로 찾아볼까?":liked?"리본에 하트를 눌러 좋아하는 일기를 모아봐.":"첫 일기를 쓰면 여기에 한 장씩 모일 거야."}</p></div>:
 matches.map(e=><button key={e.day} onClick={()=>choose(e.day)}>{e.mood>=0?<Face n={e.mood}/>:<CalendarDays/>}<span><small>{dateLabel(e.day)}</small><strong>{e.title||e.text||e.pieces.find(p=>p.label)?.label||"제목 없는 일기"}</strong>{e.title&&e.text&&<span>{e.text}</span>}</span>{e.heart&&<Heart color="#e28197" fill="#e28197" size={20}/>}</button>)}
 </div>
 </>
}
export function Palette({ink,pick}:{ink:number,pick:(n:number)=>void}){
 return <div className="palette">{inks.map((c,i)=><button type="button" key={c} aria-label={["밤색","장미","자두","보라","파랑","초록","갈색","검정"][i]} style={{background:c}} aria-pressed={i===ink} onClick={()=>pick(i)}>{i===ink&&<Check size={16}/>}</button>)}</div>
}
export function FontList({font,pick}:{font:number,pick:(n:number)=>void}){
 return <div className="fontList">{fonts.map((f,i)=><button type="button" key={f} aria-pressed={i===font} style={{fontFamily:fontFamilies[i],fontSize:scales[i]*1.19+"rem"}} onClick={()=>pick(i)}>{f}</button>)}</div>
}
export function TextSticker({entry,add}:{entry:Entry,add:(p:Partial<Piece>)=>void}){
 const [ink,setInk]=useState(1),[font,setFont]=useState(entry.font),[label,setLabel]=useState("");
 return <form onSubmit={e=>{e.preventDefault();if(label.trim())add({kind:"label",index:font,ink,label:label.trim(),w:Math.min(.84,.22+.044*label.trim().length),r:-4})}}>
  <input className="labelinput" required maxLength={22} autoFocus value={label} placeholder="붙일 문구를 적어줘" style={{fontFamily:fontFamilies[font],color:inks[ink]}} aria-label="글씨 스티커 문구" onChange={e=>setLabel(e.target.value)}/>
  <Palette ink={ink} pick={setInk}/><FontList font={font} pick={setFont}/>
  <button className="primary wide" disabled={!label.trim()}><Plus size={18}/>글씨 스티커 붙이기</button>
 </form>
}
export function Shelf({mode,entry,add,patch,switchTo,photo}:{mode:Drawer,entry:Entry,add:(p:Partial<Piece>)=>void,patch:(p:Partial<Entry>)=>void,switchTo:(d:Drawer|null)=>void,photo:()=>void}){
 if(mode==="글씨")return <>
  <div className="sample" style={{fontFamily:fontFamilies[entry.font],color:inks[entry.ink],fontSize:(18+2*entry.size)*scales[entry.font]}}>소중한 오늘의 한 페이지 ♡</div>
  <Palette ink={entry.ink} pick={ink=>patch({ink})}/>
  <div className="sizes">{["작게","보통","크게","더 크게"].map((t,i)=><button key={t} aria-pressed={entry.size===i} onClick={()=>patch({size:i})}>{t}</button>)}</div>
  <FontList font={entry.font} pick={font=>{document.dispatchEvent(new Event("diary-standard-font"));patch({font})}}/>
  {createElement("diary-private-font")}
  <button className="primary wide" onClick={()=>switchTo(null)}><Check size={18}/>완료</button></>
 if(mode==="새 글씨")return <TextSticker entry={entry} add={add}/>;
 if(mode==="스티커")return <>
  <button className="newlabel" onClick={()=>switchTo("새 글씨")}><PenLine size={18}/>내 글씨로 스티커 만들기</button>
  <div className="stickers">{names.map((v,i)=><button key={v} aria-label={v} title={v} onClick={()=>add({kind:"sticker",index:i})}><Sticker n={i}/></button>)}</div></>
 if(mode==="테이프")return <><h3 className="miniHeading">새 테이프 붙이기</h3><div className="tapes">{tapeNames.map((t,i)=><button key={t} title={t} aria-label={t} onClick={()=>add({kind:"tape",index:i,w:.42,r:-7})}><Tape n={i}/></button>)}</div></>
 if(mode==="종이")return <div className="papers">{papers.map((t,i)=><button key={t} aria-pressed={i===entry.paper} onClick={()=>{patch({paper:i});switchTo(null)}}><span className={"paperSample paper"+i}/>{t}</button>)}</div>
 if(mode==="날씨")return <div className="weatherList">{weather.map((v,i)=><button key={v} aria-pressed={entry.weather===i} onClick={()=>{patch({weather:i});switchTo(null)}}><Sky n={i}/>{v}</button>)}<button aria-pressed={entry.weather<0} onClick={()=>{patch({weather:-1});switchTo(null)}}>선택 안 함</button></div>
 if(mode==="사진")return <button className="primary" onClick={photo}><ImagePlus/>사진 추가</button>
 return null;
}
type DragState={mode:"move"|"size"|"turn",cx:number,cy:number,px:number,py:number,start:Piece,width:number,height:number,pointer:number};
const limit=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export function Decal({p,active,onPick,change,remove,zoom}:{p:Piece,active:boolean,onPick:()=>void,change:(p:Piece)=>void,remove:()=>void,zoom:()=>void}){
 const item=useRef<HTMLDivElement>(null);
 const drag=useRef<DragState|null>(null);
 const start=(e:PE,mode:DragState["mode"])=>{
   e.preventDefault();e.stopPropagation();
   if(e.button!==0||!e.isPrimary||drag.current)return;
   const el=item.current!,{width,height,left,top}=el.parentElement!.getBoundingClientRect();
   drag.current={mode,cx:left+p.x*width,cy:top+p.y*height,px:e.clientX,py:e.clientY,start:p,width,height,pointer:e.pointerId};
   el.setPointerCapture(e.pointerId);onPick();
 };
 const move=(e:PE)=>{
   const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
   const a=d.start,dx=e.clientX-d.px,dy=e.clientY-d.py;
   if(d.mode==="move"){
    if(Math.hypot(dx,dy)<2)return;
    const margin=a.kind==="tape"?Math.min(.08,18/d.height):.08;
    change({...a,x:limit(a.x+dx/d.width,.06,.94),y:limit(a.y+dy/d.height,margin,1-margin)});
   }
   if(d.mode==="size"){
    const ratio=Math.hypot(e.clientX-d.cx,e.clientY-d.cy)/Math.max(1,Math.hypot(d.px-d.cx,d.py-d.cy));
    change({...a,w:limit(a.w*ratio,a.kind==="tape"||a.kind==="label"?.2:.12,.94)});
   }
   if(d.mode==="turn"){
    const delta=Math.atan2(e.clientY-d.cy,e.clientX-d.cx)-Math.atan2(d.py-d.cy,d.px-d.cx);
    change({...a,r:(a.r+delta*180/Math.PI)%360});
   }
 };
 const name=p.kind==="photo"?"사진":p.kind==="sticker"?names[p.index]:p.kind==="tape"?tapeNames[p.index]+" 테이프":p.label;
 return <div className={"decal "+(p.kind==="tape"?"tapePiece":p.kind)+(active?" selected":"")} ref={item} style={{left:p.x*100+"%",top:p.y*100+"%",width:p.w*100+"%",transform:"translate(-50%,-50%) rotate("+p.r+"deg)"}}
  role="group" aria-label={name} tabIndex={0} onPointerDown={e=>start(e,"move")} onPointerMove={move}
  onLostPointerCapture={ev=>{if(ev.pointerId===drag.current?.pointer)drag.current=null}} onPointerUp={ev=>{if(ev.pointerId===drag.current?.pointer)drag.current=null}} onPointerCancel={()=>drag.current=null}
  onKeyDown={e=>{
   if(e.target!==e.currentTarget)return;
   if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();remove()}
   if(e.key==="Enter"||e.key===" "){e.preventDefault();onPick()}
   if(e.key.startsWith("Arrow")){
    e.preventDefault();onPick();
    change({...p,x:limit(p.x+.02*(+(e.key==="ArrowRight")-+(e.key==="ArrowLeft")),.06,.94),y:limit(p.y+.02*(+(e.key==="ArrowDown")-+(e.key==="ArrowUp")),.08,.92)});
   }
  }}>
  <span className="decalinner" style={p.kind==="tape"?stripMask(p.cuts):undefined}><Artwork p={p}/></span>
  {active&&<>
    <button className="handle del" aria-label={p.kind==="tape"?"테이프 떼기":"꾸미기 삭제"} onPointerDown={e=>e.stopPropagation()} onClick={remove}><X/></button>
    <button className="handle turn" aria-label="드래그해서 회전" onPointerDown={e=>start(e,"turn")} onKeyDown={e=>{if(e.key==="Enter")change({...p,r:(p.r+15)%360})}}><RotateCw/></button>
    <button className="handle grow" aria-label="드래그해서 크기 조절" onPointerDown={e=>start(e,"size")} onKeyDown={e=>{if(e.key==="Enter")change({...p,w:p.w>.8?.25:p.w+.05})}}><Scaling/></button>
    {p.kind==="photo"&&<button className="handle zoom" onPointerDown={e=>e.stopPropagation()} onClick={zoom} aria-label="사진 크게 보기"><Search/></button>}
  </>}
 </div>
}

export function TapeList({items,pick,drop,hint}:{hint:boolean,items:Piece[],pick:(p:Piece,moving:boolean)=>void,drop:(p:Piece)=>void}){
 if(!items.length)return null;
 return <div className="usedTapes">
  <h3 className="miniHeading">{hint?"빈 페이지의 기본 테이프":<>이 페이지에 붙인 테이프 <small>{items.length}</small></>}</h3>
  <div className="tapeList">{[...items].reverse().map((p,i)=>{
    const name=tapeNames[p.index]+" "+(items.length-i);
    return <div className="tapeRow" key={p.key}>
     <button className="tapeChoice" aria-label={name+" 편집"} onClick={()=>pick(p,false)}>
      <span style={stripMask(p.cuts)}><Tape n={p.index}/></span><span>{tapeNames[p.index]}</span>
     </button>
     <button aria-label={name+" 이동"} onClick={()=>pick(p,true)}><Move size={16}/>이동</button>
     <button className="danger" aria-label={name+" 삭제"} onClick={()=>drop(p)}><Trash2 size={16}/>삭제</button>
    </div>
  })}</div>
 </div>
}

export function CutTape({p,apply}:{p:Piece,apply:(ranges:Cut[])=>void}){
 const [from,setFrom]=useState(36),[to,setTo]=useState(64);
 const start=useRef<number|null>(null);
 const all=mergeCuts([...(p.cuts||[]),[from,to]]);
 const full=all.length===1&&all[0][0]===0&&all[0][1]===100;
 const value=(ev:PE<HTMLDivElement>)=>{
   const r=ev.currentTarget.getBoundingClientRect();
   return limit(Math.round(100*(ev.clientX-r.left)/r.width),0,100);
 };
 return <section className="cutPanel">
  <p>테이프에서 지울 곳을 손가락으로 그어 줘. 아래에서 시작과 끝을 조절할 수 있어.</p>
  <div className="cutSample" onPointerDown={ev=>{
    if(ev.button!==0||!ev.isPrimary)return;
    start.current=value(ev);ev.currentTarget.setPointerCapture(ev.pointerId);
    setFrom(Math.max(0,start.current-5));setTo(Math.min(100,start.current+5));
   }} onPointerMove={ev=>{
    if(start.current===null||!ev.isPrimary)return;
    const a=value(ev);
    if(a!==start.current){setFrom(Math.min(start.current,a));setTo(Math.max(start.current,a))}
   }} onLostPointerCapture={()=>start.current=null}>
   <div style={stripMask(p.cuts)}><Tape n={p.index}/></div>
   <div className="eraseBand" style={{left:from+"%",width:to-from+"%"}}/>
  </div>
  <label>시작<input type="range" min={0} max={100} value={from} aria-label="지우기 시작" onChange={ev=>setFrom(Math.min(to-1,Number(ev.target.value)))}/><output>{from}%</output></label>
  <label>끝<input type="range" min={0} max={100} value={to} aria-label="지우기 끝" onChange={ev=>setTo(Math.max(from+1,Number(ev.target.value)))}/><output>{to}%</output></label>
  <div className="cutActions">
   {p.cuts?.length?<button onClick={()=>apply([])}>원래대로</button>:null}
   <button className="primary" onClick={()=>apply(all)}><Scissors size={17}/>{full?"테이프 전체 삭제":"선택한 부분 삭제"}</button>
  </div>
 </section>
}
