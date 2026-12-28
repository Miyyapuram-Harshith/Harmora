import {useEffect,useState} from "react";
import {pitch,tuning} from "./notation";
import {frequency,deviation} from "./pitch";

export default function Tuner(){
  const [enabled,setEnabled]=useState(false),[string,setString]=useState(40);
  const [hz,setHz]=useState<number|null>(null),[error,setError]=useState("");
  useEffect(()=>{
    if(!enabled)return;
    let cancelled=false,stream:MediaStream|undefined,timer:number|undefined;
    const ctx=new AudioContext();
    const stop=()=>{
      window.clearInterval(timer);
      stream?.getTracks().forEach(track=>track.stop());
      if(ctx.state!=="closed")void ctx.close();
    };
    const close=()=>{if(document.hidden)setEnabled(false)};
    document.addEventListener("visibilitychange",close);
    async function start(){
      try{
        await ctx.resume();
        if(cancelled)return;
        stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
        if(cancelled){stop();return}
        const analyser=ctx.createAnalyser();
        analyser.fftSize=ctx.sampleRate>96000?8192:4096;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const buffer=new Float32Array(analyser.fftSize);
        timer=window.setInterval(()=>{
          analyser.getFloatTimeDomainData(buffer);
          setHz(frequency(buffer,ctx.sampleRate));
        },120);
      }catch{
        if(!cancelled){setError("Microphone unavailable. Check your browser permission.");setEnabled(false)}
      }
    }
    void start();
    return ()=>{cancelled=true;document.removeEventListener("visibilitychange",close);stop()};
  },[enabled]);
  const cents=hz?deviation(hz,string):null;
  return <div className="tuner">
    <button className="audition" aria-pressed={enabled} onClick={()=>{
      setHz(null);setError("");setEnabled(!enabled);
    }}>{enabled?"Stop microphone":"Tune guitar · use microphone"}</button>
    {enabled&&<>
      <label>Open string <select value={string} onChange={e=>setString(+e.target.value)}>
        {tuning.map(n=><option key={n} value={n}>{pitch(n)}</option>)}
      </select></label>
      <strong>{hz && cents!==null?hz.toFixed(1)+" Hz · "+(cents>0?"+":"")+cents+" cents · "+
        (Math.abs(cents)<=4?"In tune":cents<0?"Flat":"Sharp"):"Pluck one string"}</strong>
      <small>A4 = 440 Hz · Use in a quiet room. Audio stays in this tab.</small>
    </>}
    {error&&<span role="alert">{error}</span>}
  </div>;
}
