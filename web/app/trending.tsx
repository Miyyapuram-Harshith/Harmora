import type {Song} from "./studio";
import {useEffect,useState} from "react";
import {ArrowUpRight,RefreshCw} from "lucide-react";

type Chart={
  songs:{name:string;artistName:string;url:string;releaseDate?:string;genres?:{name:string}[]}[];
  updated:string;
  stale:boolean;
};

export default function Trending({select}:{select:(song:Song)=>void}){
  const [chart,setChart]=useState<Chart>();
  const [busy,setBusy]=useState(true);
  const [retry,setRetry]=useState(0);
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function refresh(){
      if(document.hidden)return;
      setBusy(true);
      try{
        const res=await fetch("/api/trending",{cache:"no-store",signal:controller.signal});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(!controller.signal.aborted)setChart(data);
      }catch{
        if(!controller.signal.aborted)setChart(undefined);
      }finally{
        if(!controller.signal.aborted)setBusy(false);
      }
    }
    void refresh();
    const timer=setInterval(refresh,300000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange",refresh);
    };
  },[retry]);
  return <section className="chart" aria-labelledby="chartTitle">
    <div className="flex justify-between gap-3 items-center">
      <div><small>APPLE MUSIC · INDIA</small><h2 id="chartTitle">Most played</h2></div>
      <button aria-label="Check chart for updates" disabled={busy} onClick={()=>setRetry(retry+1)}>
        <RefreshCw size={17} className={busy?"motion-safe:animate-spin":""}/>
      </button>
    </div>
    <p role="status">{chart?
      (chart.stale?"Offline · last chart from ":"Updated ")+new Date(chart.updated).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"})+" IST"
      :busy?"Checking the latest rankings…":"Chart unavailable. Try refreshing shortly."}</p>
    {chart && <>
      <ol>{chart.songs.slice(0,expanded?10:5).map((song,i)=>
        <li key={song.url}><button className="chart-track" onClick={()=>select({
          title:song.name,artist:song.artistName,provider:"Apple Music",url:song.url,
          facts:["India · #"+(i+1),song.releaseDate?"Released "+song.releaseDate:"",song.genres?.map(g=>g.name).filter(n=>n!=="Music").join(" · ")??""]
        })}>
          <span>{String(i+1).padStart(2,"0")}</span>
          <div className="min-w-0"><strong className="block truncate">{song.name}</strong>
            <div className="truncate">{song.artistName}</div></div>
          <ArrowUpRight size={16}/>
        </button></li>)}</ol>
      {chart.songs.length>5 && <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded?"Show top 5":"Show all "+chart.songs.length}
      </button>}
    </>}
  </section>;
}
