import test from "node:test";
import assert from "node:assert/strict";
import {pairs,columns,positions,tuning} from "./app/notation.ts";

test("match tab labels to piano pitches even across crossed strings",()=>{
  assert.deepEqual(pairs({pitches:[40,54,69],frets:[0,null,4,null,null,5]}),[
    {tab:"E-0",key:"E2"},{tab:"D-4",key:"F♯3"},{tab:"e-5",key:"A4"}
  ]);
  assert.deepEqual(pairs({pitches:[45,47],frets:[7,0,null,null,null,null]}),[
    {tab:"A-0",key:"A2"},{tab:"E-7",key:"B2"}
  ]);
});

test("preserve duplicated pitches and unresolved groups",()=>{
  assert.deepEqual(pairs({pitches:[64,64],frets:[null,null,null,null,5,0]}),[
    {tab:"B-5",key:"E4"},{tab:"e-0",key:"E4"}
  ]);
  assert.deepEqual(pairs({pitches:[36],frets:null}),[{tab:"A-3 (↑1 oct)",key:"C2"}]);
});

test("individual positions preserve the nearest available octave for all MIDI notes",()=>{
  for(let midi=0;midi<=127;midi++){
    const a={start:0,pitches:[midi],frets:null};
    const [p]=positions(a);
    const played=tuning[p.string]+p.fret;
    assert.equal(Math.abs(played-midi)%12,0);
    assert.ok(played>=40 && played<=84);
    assert.ok(played===midi || (midi<40 && played<52) || (midi>84 && played>72));
    assert.equal(Boolean(p.shift),played!==midi);
  }
});
test("unplayable simultaneous notes become individual tab columns",()=>{
  const a={start:0,pitches:[40,41,85],frets:null};
  assert.deepEqual(pairs(a).map(p=>p.tab),["E-0","E-1","e-9 (↓1 oct)"]);
  assert.deepEqual(columns(a).map(c=>c.mark),["Pick 1","Pick 2","Pick 3 ↓1 oct"]);
});
