import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";

const read=file=>readFileSync(".next/server/app/"+file,"utf8");
const files=readdirSync(".next/server/app/songs").filter(f=>f.endsWith(".html"));
const origin=process.env.HARMORA_SITE_URL&&new URL(process.env.HARMORA_SITE_URL).origin;
const sitemap=read("sitemap.xml.body");
const paths=["/","/telugu",...files.map(f=>"/songs/"+f.slice(0,-5))];
const titles=new Set(),descriptions=new Set();
assert.ok(files.length>=14);
assert.equal(sitemap.match(/<loc>/g)?.length??0,origin?paths.length:0);
assert.ok(read("robots.txt.body").includes("Disallow: /api/"));
for(const path of paths){
  const html=read(path==="/"?"index.html":path.slice(1)+".html");
  const title=html.match(/<title>(.+?)<\/title>/)?.[1];
  const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title&&description&&html.includes("MultiCodeStudio"),path);
  assert.equal(html.match(/<h1[ >]/g)?.length,1,path);
  assert.ok(html.includes('property="og:title"'),path);
  if(path.startsWith("/songs/"))assert.ok(html.includes("tab-grid"),path);
  if(origin){
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(sitemap.includes("<loc>"+origin+path+"</loc>"),path);
  }else assert.ok(!html.includes('rel="canonical"'),path);
  titles.add(title);
  descriptions.add(description);
}
assert.equal(titles.size,paths.length);
assert.equal(descriptions.size,paths.length);
console.log(paths.length,"static pages verified");
