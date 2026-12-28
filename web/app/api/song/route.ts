// Apple catalog metadata only. Never forward preview URLs or other media fields.
export async function GET(request:Request){
  const id=new URL(request.url).searchParams.get("id");
  if(!id||!/^\d{5,15}$/.test(id))return Response.json({},{status:400});
  try{
    const response=await fetch("https://itunes.apple.com/lookup?country=in&id="+id,{
      signal:AbortSignal.timeout(6000),redirect:"error",next:{revalidate:3600}
    });
    if(!response.ok)throw Error();
    const record=(await response.json()).results.find((r:{trackId:number})=>String(r.trackId)===id);
    if(!record||record.kind!=="song")return Response.json({},{status:404});
    return Response.json({
      album:typeof record.collectionName==="string"?record.collectionName:undefined,
      duration:Number.isFinite(record.trackTimeMillis)?record.trackTimeMillis/1000:undefined,
      genre:typeof record.primaryGenreName==="string"?record.primaryGenreName:undefined,
      number:Number.isInteger(record.trackNumber)?record.trackNumber:undefined
    });
  }catch{return Response.json({},{status:502})}
}
