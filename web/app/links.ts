export type Service = "Spotify" | "YouTube";
export type Item = {id:string; title:string; artist:string};
export type Page = {items:Item[]; next?:string; error?:string};

export function spotifyPath(value:string) {
  const uri=/^spotify:(track|album|playlist):([A-Za-z0-9]{22})$/.exec(value);
  if(uri) return uri[1]+"/"+uri[2];
  try {
    const url=new URL(value);
    if(url.origin!=="https://open.spotify.com" || url.username || url.password) return null;
    return /^\/(?:intl-[a-z]{2}\/)?(?:embed\/)?((?:album|track|playlist)\/[a-zA-Z0-9]{22})\/?$/.exec(url.pathname)?.[1] ?? null;
  } catch {return null}
}

export function youtubeLink(value:string) {
  try {
    const url=new URL(value);
    if(url.protocol!=="https:" || url.port || url.username || url.password) return null;
    let id;
    if(url.hostname==="youtu.be") id=url.pathname.slice(1);
    else if(["youtube.com","www.youtube.com","music.youtube.com","m.youtube.com"].includes(url.hostname)){
      id=url.pathname==="/watch"?url.searchParams.get("v"):/^\/(?:shorts|embed)\/([\w-]+)$/.exec(url.pathname)?.[1];
    }
    return id && /^[\w-]{11}$/.test(id)?"https://www.youtube.com/watch?v="+id:null;
  } catch {return null}
}

export function external(service:Service,q:string){
  return (service==="Spotify"?"https://open.spotify.com/search/":"https://www.youtube.com/results?search_query=")+encodeURIComponent(q);
}
