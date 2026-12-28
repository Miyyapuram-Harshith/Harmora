const feedUrl="https://rss.marketingtools.apple.com/api/v2/in/music/most-played/10/songs.json";
const ttl=300_000;
type Entry={name:string;artistName:string;url:string;releaseDate?:string;genres?:{name:string}[]};
type Chart={songs:Entry[]; updated:string; checked:number};
let cache:Chart|undefined;
let inflight:Promise<Chart>|undefined;

async function load():Promise<Chart>{
  const res=await fetch(feedUrl,{cache:"no-store",signal:AbortSignal.timeout(8000),redirect:"error"});
  if(!res.ok)throw Error();
  const {feed}=await res.json();
  if(feed?.country!=="in" || !Array.isArray(feed.results) || !feed.results.length)throw Error();
  const songs=feed.results.slice(0,10).map(({name,artistName,url,releaseDate,genres}:Entry)=>{
    if(typeof name!=="string" || typeof artistName!=="string" ||
       typeof url!=="string" || !url.startsWith("https://music.apple.com/in/"))throw Error();
    return {name,artistName,url,releaseDate,genres:genres?.map(g=>({name:g.name}))};
  });
  return {songs,updated:new Date(feed.updated).toISOString(),checked:Date.now()};
}

export async function GET(){
  const headers={"Cache-Control":"no-store"};
  let stale=false;
  if(!cache || Date.now()-cache.checked>=ttl){
    try{
      inflight??=load().finally(()=>{inflight=undefined});
      cache=await inflight;
    }catch{
      if(!cache || Date.now()-cache.checked>=86400000)
        return Response.json({error:"Chart unavailable"},{status:503,headers});
      stale=true;
    }
  }
  return Response.json({...cache,stale},{headers});
}
