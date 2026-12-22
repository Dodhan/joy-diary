import {z} from "zod";
import {validDay,type RecordMap,type Saved} from "./model";
import {saveDay} from "./cloud";
import {uploadPhoto} from "./useJournal";

const index=(max:number,min=0)=>z.number().int().min(min).max(max);
const piece=z.object({
 key:z.string().uuid(),kind:z.enum(["sticker","tape","photo","label"]),index:index(16),
 x:z.number().min(0).max(1),y:z.number().min(0).max(1),w:z.number().min(.04).max(.98),r:z.number().min(-360).max(360),
 src:z.string().uuid().optional(),label:z.string().max(40).optional(),ink:index(7).optional(),cuts:z.array(z.tuple([index(100),index(100)]).refine(([a,b])=>a<b)).max(50).optional()
}).refine(p=>p.kind==="photo"?!!p.src:!p.src&&(p.kind==="tape"?p.index<16:p.kind==="label"?p.index<8&&!!p.label:true));
const entry=z.object({
 day:z.string().refine(validDay),title:z.string().max(160),text:z.string().max(50000),heart:z.boolean(),mood:index(5,-1),weather:index(6,-1),
 font:index(7),size:index(3),ink:index(7),paper:index(5),pieces:z.array(piece).max(80),tapeEdited:z.boolean().optional()
});
const archive=z.object({version:z.literal(1),records:z.record(z.object({entry})),photos:z.record(z.string())});

export async function restoreBook(file:File,current:RecordMap){
 const book=archive.parse(JSON.parse(await file.text()));
 const list=Object.values(book.records).map(x=>x.entry).filter(e=>!current[e.day]);
 if(new Set(list.map(e=>e.day)).size!==list.length)throw Error();
 for(const e of list)for(const p of e.pieces){
  if(!p.src)continue;
  const str=book.photos[p.src];
  if(!str||str.length>6000000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(str))throw Error();
 }
 if(!list.length)return "새로 가져올 날짜가 없어.";
 if(!confirm("내 일기장으로 "+list.length+"일의 글과 사진을 가져올까? 같은 날짜의 기존 일기는 유지돼."))return "";
 let count=0;
 for(const e of list){
  for(const p of e.pieces){
   if(!p.src)continue;
   const base64=book.photos[p.src].split(",")[1];
   const jpeg=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   p.src=await uploadPhoto(new File([jpeg],"photo.jpg",{type:"image/jpeg"}));
  }
  const result=await saveDay(e,null);
  if(!result.conflict)count++;
 }
 return count+"일의 기록을 가져왔어.";
}
