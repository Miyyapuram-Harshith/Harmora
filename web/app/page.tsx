"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, ArrowLeft, FileAudio, LockKeyhole, Moon, Sun, Upload, LoaderCircle, CirclePlay } from "lucide-react";

import {LoopControls,PersonalSheet,SongHeader,type Song} from "./studio";
import {Library,OpenScore,type Choice} from "./library";
import Tuner from "./tuner";
import Trending from "./trending";
import Catalog from "./catalog";
import {type Guide} from "./practice";
import References from "./references";

type Note = {midi:number; start:number; end:number; activation:number; bends:number[]};
type Result = {practice:Guide;model:string; duration:number; notes:Note[]};
import {names,pitch} from "./notation";
const swaras = "Sa r R g G M m P d D n N".split(" ");


function Strings() {
  return <svg className="strings" aria-hidden="true" viewBox="0 0 640 320" fill="none">
    <defs><linearGradient id="wire"><stop stopColor="currentColor" stopOpacity="0"/><stop offset=".45" stopColor="currentColor"/><stop offset=".84" stopColor="currentColor"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    {Array.from({length:54},(_,i)=><path key={i} stroke="url(#wire)" strokeWidth=".85" opacity=".72"
      d={`M0 ${190-i*1.6} C155 ${190+i*4}, 164 ${-200+i*11}, 323 ${150+i*1.3} S495 ${362-i*9}, 640 ${80+i*2}`}/>)}
  </svg>;
}

function Review({result,file,reading}:{result:Result;file:File;reading:boolean}) {
  const player = useRef<HTMLAudioElement>(null);
  const [time,setTime]=useState(0);
  const [sa,setSa]=useState("");
  const [unsupported,setUnsupported]=useState(false);
  useEffect(()=>{
    if(reading)return;
    const url=URL.createObjectURL(file);
    const audio=player.current!;
    audio.src=url;
    return ()=>{audio.pause();URL.revokeObjectURL(url)};
  },[file,reading]);
  const seek=(start:number)=>{
    const el=player.current!;
    setTime(start);
    if(reading)return;
    el.currentTime=start;
    el.play().catch(()=>setUnsupported(true));
  };
  return <section className="review">
    <p className="label">Transcription · {result.duration.toFixed(2)} s</p>
    <h1 className="break-all">{file.name}</h1>
    {reading?<p>Reading mode · Notes come from this file. Select a time to inspect it.</p>:<>
    <audio ref={player} controls className="w-full my-6" onError={()=>setUnsupported(true)}
      onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}/>
    <label className="flex gap-3 items-center text-sm">Playback speed
      <select defaultValue="1" onChange={e=>{player.current!.playbackRate=Number(e.target.value)}}>
        {[.5,.75,1,1.25].map(r=><option key={r} value={r}>{r}×</option>)}
      </select>
    </label>
    <Tuner/>
    <LoopControls audio={player} duration={result.duration}/>
    {unsupported && <p role="status">This browser couldn’t play the source. Try a WAV file for playback.</p>}
    </>}
    <References duration={result.duration} reading={reading} data={result.practice} time={time} seek={seek}/>
    <div className="flex gap-4 justify-between flex-wrap items-center">
      <h2>{result.notes.length} detected notes</h2>
      <label>Sa <select value={sa} onChange={e=>setSa(e.target.value)}>
        <option value="">Choose tonic</option>
        {names.map((n,i)=><option key={i} value={i}>{n}</option>)}
      </select></label>
    </div>
    {sa!=="" && <p>Hindustani shorthand relative to your Sa. Lowercase r, g, d, n are komal and m is tivra. Octaves appear in the Western note column.</p>}
    <p>{result.model} · Raw activation is uncalibrated. {reading?"Select a note to inspect it.":"Select a note to play from its onset."}</p>
    {result.notes.length===0 ? <p>Try a clearer clip with a single instrument.</p> :
    <div className="overflow-auto max-h-[48vh]"><table className="w-full">
      <thead><tr><th>Note</th>{sa!=="" && <th>Swara</th>}<th>Start (s)</th><th>End (s)</th><th>Activation</th></tr></thead>
      <tbody>{result.notes.map((n,i)=><tr key={i} data-active={time>=n.start && time<n.end}>
        <td><button onClick={()=>seek(n.start)} className="flex items-center gap-2">{!reading && <CirclePlay size={17}/>}{pitch(n.midi)}</button></td>
        {sa!=="" && <td>{swaras[(n.midi-Number(sa))%12]}</td>}
        <td>{n.start.toFixed(3)}</td><td>{n.end.toFixed(3)}</td><td>{n.activation.toFixed(3)}</td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

export default function Home(){
  const [choice,setChoice]=useState<Choice>();
  const input=useRef<HTMLInputElement>(null);
  const [song,setSong]=useState<Song>();
  const [mode,setMode]=useState<"Recording"|"MIDI"|"Write chords">("Recording");
  const [cursor,setCursor]=useState(0);
  function selectSong(value?:Song){
    if(busy)return;
    setError("");setReview(undefined);setSong(value);setMode("Recording");
    try{if(value && localStorage.getItem("harmora:sheet:"+value.url))setMode("Write chords")}catch{}
    setCursor(0);setListening("");
    window.scrollTo(0,0);
  }
  const [listening,setListening]=useState("");
  const [light,setLight]=useState(false);
  const [drag,setDrag]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [review,setReview]=useState<{file:File;result:Result}>();
  async function run(selected?:File,chords=false){
    if(busy) return;
    setError(""); setBusy(true);
    try {
      const file=selected ?? new File([await (await fetch(chords?"/chords.wav":"/leaps.wav")).blob()],chords?"Chords.wav":"Leaps.wav",{type:"audio/wav"});
      if(!/\.(wav|mp3|flac|m4a|mov|mp4)$/i.test(file.name)) throw Error("Choose one of the listed formats.");
      if(file.size>200*1024**2) throw Error("Choose a file up to 200 MiB.");
      const res=await fetch("http://127.0.0.1:8000/v1/transcriptions",{
        method:"POST",body:file,headers:{"Content-Type":"application/octet-stream","X-File-Extension":file.name.split(".").pop()!.toLowerCase()}
      });
      if(!res.ok) throw Error(res.status>=500?"Analysis failed on the local server.":(await res.json()).detail);
      setReview({file,result:await res.json()});window.scrollTo(0,0);
    } catch(e){
      setError(e instanceof TypeError?"Can’t reach the local transcription server on port 8000.":e instanceof Error?e.message:"Analysis failed.");
    } finally {setBusy(false)}
  }
  return <div className={light?"shell light":"shell"}>
    <header className="flex items-center justify-between">
      <div className="brand flex items-center gap-3"><AudioLines size={32}/>Harmora</div>
      <button className="theme" onClick={()=>setLight(!light)} aria-label={light?"Use dark theme":"Use light theme"}>{light?<Moon size={19}/>:<Sun size={19}/>}</button>
    </header>
    <main>
      {choice?<OpenScore choice={choice} back={()=>{
        setChoice(undefined);
        requestAnimationFrame(()=>document.getElementById("library")?.focus());
      }}/>:<>
      {song && <>
        <button className="back flex items-center gap-2" disabled={busy} onClick={()=>selectSong()}><ArrowLeft size={16}/>All songs</button>
        <SongHeader song={song} play={()=>setListening(song.spotify??"")}/>
        {listening && <Catalog listening={listening} onListen={setListening}/>}
        {!review && <>
          {!listening && <Tuner/>}
          <div className="methods"><h2>Practice this song</h2>
          <p>Choose a matching source. A catalog listing provides song details only. Harmora cannot verify that your file matches this performance.</p>
          <div className="tools">{(["Recording","MIDI","Write chords"] as const).map(m=>
            <button key={m} disabled={busy} aria-pressed={mode===m} onClick={()=>{setError("");setMode(m)}}>{m}</button>)}</div></div>
          <div hidden={mode!=="Write chords"}><PersonalSheet song={song} visible={mode==="Write chords"} /></div>
          <div hidden={mode!=="MIDI"}><References standalone reading={!!listening} duration={601} time={cursor} seek={setCursor} data={{attacks:[],progression:[],key_candidates:[]}}/></div>
        </>}
      </>}
      {!song && !review && !listening && (<section className="hero relative">
          <Strings/>
          <h1 className="relative">Music,<br/><em>understood.</em></h1>
          <p className="relative">Explore notes, chords, piano keys and guitar tabs.</p>
          <a className="relative library-link" href="#library">Browse practice library ↓</a>
        </section>)}
      {!song && review && <Catalog listening={listening} onListen={setListening} select={value=>{
        setSong(value);setListening("");window.scrollTo(0,0);
      }}/>}
      {song && review && <p>Using your local file for this song. Check that the versions match.</p>}
      {review?<><button className="back flex items-center gap-2" onClick={()=>setReview(undefined)}><ArrowLeft size={17}/>New transcription</button><Review reading={!!listening} {...review}/></>:
      <div hidden={!!song && mode!=="Recording"} className={listening||song?"":"discover"}>
        <div className="min-w-0">
        {!song && <Catalog listening={listening} onListen={setListening} select={selectSong}/>}
        <section className="drop flex flex-col items-center text-center" data-drag={drag}
          onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
          onDrop={e=>{e.preventDefault();setDrag(false);const f=e.dataTransfer.files[0];if(f)void run(f)}}>
          {busy?<LoaderCircle className="motion-safe:animate-spin" size={34}/>:<FileAudio size={34} strokeWidth={1.4}/>}
          <h2 role="status">{busy?"Listening for notes…":"Drop your recording here"}</h2>
          <p>WAV, MP3, FLAC, M4A, MP4 or MOV · 10 minutes · 200 MiB max</p>
          <input ref={input} hidden type="file" accept=".mp3,.wav,.flac,.m4a,.mp4,.mov" onChange={e=>{
            const f=e.target.files?.[0];if(f)void run(f);e.target.value="";
          }}/>
          <button className="primary flex gap-2 items-center" disabled={busy} onClick={()=>input.current?.click()}><Upload size={17}/>Choose file</button>
          {error && <p role="alert">{error}</p>}
        </section>
        <div className="below flex items-center justify-between flex-wrap gap-4">
          <span className="flex items-center gap-2"><LockKeyhole size={15}/>Processed locally. Upload only authorized recordings.</span>
          {!song && <><button className="flex items-center gap-2" disabled={busy} onClick={()=>run()}><CirclePlay size={18}/>Try a synthetic melody</button>
          <button className="flex items-center gap-2" disabled={busy} onClick={()=>run(undefined,true)}><CirclePlay size={18}/>Try a chord study</button></>}
        </div>
        </div>
        {!song && !listening && <Trending select={selectSong}/>}
      </div>}
      {!song&&!review&&!listening&&<Library disabled={busy} select={value=>{setChoice(value);window.scrollTo(0,0)}}/>}
      </>}
    </main>
  </div>
}
