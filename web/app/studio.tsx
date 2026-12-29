import {useEffect,useMemo,useRef,useState} from "react";
import {Printer,Repeat2,Pause,Play,RotateCcw} from "lucide-react";
import {chordChanges,clock,parseSheet,transform,voicing,type Cue,type SymbolInfo} from "./harmony";
import {names} from "./notation";

export type Song={title:string;artist:string;provider:string;url:string;facts?:string[];spotify?:string};
export function SongHeader({song,play}:{song:Song;play:()=>void}){
  const [meta,setMeta]=useState<{album?:string;duration?:number;genre?:string;number?:number}>({});
  useEffect(()=>{
    if(song.provider!=="Apple Music")return;
    const id=new URL(song.url).searchParams.get("i");
    if(!id)return;
    const controller=new AbortController();
    fetch("/api/song?id="+encodeURIComponent(id),{signal:controller.signal})
      .then(r=>r.ok?r.json():{}).then(data=>{if(!controller.signal.aborted)setMeta(data)}).catch(()=>{});
    return ()=>controller.abort();
  },[song.url,song.provider]);
  return <section className="song-title">
    <div className="label">{song.provider} · Song workspace</div>
    <h1>{song.title}</h1>
    <h2>{song.artist}</h2>
    <div className="flex flex-wrap items-center gap-4">
      {meta.album&&<span>{meta.album}{meta.number?" · Track "+meta.number:""}</span>}
      {meta.duration&&<span>{clock(Math.round(meta.duration))}</span>}
      {meta.genre&&!song.facts?.some(f=>f.includes(meta.genre!))&&<span>{meta.genre}</span>}
      {song.facts?.filter(Boolean).map(value=><span key={value}>{value}</span>)}
      <a href={song.url} target="_blank" rel="noreferrer">Open on {song.provider} ↗</a>
      {song.spotify && <button onClick={play}>Load Spotify player</button>}
    </div>
  </section>;
}

function Diagram({info,instrument}:{info:SymbolInfo;instrument:string}){
  const [alt,setAlt]=useState(0);
  const uke=instrument==="Ukulele";
  const options=useMemo(()=>instrument==="Piano"?[]:voicing(info,uke),[info,instrument,uke]);
  if(instrument==="Piano"){
    const keys=[0,2,4,5,7,9,11];
    return <div className="mini-piano" aria-label={info.keys.join(" ")}>
      {names.map((n,i)=>{
        const sharp=!keys.includes(i);
        const x=keys.filter(k=>k<i).length;
        return <span key={i} data-active={info.tones.includes(i)} className={sharp?"black":""}
          style={{left:((x-(sharp ? .32 : 0))*100/7)+"%"}}>{info.tones.includes(i)?n:""}</span>;
      })}
    </div>;
  }
  const frets=options[alt]??options[0];
  if(!frets)return <p>No compact voicing. Use the listed chord tones or try another shape.</p>;
  const first=Math.max(1,Math.max(...frets)-3);
  const x=(i:number)=>30+i*22;
  const last=x(frets.length-1);
  return <>
    <svg className="fret-diagram" role="img" aria-label={info.label+" frets "+frets.map(f=>f<0?"mute":f).join(", ")}
      viewBox={"0 0 "+(last+26)+" 146"}>
      {[0,1,2,3,4].map(i=><line key={i} x1="30" x2={last} y1={29+i*23} y2={29+i*23}
        stroke="currentColor" strokeWidth={!i&&first===1?3:.8}/>)}
      {first>1 && <text x="9" y="44">{first}</text>}
      {frets.map((f,i)=><g key={i}>
        <line x1={x(i)} x2={x(i)} y1="29" y2="121" stroke="currentColor" strokeWidth=".9"/>
        <text x={x(i)} y="17">{f<0?"×":f===0?"○":""}</text>
        {f>0&&<circle cx={x(i)} cy={40.5+(f-first)*23} r="7.5" fill="var(--gold)"/>}
        <text x={x(i)} y="138">{(uke?"GCEA":"EADGBe")[i]}</text>
      </g>)}
    </svg>
    <div className="font-mono">{frets.map(f=>f<0?"×":f).join(" · ")}</div>
    {options.length>1&&<button className="alternate" onClick={()=>setAlt((alt+1)%options.length)}>Shape {alt+1}/{options.length} ↻</button>}
  </>;
}

export function Studio({cues,time,seek,source,manual=false}:{
  cues:Cue[];time:number;seek:(t:number)=>void;source:string;manual?:boolean;
}){
  const [instrument,setInstrument]=useState("Guitar");
  const [shift,setShift]=useState(0),[capo,setCapo]=useState(0);
  const [easy,setEasy]=useState(false),[follow,setFollow]=useState(true);
  const [summary,setSummary]=useState(false);
  const total=cues.at(-1)?.end??0;
  const [edits,setEdits]=useState<Record<number,string>>({});
  const [editing,setEditing]=useState(false);
  const [target,setTarget]=useState<number>();
  const [warning,setWarning]=useState("");
  const activeRef=useRef<HTMLButtonElement>(null);
  const grid=useRef<HTMLDivElement>(null);
  const offset=instrument==="Guitar"?capo:0;
  const entries=useMemo(()=>(manual?cues:chordChanges(cues)).map((cue,index)=>{
    const chord=edits[index]??cue.label;
    return {...cue,index,sounding:transform(chord,shift,easy)!,shape:transform(chord,shift-offset,easy)!};
  }),[cues,edits,shift,easy,offset,manual]);
  const active=entries.find(e=>time>=e.start && time<e.end);
  const selected=editing && target!==undefined?entries[target]:active??entries.find(e=>e.start>=time)??entries.at(-1);
  const unique=useMemo(()=>[...new Map(entries.map(e=>[e.shape.label,e.shape])).values()],[entries]);
  useEffect(()=>{
    const row=activeRef.current,box=grid.current;
    if(!follow||!row||!box)return;
    if(row.offsetTop<box.scrollTop||row.offsetTop+row.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=Math.max(0,row.offsetTop-box.clientHeight/3);
  },[active?.index,follow,summary]);
  if(!selected)return null;
  return <section className="studio">
    <div className="flex justify-between flex-wrap gap-2 items-center">
      <div><div className="label">{source}</div><h2>Chord sheet</h2></div>
      <button className="audition" onClick={()=>window.print()}><Printer size={15}/>Print / PDF</button>
    </div>
    <div className="tools">
      <label>Instrument<select value={instrument} onChange={e=>setInstrument(e.target.value)}>
        {["Guitar","Piano","Ukulele"].map(v=><option key={v}>{v}</option>)}</select></label>
      <label>Transpose<select value={shift} onChange={e=>setShift(+e.target.value)}>
        {Array.from({length:23},(_,i)=>i-11).map(v=><option key={v} value={v}>{v>0?"+":""}{v}</option>)}</select></label>
      {instrument==="Guitar"&&<label>Capo<select value={capo} onChange={e=>setCapo(+e.target.value)}>
        {Array.from({length:13},(_,i)=><option key={i} value={i}>{i||"Off"}</option>)}</select></label>}
      <button aria-pressed={easy} onClick={()=>setEasy(!easy)}>Simplify</button>
      <button aria-pressed={follow} onClick={()=>setFollow(!follow)}>Auto-scroll</button>
      <button aria-pressed={summary} onClick={()=>setSummary(!summary)}>All shapes</button>
      <button aria-pressed={editing} onClick={()=>{setTarget(selected.index);setEditing(!editing);setWarning("")}}>Edit</button>
    </div>
    <p>{instrument==="Guitar"?"E A D G B e":instrument==="Ukulele"?"High G C E A":"Piano pitch classes"} · {unique.length} {unique.length===1?"shape":"shapes"} · {offset?"Grid shows capo-relative shapes. ":""}
      {easy?"Extensions and bass inversions simplified. ":""}Changes apply to this sheet only. {manual?"":"Recording pitch stays fixed."}</p>
    {editing&&<form className="tools" key={selected.index} onSubmit={e=>{
      e.preventDefault();
      const value=String(new FormData(e.currentTarget).get("chord")).trim();
      if(!transform(value)){setWarning("Use a supported chord such as Am7 or D/F♯.");return}
      setEdits({...edits,[selected.index]:value});setWarning("");
    }}>
      <label>Original key · {selected.start.toFixed(2)} s<input name="chord" maxLength={14} defaultValue={edits[selected.index]??selected.label}/></label>
      <button>Apply edit</button>
      <button type="button" onClick={()=>{setEdits({});setEditing(false);setWarning("")}}>Reset edits</button>
      {warning&&<span role="alert">{warning}</span>}
    </form>}
    <div className="cue-meter">
      <span>{clock(time)}</span>
      <div className="cue-track" aria-hidden="true">
        {entries.map(e=><i key={e.index} style={{left:(100*e.start/total)+"%",width:(100*(e.end-e.start)/total)+"%"}}/>)}
        <b style={{left:Math.min(100,100*time/total)+"%"}}/>
      </div>
      <span>Ends at {clock(total)}.{Math.floor(total*10)%10}</span>
    </div>
    <div className="sheet-layout">
      <div className="sheet-grid" ref={grid}>
        {entries.map((c,i)=><div key={i} className="cue-wrap">
          {c.section && c.section!==entries[i-1]?.section && <h3>{c.section}</h3>}
          <button ref={active===c?activeRef:null} aria-current={active===c?"step":undefined}
            onClick={()=>{if(editing){setTarget(c.index);setWarning("")}else seek(c.start)}} data-edit={editing&&selected===c} className="cue">
            <small>{clock(c.start)}.{Math.floor(c.start*10)%10}{edits[i]?" · edited":""}</small>
            <strong>{c.shape.label}</strong>{c.words&&<span>{c.words}</span>}
          </button></div>)}
      </div>
      <aside>
        <small>{editing?"EDITING":active?"CURRENT":time<selected.start?"NEXT":"LAST"} · {instrument}</small>
        <h2>{selected.shape.label}</h2>
        <Diagram key={instrument+selected.shape.label} instrument={instrument} info={selected.shape}/>
        <p>Sounding {selected.sounding.label} · {selected.sounding.keys.join(" ")}</p>
      </aside>
    </div>
    {summary&&<div className="all-shapes">{unique.map(info=><article key={instrument+info.label}>
      <h3>{info.label}</h3><Diagram info={info} instrument={instrument}/></article>)}</div>}
  </section>;
}

export function PersonalSheet({song,visible}:{song:Song;visible:boolean}){
  const [text,setText]=useState(""),[bpm,setBpm]=useState(90);
  const [status,setStatus]=useState("");
  const [time,setTime]=useState(0),[running,setRunning]=useState(false);
  const [cues,setCues]=useState<Cue[]>([]);
  const [revision,setRevision]=useState(0);
  const key="harmora:sheet:"+song.url;
  useEffect(()=>{if(!visible)setRunning(false)},[visible]);
  function render(value:string,speed:number){
    setRunning(false);setTime(0);setStatus("");
    try{setCues(parseSheet(value,speed));setRevision(r=>r+1)}
    catch(e){setCues([]);setStatus((e as Error).message)}
  }
  useEffect(()=>{
    try{
      const saved=localStorage.getItem(key);
      if(saved){const d=JSON.parse(saved);setText(d.text);setBpm(d.bpm);render(d.text,d.bpm)}
    }catch{setStatus("Saved sheet unavailable.")}
  },[key]);
  useEffect(()=>{
    if(!running)return;
    const start=performance.now()-time*1000;
    const interval=setInterval(()=>{
      const next=(performance.now()-start)/1000;
      if(next>=cues[cues.length-1].end){setRunning(false);setTime(0)}
      else setTime(next);
    },70);
    return ()=>clearInterval(interval);
  },[running,cues]);
  return <section className="personal">
    <h2>My chord sheet</h2>
    <p>Add your own chords and words. One chord per 4/4 bar at your chosen practice tempo. This is a silent practice guide.</p>
    <div className="tools">
      <label>Open an authorized text or basic ChordPro file
        <input type="file" accept=".txt,.cho,.chopro,.pro" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value="";
          if(!file)return;
          try{
            if(file.size>64000)throw Error("Keep files under 64 KB.");
            const value=await file.text();
            if(value.length>16000||value.includes("\0"))throw Error("Choose plain text up to 16,000 characters.");
            setText(value);render(value,bpm);
          }catch(err){setStatus(err instanceof Error?err.message:"Could not read file.")}
        }}/>
      </label>
      <p>Use chord rows or [chord]words. Only section headings in square brackets are supported. Remove file directives first.</p>
    </div>
    <div className="palette flex flex-wrap gap-2 my-3">
      {["C","Dm","Em","F","G","Am","Bdim","G7"].map(label=><button key={label} onClick={()=>{
        setText(v=>v+(v&&!v.endsWith("\n")?" ":"")+label);setCues([]);setRunning(false);setStatus("");
      }} aria-label={"Insert "+label}>{label}</button>)}
    </div>
    <textarea aria-label="Your chords and words" rows={4} maxLength={16000} value={text}
      placeholder={"[Intro]\nC  G  Am  F\n[Verse]\n[C]Your words [G]go here"}
      onChange={e=>{setText(e.target.value);setStatus("");setRunning(false);setCues([])}}/>
    <div className="tools">
      <label>Practice BPM<input type="number" min="30" max="240" value={bpm||""}
        onChange={e=>{setBpm(+e.target.value);setRunning(false);setCues([]);setStatus("")}}/></label>
      <button onClick={()=>render(text,bpm)}>Build sheet</button>
      <button onClick={()=>{
        try{parseSheet(text,bpm);localStorage.setItem(key,JSON.stringify({text,bpm}));render(text,bpm);setStatus("Source text and BPM saved on this device.")}
        catch(e){setStatus((e as Error).message)}
      }}>Save text locally</button>
      <button onClick={()=>{try{localStorage.removeItem(key);setStatus("Saved copy removed.")}catch{setStatus("Device storage unavailable.")}}}>Remove saved copy</button>
      {!!cues.length&&<button onClick={()=>setRunning(!running)}>{running?<Pause size={16}/>:<Play size={16}/>} {running?"Pause":"Follow bars"} · {clock(time)}</button>}
    </div>
    <p role="status">{status}</p>
    <Studio key={revision} manual source="Your arrangement" cues={cues} time={time} seek={t=>{setRunning(false);setTime(t)}}/>
  </section>;
}

export function LoopControls({audio,duration}:{audio:React.RefObject<HTMLAudioElement|null>;duration:number}){
  const [a,setA]=useState(0),[b,setB]=useState(duration),[loop,setLoop]=useState(false);
  const [marks,setMarks]=useState<{start:number;name:string}[]>([]);
  const [warning,setWarning]=useState("");
  const [taps,setTaps]=useState<number[]>([]);
  useEffect(()=>{
    const el=audio.current;
    if(!loop||!el)return;
    const timer=setInterval(()=>{
      if(!el.paused && (el.currentTime>=b||el.currentTime<a-.05))el.currentTime=a;
    },30);
    const repeat=()=>{el.currentTime=a;void el.play().catch(()=>setLoop(false))};
    el.addEventListener("ended",repeat);
    return ()=>{clearInterval(timer);el.removeEventListener("ended",repeat)};
  },[a,b,loop,audio]);
  return <div className="tools">
    <button onClick={()=>{const t=audio.current!.currentTime;if(b-t<.25){setWarning("Set A before B.");return}setWarning("");setA(t)}}>Set A · {a.toFixed(2)}</button>
    <button onClick={()=>{const t=audio.current!.currentTime;if(t-a<.25){setWarning("Set B at least 0.25 s after A.");return}setWarning("");setB(t)}}>Set B · {b.toFixed(2)}</button>
    <button aria-pressed={loop} onClick={()=>{if(!loop)audio.current!.currentTime=a;setLoop(!loop)}}><Repeat2 size={15}/>Loop</button>
    <button aria-label="Reset loop" onClick={()=>{setA(0);setB(duration);setLoop(false);setWarning("")}}><RotateCcw size={16}/></button>
    <button onClick={()=>{const now=performance.now();setTaps(now-(taps.at(-1)??0)>2500?[now]:[...taps,now].slice(-9))}}>Tap tempo {taps.length>1?Math.round(60000*(taps.length-1)/(taps[taps.length-1]-taps[0]))+" BPM":""}</button>
    <form onSubmit={e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get("name")).trim();
      if(name){setMarks([...marks,{start:audio.current!.currentTime,name}].sort((x,y)=>x.start-y.start));e.currentTarget.reset()}}}>
      <input aria-label="Section name" name="name" maxLength={32} placeholder="Section name"/><button>Mark here</button>
    </form>
    {marks.map((m,i)=><button key={i} onClick={()=>{setLoop(false);audio.current!.currentTime=m.start}}>{m.name} · {clock(m.start)}</button>)}
    {warning&&<span role="alert">{warning}</span>}
  </div>;
}
