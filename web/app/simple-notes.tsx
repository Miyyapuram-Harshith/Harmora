import {useEffect,useMemo,useRef} from "react";
import {pairs,type Attack} from "./notation";

export default function SimpleNotes({attacks,current,seek,reading}:{
  attacks:Attack[]; current:Attack; seek:(seconds:number)=>void; reading:boolean;
}){
  const rows=useMemo(()=>attacks.map(a=>({start:a.start,notes:pairs(a),split:!a.frets && a.pitches.length>1})),[attacks]);
  const list=useRef<HTMLDivElement>(null);
  const selected=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const box=list.current, row=selected.current;
    if(!box || !row)return;
    const y=row.offsetTop;
    if(y<box.scrollTop || y+row.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=Math.max(0,y-box.clientHeight/3);
  },[current]);
  return <section className="simple-notes" aria-label="Simple notes">
    <h3>Simple guitar tabs &amp; piano keys</h3>
    <p>Read down in time. Play + together and → one at a time. {reading?"Select a row to inspect it.":"Select a row to replay from there."}</p>
    <div className="pair-row pair-head"><span>Time</span><span>Guitar tab</span><span>Piano keys</span></div>
    <div className="pair-list" ref={list}>
      {rows.map(({start,notes,split})=>{
        const active=start===current.start;
        return <button className="pair-row" key={start} ref={active?selected:null}
          aria-current={active?"step":undefined} onClick={()=>seek(start)}>
          <span>{start.toFixed(2)} s</span>
          <span>{notes.map(n=>n.tab).join(split?" → ":" + ")}</span>
          <span>{notes.map(n=>n.key).join(split?" → ":" + ")}</span>
        </button>;
      })}
    </div>
    <p>Standard tuning · <b>E</b> is the lowest string and <b>e</b> is the highest. <b>e-5</b> means fret 5 on high e. <b>0</b> means open. ↑ and ↓ show octave shifts for guitar only. Piano keys keep the detected octave. On piano, C4 is middle C and ♯ means sharp.</p>
  </section>;
}
