export const fonts=["개구쟁이","싱글데이","감자꽃","나눔손글씨","하이멜로디","주아","고운돋움","고운바탕"];
export const fontFamilies=["gaegu","single-day","gamja-flower","nanum-pen-script","hi-melody","jua","gowun-dodum","gowun-batang"];
export const scales=[1.16,1.06,1.18,1.28,1.15,.96,.93,.92];
export const inks=["#533e3b","#ba4767","#995682","#6b569c","#416a9d","#417666","#a85e33","#27272b"];
export const papers=["줄노트","모눈","도트","무지","분홍 줄","하늘 모눈"];
export const moods=["신나","좋아","평온해","피곤해","슬퍼","화나"];
export const weather=["맑음","구름 조금","흐림","비","눈","번개","밤"];
export const names=["리본 토끼","땡땡이 리본","체리","날개 하트","아기 곰","하트 고양이","달토끼","병아리","딸기 케이크","딸기","도넛","아이스 라테","러브레터","카메라","튤립","별","일기 쓰는 토끼"];
export const tapeNames=["딸기 체크","레몬 체크","소다 체크","라벤더 체크","피치 하트","밤하늘","데이지","체리","핑크 도트","바다 도트","민트 줄무늬","보라 줄무늬","딸기우유","바닐라","멜론","포도"];
export type Piece={key:string,kind:"sticker"|"tape"|"photo"|"label",index:number,x:number,y:number,w:number,r:number,src?:string,label?:string,ink?:number,cuts?:Cut[]};
export type Entry={day:string,title:string,text:string,heart:boolean,mood:number,weather:number,font:number,size:number,ink:number,paper:number,pieces:Piece[],tapeEdited?:boolean};
export type Saved={entry:Entry,revision:string,updated:number};
export type RecordMap=Record<string,Saved>;
export function blank(day:string): Entry{
  return {day,title:"",text:"",heart:false,mood:-1,weather:-1,font:0,size:1,ink:0,paper:0,pieces:[]};
}
export function filled(e:Entry){return !!(e.tapeEdited||e.text.trim()||e.title.trim()||e.mood!==-1||e.weather!==-1||e.pieces.length||e.heart||e.font||e.ink||e.paper||e.size!==1)}
export function validDay(s:string){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&s>="1000-01-01"&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
export const pad=(n:number)=>String(n).padStart(2,"0");
export function todayKey(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}
export function weekDay(day:string){return "일월화수목금토"[new Date(day).getUTCDay()]+"요일"}
export function dateLabel(day:string){const [y,m,d]=day.split("-");return y+"년 "+Number(m)+"월 "+Number(d)+"일 "+weekDay(day)}

// Percentage ranges are relative to the unrotated strip, not the page.
export type Cut=[number,number];
export function mergeCuts(cuts:Cut[]):Cut[]{
 const out:Cut[]=[];
 for(const [l,r] of [...cuts].sort((a,b)=>a[0]-b[0])){
  const last=out.at(-1);
  if(last && l<=last[1])last[1]=Math.max(last[1],r);
  else if(r>l)out.push([l,r]);
 }
 return out;
}
export function stripMask(cuts?:Cut[]){
 if(!cuts?.length)return {};
 const stops=mergeCuts(cuts).map(([a,b])=>"#000 "+a+"%,transparent "+a+"%,transparent "+b+"%,#000 "+b+"%");
 const mask="linear-gradient(to right,#000 0%,"+stops.join(",")+",#000 100%)";
 return {maskImage:mask,WebkitMaskImage:mask};
}
