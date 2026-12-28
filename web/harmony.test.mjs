import test from "node:test";
import assert from "node:assert/strict";
import {parseSheet,transform,voicing} from "./app/harmony.ts";
test("capo, slash bass, transposition and simplification",()=>{
  assert.equal(transform("D/F#",-2).label,"C/E");
  assert.equal(transform("Fm7",2,true).label,"Gm");
  assert.equal(transform("Bbmaj7",2,true).label,"C");
  assert.deepEqual(transform("Am7").keys,["A","C","E","G"]);
  assert.equal(transform("X7"),null);
});
test("user supplied sheets keep words, section and explicit practice grid",()=>{
  const s=parseSheet("[Verse]\n[C]one [F]two\nG7 | Am",120);
  assert.equal(s[1].start,2);assert.equal(s[1].words,"two");assert.equal(s[3].section,"Verse");
  assert.throws(()=>parseSheet("X",100));
});
test("diagram strings produce exactly the requested chord and bass",()=>{
  for(const [uke,open] of [[false,[40,45,50,55,59,64]],[true,[67,60,64,69]]]){
    for(const chord of ["C","Am","G7","C/E","Fm7","D","Bdim"]){
      const info=transform(chord);
      const options=voicing(info,uke);
      if(!uke || chord==="C")assert.ok(options.length,chord);
      for(const frets of options){
        const notes=frets.flatMap((f,i)=>f<0?[]:[open[i]+f]);
        assert.equal(Math.min(...notes)%12,info.bass);
        assert.deepEqual(new Set(notes.map(n=>n%12)),new Set(info.tones));
      }
    }
  }
});

import {GET} from "./app/api/song/route.ts";
test("song lookup rejects non-IDs and returns only matched catalog fields",async t=>{
  const request=id=>GET(new Request("http://localhost/api/song?id="+id));
  assert.equal((await request("invalid")).status,400);
  t.mock.method(globalThis,"fetch",async()=>Response.json({results:[
    {trackId:76543,kind:"song",trackTimeMillis:12},
    {trackId:12345,kind:"song",collectionName:"Test",trackTimeMillis:155250,previewUrl:"excluded"}
  ]}));
  assert.deepEqual(await (await request("12345")).json(),{album:"Test",duration:155.25});
  assert.equal((await request("12346")).status,404);
});

import {frequency,deviation} from "./app/pitch.ts";
test("tuner measures isolated synthetic strings and rejects silence",()=>{
  for(const rate of [44100,48000,96000]){
    for(const midi of [40,45,50,55,59,64]){
      const hz=440*2**((midi-69+.13)/12);
      const samples=Float32Array.from({length:4096},(_,i)=>{
        const phase=2*Math.PI*i*hz/rate;
        return .5*Math.sin(phase)+.2*Math.sin(2*phase);
      });
      assert.ok(Math.abs(deviation(frequency(samples,rate),midi)-13)<=1);
    }
    assert.equal(frequency(new Float32Array(4096),rate),null);
  }
});

import {chordChanges} from "./app/harmony.ts";
test("consolidating octave fragments leaves source events and longer gaps intact",()=>{
  const events=[{start:0,end:.3,label:"Am"},{start:.31,end:.8,label:"Am"},{start:1,end:2,label:"Am"}];
  const merged=chordChanges(events);
  assert.equal(merged.length,2);
  assert.equal(merged[0].end,.8);
  assert.equal(events[0].end,.3);
});
