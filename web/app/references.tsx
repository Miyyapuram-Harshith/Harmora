import {Studio} from "./studio";
import {useRef,useState} from "react";
import Practice,{type Guide} from "./practice";

type Source={name:string;guide:Guide};

export default function References({data,time,seek,reading,duration,standalone=false}:{standalone?:boolean;
  data:Guide;time:number;seek:(time:number)=>void;reading:boolean;duration:number;
}){
  const [files,setFiles]=useState<Source[]>([]);
  const [index,setIndex]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const picker=useRef<HTMLInputElement>(null);
  const sources=[{name:"Harmora",guide:data},...files];
  const source=sources[index];

  async function add(file:File){
    setError("");
    if(!/\.midi?$/i.test(file.name)||file.size>131072){
      setError("Choose a .mid or .midi file up to 128 KiB.");
      return;
    }
    setBusy(true);
    try{
      const result=await fetch("http://127.0.0.1:8000/v1/references",{
        method:"POST",headers:{"Content-Type":"audio/midi"},body:file
      });
      if(!result.ok)throw Error(result.status===422?(await result.json()).detail:"Cannot load this reference.");
      const guide:Guide=await result.json();
      if(!guide.attacks.length || guide.attacks[0].start>=duration)
        throw Error("This MIDI has no notes within the recording.");
      setFiles(previous=>[...previous,{name:file.name,guide}]);
      setIndex(files.length+1);
    }catch(e){
      setError(e instanceof TypeError?"Cannot reach the local MIDI reader.":e instanceof Error?e.message:"Import failed.");
    }finally{setBusy(false)}
  }
  function selectTime(t:number){
    if(t<duration)seek(t);
    else setError("This reference time is beyond the recording. Check that the versions match.");
  }
  return <>
    <Studio key={index+":"+source.name} source={index?"Reference · "+source.name:"Harmora · estimated"} cues={source.guide.progression} time={time} seek={selectTime}/>
    <section className="references" aria-label="Chord references">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <strong>{standalone?"Start with MIDI":"Compare chord references"}</strong>
        <input hidden type="file" accept=".mid,.midi" ref={picker} onChange={e=>{
          const file=e.target.files?.[0];e.target.value="";if(file)void add(file);
        }}/>
        <button className="audition" disabled={busy||files.length>=3} onClick={()=>picker.current?.click()}>
          {busy?"Reading MIDI…":files.length>=3?"3 references loaded":"+ Add MIDI reference"}
        </button>
      </div>
      <p>Use a time-aligned Chordify export or another MIDI file you’re allowed to use. Match the recording and starting time.</p>
      {error && <p role="alert">{error}</p>}
      {!!files.length && <>
        <div className="flex flex-wrap items-center gap-2">
          {sources.map((s,i)=>standalone&&!i?null:<button className="audition break-all" aria-pressed={index===i}
            key={i} onClick={()=>{setIndex(i);setError("")}}>{i?i+" · ":""}{s.name}</button>)}
          {index>0 && <button disabled={busy} onClick={()=>{
            setFiles(files.filter((_,i)=>i!==index-1));setIndex(standalone&&files.length>1?1:0);setError("");
          }}>Remove selected</button>}
        </div>
        <p>At {time.toFixed(2)} s · Chords inferred separately from each source</p>
        {sources.map((s,i)=>standalone&&!i?null:<div className="flex justify-between gap-3" key={i}>
          <span className="truncate">{s.name}</span>
          <strong className="shrink-0">{s.guide.progression.find(c=>c.start<=time && time<c.end)?.label ?? "No chord match"}</strong>
        </div>)}
        <p className="break-all">Practice source · {source.name}. {standalone?"Select a time to inspect the score.":"The recording and detected note table stay unchanged."}</p>
      </>}
    </section>
    {source.guide.attacks.length>0 && <Practice key={index+String(reading)} reading={reading}
      data={source.guide} time={time} seek={selectTime}/>}
  </>;
}
