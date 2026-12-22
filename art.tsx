import {Picture} from "./picture";
import {fontFamilies,inks,type Piece} from "./model";
const boxes=[
 [29,18,274,311],[316,48,307,270],[630,24,277,295],[912,72,338,213],
 [19,330,289,305],[311,330,287,303],[608,332,313,303],[933,328,310,294],
 [19,638,301,294],[341,637,262,297],[614,644,314,286],[950,624,256,310],
 [16,939,292,290],[309,955,321,277],[632,932,277,316],[923,942,315,292]
];
export function Sticker({n}:{n:number}){
 if(n===16)return <span className="sprite" style={{backgroundImage:"url(./bunny.webp)",backgroundSize:"contain"}}/>;
 const [x,y,w,h]=boxes[n]||boxes[0];
 const side=Math.max(w,h);
 return <span aria-hidden className="sprite"><span style={{position:"absolute",left:(side-w)/side*50+"%",top:(side-h)/side*50+"%",width:w/side*100+"%",height:h/side*100+"%",backgroundImage:"url(./sprites.webp)",backgroundSize:1254/w*100+"% "+1254/h*100+"%",backgroundPosition:x/(1254-w)*100+"% "+y/(1254-h)*100+"%",backgroundRepeat:"no-repeat"}}/></span>
}
export function Tape({n}:{n:number}){
 return <span className={"tape t"+n}>{n>3&&n<8&&<span>{Array.from({length:9},(_,k)=><i key={k}>{n===4?"♥":n===5?k%2?"✧":"★":n===6?"✿":<Sticker n={2}/>}</i>)}</span>}</span>
}
export function Artwork({p}:{p:Piece}){
 if(p.kind==="photo")return <span className="polaroid"><Picture id={p.src!}/></span>;
 if(p.kind==="label")return <span className="artlabel" style={{fontFamily:fontFamilies[p.index],color:inks[p.ink||0],fontSize:Math.min(30,94/Array.from(p.label||"").length)+"cqw"}}>{p.label}</span>;
 if(p.kind==="tape")return <Tape n={p.index}/>;
 return <Sticker n={p.index}/>;
}
export function Face({n}:{n:number}){
 const c=["#ffd66f","#ffb8bb","#c0e8c4","#d9c9fa","#a9daf8","#ff9985"][n];
 const detail=["#d3993b","#df8380","#83b288","#ab8acf","#7eaccb","#ce6954"][n];
 return <svg className="face" aria-hidden viewBox="0 0 50 50" fill="none" stroke="#694637" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
 <path d="M24 4C36 3 45 12 46 24S38 45 25 46 4 39 4 26 12 5 24 4Z" fill={c} stroke={detail} strokeWidth="1.5"/>
 <path d="M11 17Q14 10 21 9" stroke="white" strokeOpacity=".65" strokeWidth="3"/>
 <g stroke="none" fill={n===1?"#f48187":"#fa8979"} opacity=".72"><ellipse cx="13" cy="29" rx="4.3" ry="2.5"/><ellipse cx="37" cy="29" rx="4.3" ry="2.5"/></g>
 {n===0?<path d="M12 23Q16 16 20 23 M30 23Q34 16 38 23"/>:n===3?<path d="M12 23q4 5 8 0m10 0q4 5 8 0"/>:n===5?<path d="M12 18l8 5m10 0 8-5 M17 23v2m16-2v2"/>:n===2?<path d="M13 23h5m14 0h5"/>:<path strokeWidth="3.7" d="M16 22v2m18-2v2"/>}
 {n===0?<path d="M18 27q7 2 14 0c-1 11-13 11-14 0Z" fill="#ec7375"/>:n===1?<path d="M20 28q5 8 10 0"/>:n===2?<path d="M21 29q4 1 8 0"/>:n===3?<ellipse cx="25" cy="31" rx="2.8" ry="3.2" fill="#935c61"/>:<path d="M20 32q5-6 10 0"/>}
 {n===3&&<path d="m36 7 6-1-6 7 7-1m-1-9 4-1-3 5 5-1" stroke="#9072b1" strokeWidth="1.7"/>}
 {n===4&&<path d="M15 26q-8 10 0 10q7 0 0-10" fill="#e5fcff" stroke="#6ba7de" strokeWidth="1.3"/>}
 </svg>
}
export function Sky({n}:{n:number}){
 return <svg className="sky" viewBox="0 0 48 46" aria-hidden fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
 {n<=1&&<g transform={n===1?"translate(5 2) scale(.73)":""}>
 <path d="M24 2v5m0 32v5M3 23h5m32 0h5M9 8l4 4m22 22 4 4m0-30-4 4M13 34l-4 4" stroke="#f5ad35" strokeWidth="3.5"/>
 <circle cx="24" cy="23" r="13" fill="#ffdb66" stroke="#eca33c"/><path d="M19 20v1m10-1v1m-8 5q3 4 6 0" stroke="#895432"/><path d="M15 25h2m14 0h2" stroke="#ff9780" strokeWidth="3"/></g>}
 {n>=1&&n<=5&&<path d="M11 33C1 33 1 18 12 18 14 5 34 5 36 18 48 18 49 33 37 33Z" fill={n===5?"#b6bcd6":"#e8f5ff"} stroke="#82a7c3" transform={n===1?"translate(9 10) scale(.85)":""}/>}
 {n===3&&<path d="M15 37l-2 5m12-5-2 5m12-5-2 5" stroke="#6ba5e1"/>}
 {n===4&&<path d="M14 37v6m-3-3h6m12-3v6m-3-3h6" stroke="#8ebbe9"/>}
 {n===5&&<path d="M24 26l-6 10 6-1-2 8 11-12-7 1 3-6Z" fill="#ffdf67" stroke="#e9a747"/>}
 {n===6&&<path d="M24 4A19 19 0 1 0 43 29Q16 34 24 4Z" fill="#ffe288" stroke="#d59e5b"/>}
 </svg>
}
export function ToolArt({n}:{n:string}){
 if(n==="스티커"||n==="사진")return <Sticker n={n==="스티커"?5:13}/>;
 if(n==="테이프")return <svg viewBox="0 0 48 42" stroke="#976541" strokeWidth="1.6" strokeLinejoin="round"><path d="M18 25L42 20 46 32 17 39Z" fill="#ffd885"/><path d="M5 14v13c0 15 30 14 30 0V14" fill="#ffd979"/><ellipse cx="20" cy="14" rx="15" ry="10" fill="#fff1ad"/><ellipse cx="20" cy="14" rx="9" ry="5" fill="#fffdf6"/><path d="M10 24v7m7-5v8m8-8v8m6-11v7M38 26l1 5" stroke="#fff8db" strokeWidth="3"/></svg>
 if(n==="글씨")return <span className="aatool">Aa</span>
 return <svg viewBox="0 0 41 44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#7b6656" transform="rotate(8)"><rect x="6" y="5" width="29" height="35" rx="4" fill="#b9debd"/><rect x="5" y="3" width="27" height="34" rx="3" fill="#f0ffeb"/><path stroke="#87b99a" d="M11 13h15m-15 6h15m-15 6h10"/><path d="M22 37l10-9h-8Z" fill="#bfe8cb"/></svg>
}
export function Sparkles({className=""}:{className?:string}){
 return <svg className={className} viewBox="0 0 60 56" fill="#fee285" stroke="#ecae55" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M22 10Q24 27 39 29Q24 31 22 48Q20 31 6 29Q20 27 22 10Z"/><path d="M45 2q1 10 10 11-8 1-10 11-2-10-10-11 8-2 10-11Z"/></svg>
}
