"use client";
import {Cards} from "./cards";
import {useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,Download,Pause,Play,Repeat2,RotateCcw} from "lucide-react";
import {scores,type Score} from "./scores";
import {arrange,exportMidi} from "./arrangement";
import {ensemble,type Frame,type Channel} from "./ensemble";
import {transform} from "./harmony";
import {positions,pitch,names,tabLines} from "./notation";
import {PersonalSheet,Studio} from "./studio";
import References from "./references";

export type Choice="MIDI"|"Text";
export function Library({select,disabled}:{select:(c:Choice)=>void;disabled:boolean}){
  const [filter,setFilter]=useState("All levels");
  const shown=scores.filter(s=>filter==="All levels"||s.level===filter);
  return <section className="library" id="library" tabIndex={-1}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="label">Harmora originals · {scores.length} scores</p><h2>Practice library</h2></div>
      <label>Difficulty <select value={filter} onChange={e=>{setFilter(e.target.value)}}>
        {["All levels","Easy","Intermediate","Advanced"].map(level=><option key={level}>{level}</option>)}
      </select></label>
    </div>
    <Cards items={shown.slice(0,4)} disabled={disabled}/>
    {shown.length>4&&<details key={filter}>
      <summary className="cursor-pointer py-3">Show all {shown.length} scores</summary>
      <Cards items={shown.slice(4)} disabled={disabled}/>
    </details>}
    <div className="flex gap-4 flex-wrap items-center">
      <button disabled={disabled} onClick={()=>select("MIDI")}>Import MIDI</button>
      <button disabled={disabled} onClick={()=>select("Text")}>Import chord sheet</button>
    </div>
  </section>;
}

const swaras="Sa r R g G M m P d D n N".split(" ");
export function Player({score}:{score:Score}){
  const data=useMemo(()=>arrange(score,transform),[score]);
  const [settings,setSettings]=useState({bpm:score.bpm,from:0,to:data.bars.length-1,loop:false,step:0,count:false});
  const [mix,setMix]=useState({lead:true,backing:true,click:false});
  const [frame,setFrame]=useState<Frame>({time:0,pass:1,count:0,tempo:score.bpm});
  const [playing,setPlaying]=useState(false);
  const [error,setError]=useState("");
  const engine=useRef<ReturnType<typeof ensemble>|null>(null);
  const activeRow=useRef<HTMLDivElement>(null);
  const scroll=useRef<HTMLDivElement>(null);
  const bar=Math.max(0,data.bars.findIndex(b=>frame.time>=b.start&&frame.time<b.end));
  const notation=useMemo(()=>data.bars.map((_,i)=>data.lead.filter(n=>n.bar===i).map(n=>{
    const [pos]=positions({start:n.start,pitches:[n.midi],frets:null});
    return {...n,...pos,slot:Math.round((n.start-data.bars[i].start)*score.bpm/30),swara:swaras[(n.midi-score.sa)%12]};
  })),[data,score]);
  useEffect(()=>()=>engine.current?.stop(),[]);
  useEffect(()=>{
    const row=activeRow.current,box=scroll.current;
    if(!row||!box)return;
    if(row.offsetTop<box.scrollTop||row.offsetTop+row.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=row.offsetTop;
    row.scrollLeft=0;
  },[bar]);
  useEffect(()=>{
    const row=activeRow.current;
    const key=row?.querySelector<HTMLElement>('[aria-current="step"]');
    if(row&&key&&(key.offsetLeft<row.scrollLeft||key.offsetLeft+key.offsetWidth>row.scrollLeft+row.clientWidth))
      row.scrollLeft=key.offsetLeft-10;
  },[frame.time,frame.count]);
  function pause(){
    engine.current?.stop();engine.current=null;setPlaying(false);
    setFrame(f=>({...f,count:0}));
  }
  function seek(time:number){
    pause();
    const start=data.bars[settings.from].start,end=data.bars[settings.to].end;
    if(time<start||time>=end)setSettings({...settings,from:0,to:data.bars.length-1});
    setFrame({time,count:0,pass:1,tempo:settings.bpm});
  }
  function configure(patch:Partial<typeof settings>){
    pause();
    const next={...settings,...patch};
    setSettings(next);
    setFrame({time:data.bars[next.from].start,pass:1,count:0,tempo:next.bpm});
  }
  function play(){
    setError("");
    try{
      const player=ensemble(score,data,settings,frame.time,mix,setFrame,()=>{
        engine.current=null;setPlaying(false);
        setFrame({time:data.bars[settings.from].start,count:0,tempo:settings.bpm,pass:1});
      });
      engine.current=player;setPlaying(true);
      player.resume.catch(()=>{if(engine.current===player){pause();setError("Audio playback was blocked.")}});
    }catch{setError("Web Audio is unavailable in this browser.")}
  }
  function toggle(channel:Channel){
    const on=!mix[channel];
    setMix({...mix,[channel]:on});engine.current?.mute(channel,on);
  }
  function download(){
    const href=URL.createObjectURL(new Blob([exportMidi(data,score.bpm,score.beats)],{type:"audio/midi"}));
    const a=document.createElement("a");a.href=href;a.download=score.title+".mid";a.click();
    setTimeout(()=>URL.revokeObjectURL(href),10000);
  }
  return <>
    <section className="song-title">
      <div className="label">Harmora original · {score.level} · {score.beats}/4</div>
      {score.telugu&&<p className="native-title" lang="te">{score.telugu.title}</p>}
      <h1>{score.title}</h1>
      <p>{score.focus}</p>
      <div className="flex gap-4 items-center flex-wrap mt-4">
        <strong>{score.key}</strong><span>Sa = {names[score.sa]}</span><span>{score.bpm} BPM</span>
        <button className="audition" onClick={download}><Download size={15}/>Original MIDI</button>
      </div>
    </section>
    <section className="rehearsal">
      <div className="tools">
        <button className="transport" onClick={playing?pause:play}>{playing?<Pause size={17}/>:<Play size={17}/>}{playing?"Pause":"Play score"}</button>
        <button aria-label="Rewind selection" onClick={()=>seek(data.bars[settings.from].start)}><RotateCcw size={17}/></button>
        <strong>{frame.count?"Count in · "+frame.count:"Bar "+(bar+1)+" / "+data.bars.length} · {frame.tempo} BPM · Pass {frame.pass}</strong>
      </div>
      <div className="tools">
        {(["lead","backing","click"] as Channel[]).map((c,i)=><button key={c} aria-pressed={mix[c]} onClick={()=>toggle(c)}>
          {["Melody","Accompaniment","Metronome"][i]}</button>)}
        <button aria-pressed={settings.count} onClick={()=>configure({count:!settings.count})}>Count in</button>
      </div>
      <div className="tools">
        <label>Start tempo · {settings.bpm} BPM<input type="range" min="40" max="180" value={settings.bpm} onChange={e=>configure({bpm:+e.target.value})}/></label>
        <label>First bar<select value={settings.from} onChange={e=>configure({from:+e.target.value})}>
          {data.bars.map((_,i)=><option key={i} disabled={i>settings.to} value={i}>{i+1}</option>)}</select></label>
        <label>Last bar<select value={settings.to} onChange={e=>configure({to:+e.target.value})}>
          {data.bars.map((_,i)=><option key={i} disabled={i<settings.from} value={i}>{i+1}</option>)}</select></label>
        <button aria-pressed={settings.loop} onClick={()=>configure({loop:!settings.loop})}><Repeat2 size={16}/>Loop bars</button>
        {settings.loop&&<label>Each pass<select value={settings.step} onChange={e=>configure({step:+e.target.value})}>
          {[0,2,5,10].map(n=><option key={n} value={n}>{n?"+"+n+" BPM":"Same tempo"}</option>)}</select></label>}
      </div>
      {error&&<p role="alert">{error}</p>}
      <p>Change the mix while playing. Tempo and range changes restart the selection on your next play. Loops stop accelerating at 180 BPM.</p>
    </section>
    <section className="written">
      <h2>Guitar tabs{score.telugu?" and Telugu lyrics":""}</h2>
      <p>Each column lasts an eighth note. Play the numbered frets and let held notes ring as shown in the melody. Select a bar to cue it.</p>
      <div className="tab-grid">
        {data.bars.map((b,i)=><button className={score.beats>4?"long-tab":undefined} key={i} aria-current={bar===i?"step":undefined} onClick={()=>seek(b.start)}>
          <span className="flex justify-between"><b>{b.label}</b><small>Bar {i+1}</small></span>
          {score.telugu&&<span lang="te">{score.telugu.lines[i]}</span>}
          <code>{tabLines(score.beats*2,notation[i])}</code>
        </button>)}
      </div>
    </section>
    <section className="written">
      <h2>Melody</h2>
      <p>Piano · guitar · Hindustani swara. Select a note to pause and cue it. A dot marks a rest.</p>
      <div className="written-scroll" ref={scroll}>
        {data.bars.map((b,i)=><div className="written-row" ref={bar===i?activeRow:null} key={i} data-current={bar===i}>
          <button className="bar-label" onClick={()=>seek(b.start)}><small>{b.section} · {i+1}</small><b>{b.label}</b></button>
          {Array.from({length:score.beats*2},(_,step)=>{
            const start=b.start+step*30/score.bpm;
            const n=notation[i].find(note=>Math.abs(note.start-start)<.0001);
            if(!n)return notation[i].some(note=>note.start<start && note.end>start+.0001)?null:<span key={step}>·</span>;
            return <button key={step} style={{flexGrow:Math.round((n.end-n.start)*score.bpm/30)}}
              aria-current={frame.time>=n.start&&frame.time<n.end&&!frame.count?"step":undefined} onClick={()=>seek(n.start)}>
              <b>{pitch(n.midi)}</b><code>{n.tab}</code><small>{n.swara}</small>
            </button>;
          })}
        </div>)}
      </div>
      <p>Standard guitar tuning. E is low and e is high. The swara row uses chromatic shorthand relative to Sa.</p>
    </section>
    <section className="written">
      <h2>Strumming exercise</h2>
      <p>Suggested guitar pattern · one arrow per eighth note. Skip the dots and keep your hand moving. The backing track holds each chord.</p>
      <div className="flex flex-wrap gap-4 my-4">
        {(score.beats===7?["↓ · ↓ ↑ ↓ ↑","↓ · ↓ ↑","↓ · ↓ ↑"]:score.beats===3?["↓ · ↓ ↑ ↓ ↑"]:["↓ · ↓ ↑","· ↑ ↓ ↑"]).map((pattern,i)=>
          <code key={i} className="label text-xl" aria-label={pattern.replaceAll("↓","down").replaceAll("↑","up").replaceAll("·","skip")}>{pattern}</code>)}
      </div>
    </section>
    <Studio source="Written harmony · sheet changes do not alter playback" cues={data.bars} time={frame.time} seek={seek} manual/>
  </>;
}

export function OpenScore({choice,back}:{choice:Choice;back:()=>void}){
  const [time,setTime]=useState(0);
  return <>
    <button className="back flex gap-2 items-center" onClick={back}><ArrowLeft size={16}/>Back to library</button>
    {choice==="MIDI"?<References standalone reading={false} duration={601} time={time} seek={setTime}
      data={{attacks:[],progression:[],key_candidates:[]}}/>:
    <PersonalSheet visible song={{url:"local:personal",title:"My sheet",artist:"",provider:"Local"}}/>}
  </>;
}
