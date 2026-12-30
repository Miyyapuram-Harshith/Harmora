import test from "node:test";
import assert from "node:assert/strict";
import {scores} from "./app/scores.ts";
import {arrange,exportMidi} from "./app/arrangement.ts";
import {positions,tuning} from "./app/notation.ts";
import {transform} from "./app/harmony.ts";

for(const score of scores)test(score.title+" preserves meter, guitar pitch and harmony",()=>{
  const data=arrange(score,transform);
  assert.equal(data.bars.length,8);
  let last=0;
  for(const n of data.lead){
    assert.ok(n.start>=last&&n.end>n.start&&n.end<=data.bars[n.bar].end);
    last=n.end;
    const [p]=positions({pitches:[n.midi],frets:null,start:n.start});
    assert.equal(p.shift,"");
    assert.equal(tuning[p.string]+p.fret,n.midi);
  }
  data.bars.forEach((bar,i)=>{
    assert.ok(Math.abs(bar.end-bar.start-score.beats*60/score.bpm)<1e-8);
    const pitches=data.backing.filter(n=>n.bar===i).map(n=>n.midi);
    const chord=transform(bar.label);
    assert.equal(Math.min(...pitches)%12,chord.bass);
    assert.deepEqual(new Set(pitches.map(p=>p%12)),new Set(chord.tones));
  });
  const midi=exportMidi(data,score.bpm,score.beats);
  assert.deepEqual([...midi.slice(8,14)],[0,1,0,2,1,224]);
});
test("invalid scores fail before playback",()=>{
  for(const melody of ["A4","- - - - - - - -","Z3 - - - - - - -"])
    assert.throws(()=>arrange({...scores[0],harmony:"C",melody},transform));
});

import {slug} from "./app/scores.ts";
import {strings,tabLines} from "./app/notation.ts";

test("Telugu texts and six-string tabs follow the written bars",()=>{
  assert.equal(new Set(scores.map(slug)).size,scores.length);
  const songs=scores.filter(s=>s.telugu);
  assert.ok(songs.length>=6);
  for(const s of songs){
    const {lead,bars}=arrange(s,transform);
    assert.equal(s.telugu.lines.length,bars.length);
    bars.forEach((bar,i)=>{
      assert.match(s.telugu.lines[i],/\p{Script=Telugu}/u);
      const notes=lead.filter(n=>n.bar===i);
      const slots=notes.map(n=>({
        ...positions({start:n.start,pitches:[n.midi],frets:null})[0],
        slot:Math.round((n.start-bar.start)*s.bpm/30)
      }));
      const lines=tabLines(s.beats*2,slots).split("\n");
      assert.equal(lines.length,6);
      const actual=[];
      for(let step=0;step<s.beats*2;step++)for(const line of lines){
        const fret=parseInt(line.slice(2+3*step,5+3*step),10);
        if(Number.isFinite(fret))actual.push(tuning[strings.indexOf(line[0])]+fret);
      }
      assert.deepEqual(actual,notes.map(n=>n.midi));
    });
  }
});
