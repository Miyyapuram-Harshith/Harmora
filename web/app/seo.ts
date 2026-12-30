import type {Metadata} from "next";

const configured=process.env.HARMORA_SITE_URL?.trim();
export const origin=configured?new URL(configured).origin:undefined;
if(configured&&!origin?.startsWith("https://"))throw Error("HARMORA_SITE_URL must use HTTPS");

export function meta(path:string,title:string,description:string):Metadata{
  return {
    title,description,creator:"MultiCodeStudio",
    ...(origin?{alternates:{canonical:origin+path}}:{}),
    openGraph:{title,description,siteName:"Harmora",type:"website",url:origin?origin+path:undefined},
    twitter:{card:"summary",title,description}
  };
}
