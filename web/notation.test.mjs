import test from "node:test";
import assert from "node:assert/strict";
import {pairs} from "./app/notation.ts";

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
  assert.deepEqual(pairs({pitches:[36],frets:null}),[{tab:null,key:"C2"}]);
});
