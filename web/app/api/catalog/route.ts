import type {Page} from "../../links";

let token="",expires=0;
async function request(url:string, options:RequestInit) {
  const response=await fetch(url,{...options,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error(String(response.status));
  return response.json();
}

async function spotify(q:string, cursor:string):Promise<Page>{
  const {SPOTIFY_CLIENT_ID:id,SPOTIFY_CLIENT_SECRET:secret,SPOTIFY_MARKET:market}=process.env;
  if(!id||!secret||!market||!/^[A-Z]{2}$/.test(market)) return {items:[],error:"Spotify search needs server credentials and a market. Search on Spotify and paste a share link here."};
  if(!token||Date.now()>=expires){
    const data=await request("https://accounts.spotify.com/api/token",{
      method:"POST",headers:{Authorization:"Basic "+Buffer.from(id+":"+secret).toString("base64")},
      body:new URLSearchParams({grant_type:"client_credentials"})
    });
    if(typeof data.access_token!=="string")throw Error();
    token=data.access_token;
    expires=Date.now()+1000*(Number(data.expires_in)-60);
  }
  const params=new URLSearchParams({q,type:"track",limit:"10",offset:cursor||"0",market});
  const {tracks}=await request("https://api.spotify.com/v1/search?"+params,{headers:{Authorization:"Bearer "+token}});
  const items=tracks.items.filter((t:{id:string}|null)=>t && /^[a-zA-Z0-9]{22}$/.test(t.id))
    .map((t:{id:string;name:string;artists:{name:string}[]})=>({id:t.id,title:t.name,artist:t.artists.map(a=>a.name).join(", ")}));
  return {items,next:tracks.next && Number(cursor)<990?String(Number(cursor)+10):undefined};
}

async function youtube(q:string,cursor:string):Promise<Page>{
  const key=process.env.YOUTUBE_API_KEY;
  if(!key)return {items:[],error:"YouTube search needs a server API key. Open the search on YouTube instead."};
  const params=new URLSearchParams({part:"snippet",type:"video",videoCategoryId:"10",safeSearch:"strict",maxResults:"10",q});
  if(cursor)params.set("pageToken",cursor);
  const data=await request("https://www.googleapis.com/youtube/v3/search?"+params,{headers:{"X-Goog-Api-Key":key}});
  const items=data.items.filter((v:{id:{videoId:string}})=>/^[\w-]{11}$/.test(v.id.videoId))
    .map((v:{id:{videoId:string};snippet:{title:string;channelTitle:string}})=>({
      id:v.id.videoId,title:v.snippet.title,artist:v.snippet.channelTitle
    }));
  return {items,next:data.nextPageToken};
}

export async function POST(req:Request){
  const reply=(data:Page,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  const origin=req.headers.get("origin");
  if(!origin || !["http://127.0.0.1:3000","http://localhost:3000"].includes(origin) ||
      req.headers.get("content-type")!=="application/json")return reply({items:[],error:"Local requests only."},403);
  const body=await req.json().catch(()=>null);
  const {q,service,cursor=""}=body??{};
  if(typeof q!=="string"||!q.trim()||q.length>120||typeof cursor!=="string"||
    !(service==="Spotify"?/^(?:[1-9]?\d?0)?$/.test(cursor):service==="YouTube"&&/^[\w=-]{0,256}$/.test(cursor)))
    return reply({items:[],error:"Check your search."},400);
  try {
    return reply(await (service==="Spotify"?spotify:youtube)(q,cursor));
  } catch(e) {
    if(service==="Spotify" && e instanceof Error && e.message==="401")expires=0;
    return reply({items:[],error:"Search unavailable. Check provider access or quota, or search on the service."},502);
  }
}
