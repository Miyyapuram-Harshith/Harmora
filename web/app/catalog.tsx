import type {Song} from "./studio";
import {useEffect,useRef,useState} from "react";
import {ExternalLink,Search,X} from "lucide-react";
import {external,spotifyPath,youtubeLink,type Page,type Service} from "./links";

export default function Catalog({listening,onListen,select}:{select?:(song:Song)=>void;listening:string;onListen:(path:string)=>void}){
  const [service,setService]=useState<Service>("Spotify");
  const [input,setInput]=useState("");
  const [page,setPage]=useState<Page>();
  const [loading,setLoading]=useState(false);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  const q=input.trim();
  const spotify=service==="Spotify";
  const path=spotify?spotifyPath(q):null;
  const video=spotify?null:youtubeLink(q);
  const link=/^(?:https?:|spotify:|www\.)/i.test(q);
  function reset(value:string){
    pending.current?.abort();
    setInput(value);setPage(undefined);setLoading(false);
  }
  async function search(cursor=""){
    if(!q||loading)return;
    if(path){
      if(select && path.startsWith("track/"))select({title:"Spotify track",artist:"",provider:"Spotify",url:"https://open.spotify.com/"+path,spotify:path});
      onListen(path);return
    }
    if(video){select?.({title:"YouTube video",artist:"",provider:"YouTube",url:video});return}
    if(link){setPage({items:[],error:"Paste a supported share link for the selected service."});return}
    const controller=new AbortController();
    pending.current=controller;
    setLoading(true);
    try{
      const result=await fetch("/api/catalog",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({service,q,cursor}),signal:controller.signal});
      const data:Page=await result.json();
      if(!controller.signal.aborted)setPage(data);
    }catch{
      if(!controller.signal.aborted)setPage({items:[],error:"Search is unavailable."});
    }finally{if(!controller.signal.aborted)setLoading(false)}
  }
  if(listening)return <section className="catalog">
    <div className="flex justify-between items-center gap-3">
      <a href={"https://open.spotify.com/"+listening} target="_blank" rel="noreferrer">Open in Spotify ↗</a>
      <button className="inline-flex gap-1 items-center" onClick={()=>onListen("")}><X size={18}/>Close player</button>
    </div>
    <iframe key={listening} title="Spotify player" src={"https://open.spotify.com/embed/"+listening}
      height={listening.startsWith("track/")?152:352} width="100%" allow="encrypted-media; fullscreen; picture-in-picture" />
    <p>Follow your own notes manually. Close Spotify to resume local playback. Availability and preview length depend on Spotify.</p>
  </section>;
  return <section className="catalog">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Find a song</h2>
      <div className="providers flex gap-1">{(["Spotify","YouTube"] as const).map(s=>
        <button key={s} aria-pressed={service===s} onClick={()=>{reset("");setService(s)}}>{s}</button>)}</div>
    </div>
    <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();void search()}}>
      <input aria-label={"Search "+service} value={input} maxLength={512} onChange={e=>reset(e.target.value)}
        placeholder={spotify?"Song, artist or Spotify link":"Song, artist or YouTube video link"}/>
      {video&&!select?<a className="go" href={video} target="_blank" rel="noreferrer">Watch on YouTube ↗</a>:
        <button className="go" disabled={!q||loading}><Search size={16}/>{loading?"Searching…":path?"Load player":video?"View song":"Search"}</button>}
    </form>
    {q && !link && <a href={external(service,q)} target="_blank" rel="noreferrer">Search on {service} <ExternalLink size={14}/></a>}
    <div role="status">{page?.error || (page && !page.items.length?"No matches found.":"")}</div>
    {page?.items.map(item=><div className="song" key={item.id}>
      {select?<button className="open-song" onClick={()=>select({
        title:item.title,artist:item.artist,provider:service,spotify:spotify?"track/"+item.id:undefined,
        url:spotify?"https://open.spotify.com/track/"+item.id:"https://www.youtube.com/watch?v="+item.id
      })}><span>{item.title}<small>{item.artist} · View song</small></span></button>:<a href={spotify?"https://open.spotify.com/track/"+item.id:"https://www.youtube.com/watch?v="+item.id} target="_blank" rel="noreferrer">
        <span>{item.title}<small>{item.artist} · {service} ↗</small></span>
      </a>}
      {spotify && <button onClick={()=>{select?.({title:item.title,artist:item.artist,provider:service,url:"https://open.spotify.com/track/"+item.id,spotify:"track/"+item.id});onListen("track/"+item.id)}}>Load player</button>}
    </div>)}
    {page?.next && <button disabled={loading} onClick={()=>void search(page.next)}>Next results →</button>}
    <p>{spotify?"Load a Spotify track, album or playlist to listen here. Spotify may set cookies. ":"YouTube videos open in a separate tab. "}
      Upload an authorized recording for notes. Streams are never transcribed.</p>
    <small>{spotify?<a href="https://www.spotify.com/legal/privacy-policy/" target="_blank" rel="noreferrer">Spotify privacy</a>:
      <><a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">YouTube terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google privacy</a></>}</small>
  </section>;
}
