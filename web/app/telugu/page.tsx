import {scores} from "../scores";
import {Cards} from "../cards";
import {meta} from "../seo";
export const metadata=meta("/telugu","Telugu songs with guitar tabs and chords | Harmora",
  "తెలుగు పాటలు • Learn six original Telugu songs with lyrics, easy guitar tabs, piano notes and swaras. Choose a song and loop the bars you want to practice.");
export default function Telugu(){
  return <main className="collection">
    <p className="label" lang="te">తెలుగు పాటలు · గిటార్ సాధన</p>
    <h1>Telugu guitar tabs</h1>
    <p>Six original songs with Telugu lyrics, piano notes and chord diagrams. Start with Matti Vaasana for a steady four-beat pulse or try the seven beats of Edu Adugulu.</p>
    <Cards items={scores.filter(s=>s.telugu)}/>
    <h2>Reading the tabs</h2>
    <p>In the melody, B-3 means the third fret of the B string. On the six-line tab, read from left to right with the thin e string on top. Zero means an open string. Select a bar to cue the player, then mute the melody to play your part.</p>
  </main>;
}
