import test from "node:test";
import assert from "node:assert/strict";
import {GET} from "./app/api/trending/route.ts";

test("validate links, preserve rank and expire cached chart on outage",async t=>{
  let now=Date.now();
  t.mock.method(Date,"now",()=>now);
  const entry={name:"Fixture",artistName:"Test",url:"https://music.apple.com/in/album/test"};
  const feed={country:"in",updated:new Date(now).toISOString(),results:[{...entry,url:"https://example.org"}]};
  const transport=t.mock.method(globalThis,"fetch",async()=>Response.json({feed}));
  assert.equal((await GET()).status,503);
  feed.results=[entry,{...entry,name:"Second"}];
  assert.deepEqual((await (await GET()).json()).songs,feed.results);
  await GET();
  assert.equal(transport.mock.callCount(),2);
  now+=300001;
  feed.results=[];
  assert.equal((await (await GET()).json()).stale,true);
  now+=86400000;
  assert.equal((await GET()).status,503);
});
