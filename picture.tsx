import {useEffect,useState} from "react";
import {photoData} from "./cloud";
export function Picture({id,large=false}:{id:string,large?:boolean}){
 const [src,setSrc]=useState("");
 useEffect(()=>{
  let active=true;
  photoData(id).then(s=>{if(active)setSrc(s)}).catch(()=>{if(active)setSrc("failed")});
  return ()=>{active=false}
 },[id]);
 return src==="failed"?<span>사진을 못 불러왔어.</span>:src?<img className={large?"largephoto":""} draggable={false} alt="일기에 붙인 사진" src={src}/>:<span className="loadingphoto">사진 여는 중…</span>;
}
