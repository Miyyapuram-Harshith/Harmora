import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {slug,type Score} from "./scores";

export function Cards({items,disabled=false}:{items:Score[];disabled?:boolean}){
  return <div className="score-cards">
    {items.map(s=><Link key={s.title} href={"/songs/"+slug(s)} prefetch={false}
      aria-disabled={disabled} tabIndex={disabled?-1:undefined}>
      <span className="flex justify-between items-center">{s.level}<ArrowUpRight size={17}/></span>
      <strong>{s.telugu&&<span lang="te">{s.telugu.title}</span>}{s.title}</strong>
      <small>{s.key} · {s.beats}/4 · {s.bpm} BPM</small>
    </Link>)}
  </div>;
}
