import {origin} from "./seo";
import {scores,slug} from "./scores";

export default function sitemap(){
  return origin?["/","/telugu",...scores.map(s=>"/songs/"+slug(s))].map(path=>({url:origin+path})):[];
}
