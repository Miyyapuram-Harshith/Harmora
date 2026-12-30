"use client";
import {useState} from "react";
import Link from "next/link";
import {AudioLines,Moon,Sun} from "lucide-react";

export default function Shell({children}:{children:React.ReactNode}){
  const [light,setLight]=useState(false);
  return <div className={light?"shell light":"shell"}>
    <header className="flex items-center justify-between gap-3">
      <Link href="/" className="brand flex items-center gap-3"><AudioLines size={32}/>Harmora</Link>
      <nav className="flex items-center gap-4">
        <Link href="/telugu"><span lang="te">తెలుగు</span> <span className="hidden sm:inline">Guitar tabs</span></Link>
        <button className="theme" onClick={()=>setLight(!light)} aria-label={light?"Use dark theme":"Use light theme"}>{light?<Moon size={19}/>:<Sun size={19}/>}</button>
      </nav>
    </header>
    {children}
    <footer className="flex flex-wrap justify-between gap-3">
      <Link href="/#library">Practice library</Link>
      <span>Developed by <strong>MultiCodeStudio</strong></span>
    </footer>
  </div>;
}
