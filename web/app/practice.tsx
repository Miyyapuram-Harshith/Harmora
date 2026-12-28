import {useEffect, useRef, useState} from "react";
import {Guitar, Piano, Play} from "lucide-react";

import SimpleNotes from "./simple-notes";
import {columns,names,pitch,strings,tuning,type Attack,type Frets} from "./notation";

type Chord = {start:number; end:number; label:string; pitches:number[]; shape:Frets};
export type Guide = {progression:Chord[]; attacks:Attack[]; key_candidates:string[]};
const patterns = {
  "Steady quarters":["↓","","↓","","↓","","↓",""],
  "Alternating eighths":["↓","↑","↓","↑","↓","↑","↓","↑"],
  "Syncopated":["↓","","↓","↑","","↑","↓","↑"],
};

function Keyboard({pitches,play}:{pitches:number[];play?: (n:number[])=>void}){
  const first = Math.max(21,12*Math.floor(Math.min(...pitches)/12));
  const last = Math.min(108,Math.max(first+23,12*Math.floor(Math.max(...pitches)/12)+11));
  const keys=Array.from({length:last-first+1},(_,j)=>first+j);
  const total=keys.filter(v=>!names[v%12].includes("♯")).length;
  let white = 0;
  return <div className="overflow-x-auto"><div className="keys" style={{minWidth:(last-first+1)*20}}>
    {keys.map(n=>{
      const sharp=names[n%12].includes("♯");
      const active=pitches.includes(n);
      const left=white;
      if(!sharp) white++;

      return <button key={n} aria-label={"Play "+pitch(n)} aria-pressed={active}
        disabled={!play} onClick={()=>play?.([n])} className={sharp?"sharp":""}
        style={{left:100*(left-(sharp ? .32 : 0))/total+"%",width:100*(sharp ? .64 : 1)/total+"%"}}>
        {active || n%12===0?pitch(n):""}
      </button>;
    })}
  </div></div>;
}

export default function Practice({data,time,seek,reading}:{reading:boolean;data:Guide;time:number;seek:(t:number)=>void}){
  const [guitar,setGuitar]=useState(false);
  const [pattern,setPattern]=useState<keyof typeof patterns>("Steady quarters");
  const [tempo,setTempo]=useState(80);
  const audio=useRef<AudioContext|null>(null);
  useEffect(()=>()=>{void audio.current?.close()},[]);
  function sound(notes:number[],strum=false){
    if(strum && audio.current){void audio.current.close();audio.current=null}
    const ctx=audio.current ??= new AudioContext();
    void ctx.resume();
    const start=ctx.currentTime+.03;
    (strum?patterns[pattern]:["↓"]).forEach((stroke,i)=>{
      if(!stroke)return;
      const order=stroke==="↑"?[...notes].reverse():notes;
      order.forEach((p,j)=>{
        const t=start+i*30/tempo+(strum?j*.015:0);
        const osc=ctx.createOscillator(), gain=ctx.createGain();
        osc.type="triangle";
        osc.frequency.value=440*2**((p-69)/12);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.12/Math.sqrt(notes.length),t+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.85);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);osc.stop(t+.86);
      });
    });
  }
  const {progression,attacks,key_candidates}=data;
  const changes=progression.reduce<Chord[]>((all,c)=>{
    const prev=all.at(-1);
    if(prev && prev.label===c.label && c.start-prev.end<.06) prev.end=c.end;
    else all.push({...c});
    return all;
  },[]);
  const active=progression.find(c=>time>=c.start && time<c.end);
  const chord=active ?? progression.find(c=>c.start>=time) ?? progression.at(-1);
  const attack=attacks.findLast(a=>a.start<=time) ?? attacks[0];
  const pitches=active?.pitches ?? attack.pitches;
  const shape=chord?.shape;
  const played=shape?.flatMap((f,i)=>f===null?[]:[tuning[i]+f]);
  return <section className="practice">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <h2>Chord progression</h2>
      <span className="text-sm">Possible keys · {key_candidates.join(" / ") || "Undetermined"}</span>
    </div>
    <p>{progression.length?"Estimated from overlapping notes. Gaps have no supported label. Select a chord to inspect it.":"No stable chord match. Try a recording with sustained harmony."}</p>
    <div className="progression flex gap-2 overflow-x-auto">
      {changes.map(c=><button key={c.start} aria-pressed={!!active && time>=c.start && time<c.end} onClick={()=>seek(c.start)}>
        <b>{c.label}</b><small>{c.start.toFixed(2)} s</small>
      </button>)}
    </div>
    <div className="switch flex gap-2">
      <button aria-pressed={!guitar} onClick={()=>setGuitar(false)}><Piano size={18}/>Piano</button>
      <button aria-pressed={guitar} onClick={()=>setGuitar(true)}><Guitar size={18}/>Guitar</button>
    </div>
    {!guitar?<div>
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <strong>{active?.label ?? (time<attack.start?"First attack":"Latest attack")} · {pitches.map(pitch).join("  ·  ")}</strong>
        {!reading && <button className="audition" onClick={()=>sound(pitches)}><Play size={15}/>Hear keys</button>}
      </div>
      <p>Gold keys show the chord or latest attack. {!reading && "Press any key to preview a synthesized tone."}</p>
      <Keyboard pitches={pitches} play={reading?undefined:sound}/>
    </div>:<>
      <h3>Suggested tab · standard tuning</h3>
      <p>Select a time to inspect it. Open strings show 0. Pick columns split a difficult group into separate notes at the same source time. ↑ and ↓ mark octave shifts. Sustains and bends are omitted.</p>
      <div className="flex overflow-x-auto tabular">
        <div className="sticky left-0"><span>sec</span>{[...strings].reverse().map(s=><b key={s}>{s}</b>)}</div>
        {attacks.map(a=>columns(a).map(({frets,mark},index)=>
          <button key={a.start+"-"+index} aria-pressed={attack===a} onClick={()=>seek(a.start)}
            aria-label={a.start.toFixed(2)+" seconds, "+mark+" "+frets.map((f,i)=>f===null?"":strings[i]+" fret "+f).join(" ")}>
            <span>{a.start.toFixed(2)}</span>
            {strings.map((_,i)=><b key={i}>{frets[5-i]??"─"}</b>)}
            <small className="block h-6 whitespace-nowrap px-1">{mark}</small>
          </button>))}
      </div>
    </>}
    <SimpleNotes attacks={attacks} current={attack} seek={seek} reading={reading}/>
    {guitar && <>
      <h3 className="mt-6">Strumming practice</h3>
      <p>Suggested 4/4 exercise. The original meter, tempo and pick directions are unknown.</p>
      {chord && <div className="flex gap-4 flex-wrap items-center">
        <strong>{active?"Current":time<chord.start?"Next":"Last"} shape · {chord.label}</strong>
        {shape?<span className="font-mono">Low E → high e &nbsp; {shape.map(f=>f??"×").join("  ")}</span>:"No compact shape found"}
      </div>}
      <div className="flex flex-wrap gap-4 my-4 items-center">
        <select aria-label="Practice rhythm" value={pattern} onChange={e=>setPattern(e.target.value as keyof typeof patterns)}>
          {Object.keys(patterns).map(k=><option key={k}>{k}</option>)}
        </select>
        <label className="flex gap-2 items-center">{tempo} BPM<input type="range" min="40" max="160" value={tempo} onChange={e=>setTempo(+e.target.value)}/></label>
        {!reading && played && <button className="audition" onClick={()=>sound(played,true)}><Play size={15}/>Hear one bar</button>}
      </div>
      <div className="beats grid grid-cols-8">{patterns[pattern].map((s,i)=><div key={i}>
        <small>{i%2?"&":1+i/2}</small><b>{s||"·"}</b>
      </div>)}</div>
      <p>↓ Down &nbsp; ↑ Up &nbsp; · Skip &nbsp; × Mute. Chord shapes may change octaves for easier strumming.</p>
    </>}
  </section>;
}
