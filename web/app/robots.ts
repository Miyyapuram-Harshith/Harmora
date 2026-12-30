import {origin} from "./seo";
export default function robots(){
  return {rules:{userAgent:"*",allow:"/",disallow:"/api/"},sitemap:origin?origin+"/sitemap.xml":undefined};
}
