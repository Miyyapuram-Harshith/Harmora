import test from 'node:test';
import assert from 'node:assert/strict';
import {spotifyPath,youtubeLink,external} from './app/links.ts';
import {POST} from './app/api/catalog/route.ts';
const id="A".repeat(22);
test('canonical Spotify paths strip share identifiers',()=>{
  for(const kind of ['track','album','playlist']){
    assert.equal(spotifyPath('https://open.spotify.com/intl-en/'+kind+'/'+id+'?si=private'),kind+'/'+id);
    assert.equal(spotifyPath('spotify:'+kind+':'+id),kind+'/'+id);
  }
  for(const value of ['https://open.spotify.com.invalid/track/'+id,'javascript:alert(1)','https://open.spotify.com/track/abc'])
    assert.equal(spotifyPath(value),null);
});
test('YouTube links and multilingual search',()=>{
  const url='https://www.youtube.com/watch?v=abcdefghijk';
  assert.equal(youtubeLink('https://youtu.be/abcdefghijk?si=test'),url);
  assert.equal(youtubeLink(url),url);
  assert.equal(youtubeLink('https://youtu.be.invalid/abcdefghijk'),null);
  assert.equal(new URL(external('YouTube','తెలుగు & தமிழ்')).searchParams.get('search_query'),'తెలుగు & தமிழ்');
});
function post(body,origin='http://127.0.0.1:3000'){
  return POST(new Request('http://127.0.0.1:3000/api/catalog',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}));
}
test('reject external origins and invalid pagination',async()=>{
  assert.equal((await post({},'https://example.com')).status,403);
  assert.equal((await post({service:'Spotify',q:'abc',cursor:'1000'})).status,400);
});
test('provider metadata and pagination with mocked transport',async t=>{
  process.env.SPOTIFY_CLIENT_ID='test'; process.env.SPOTIFY_CLIENT_SECRET='test';
  process.env.SPOTIFY_MARKET='IN'; process.env.YOUTUBE_API_KEY='test';
  t.mock.method(globalThis,'fetch',async url=>{
    const u=new URL(url);
    if(u.hostname==='accounts.spotify.com')return Response.json({access_token:'test',expires_in:3600});
    assert.equal(u.searchParams.get('q'),'தமிழ்');
    if(u.hostname==='api.spotify.com')return Response.json({tracks:{items:[{id,name:'test',artists:[{name:'artist'}]}],next:'more'}});
    return Response.json({items:[{id:{videoId:'abcdefghijk'},snippet:{title:'test',channelTitle:'artist'}}],nextPageToken:'abc'});
  });
  for(const service of ['Spotify','YouTube']){
    const data=await (await post({service,q:'தமிழ்'})).json();
    assert.equal(data.items[0].artist,'artist');
    assert.equal(data.next,service==='Spotify'?'10':'abc');
  }
});
