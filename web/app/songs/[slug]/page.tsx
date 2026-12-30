import {notFound} from "next/navigation";
import Link from "next/link";
import {scores,slug} from "../../scores";
import {Player} from "../../library";
import {meta} from "../../seo";

type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>scores.map(s=>({slug:slug(s)}));
async function lookup({params}:Props){
  const name=(await params).slug;
  return scores.find(s=>slug(s)===name)??notFound();
}
export async function generateMetadata(props:Props){
  const s=await lookup(props);
  const title=s.telugu?s.telugu.title+" · "+s.title:s.title;
  return meta("/songs/"+slug(s),title+" guitar tabs and chords | Harmora",
    "Practice "+s.title+" in "+s.key+" at "+s.bpm+" BPM with "+(s.telugu?"Telugu lyrics, ":"")+"guitar tabs, piano notes and swaras. "+s.focus);
}
export default async function SongPage(props:Props){
  const score=await lookup(props);
  const index=scores.indexOf(score);
  const prev=scores[(index+scores.length-1)%scores.length];
  const next=scores[(index+1)%scores.length];
  return <main>
    <Link className="back inline-block" href={score.telugu?"/telugu":"/#library"}>← {score.telugu?"Telugu songs":"Practice library"}</Link>
    <Player key={slug(score)} score={score}/>
    <nav aria-label="More songs" className="flex justify-between flex-wrap gap-4 mt-10">
      <Link href={"/songs/"+slug(prev)}>← {prev.title}</Link>
      <Link href={"/songs/"+slug(next)}>{next.title} →</Link>
    </nav>
  </main>;
}
