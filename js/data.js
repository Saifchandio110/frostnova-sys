/* ===== LIVE CONTENT FROM SUPABASE (optional) =====
   Artworks, videos, links, members, profile text and the featured track are managed by Sara in /admin/.
   If CFG is empty or the request fails, the built-in content in content.js is used. */
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rawUrl=u=>/^https?:\/\//i.test(u||'')?u:null;
const okUrl=u=>rawUrl(u)?escH(u):null;
function ytEmbed(u){const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);return m?'https://www.youtube.com/embed/'+m[1]:null}
/* ?preview=1 : an admin who is signed in at /admin/ in this same browser also sees drafts (hidden items). Visitors never do. */
const PREVIEW=/[?&]preview=1/.test(location.search);
function previewToken(){if(!PREVIEW)return null;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.+-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k)),t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token));if(t)return t}}}catch(e){}return null}
async function rest(t,q){const h={apikey:CFG.key};if(!/^sb_/.test(CFG.key))h.Authorization='Bearer '+CFG.key;const pt=previewToken();if(pt)h.Authorization='Bearer '+pt;const r=await fetch(CFG.url+'/rest/v1/'+t+'?select=*'+q,{headers:h});if(!r.ok)throw new Error(t+' '+r.status);return r.json()}
async function loadRemote(){
 if(!CFG.url||!CFG.key)return;
 /* Each table is handled on its own: a failed request keeps that part's current content,
    a successful request with zero rows means the CMS is really empty and is shown as empty. */
 const pv=!!previewToken(),o='&order=sort.asc,created_at.asc',p=pv?'':'&published=eq.true',names=['artworks','videos','links','members','site_settings','albums','tracks'];
 if(PREVIEW)toast(pv?'PREVIEW MODE: DRAFTS ARE VISIBLE':'PREVIEW: SIGN IN AT /ADMIN/ FIRST');
 let res;
 try{res=await Promise.allSettled([rest('artworks',p+o),rest('videos',p+o),rest('links',p+o),rest('members',p+o),rest('site_settings',''),rest('albums',p+o),rest('tracks',p+o)])}
 catch(e){console.warn('Remote content unavailable, using built-in content.',e);return}
 const ok=res.map((r,i)=>{if(r.status==='fulfilled'&&Array.isArray(r.value))return r.value;console.warn('Remote '+names[i]+' unavailable, keeping the current content.',r.reason);return null});
 const [a,v,l,mm,s,al,tr]=ok;let albumsChanged=false;
 try{
  if(a)C.gallery=a.map(x=>({t:escH(x.title),credit:x.credit?escH(x.credit):null,desc:x.description?escH(x.description):null,src:okUrl(x.image_url)}));
  if(v)C.videos=v.map(x=>({t:escH(x.title),embed:ytEmbed(x.link_url),link:okUrl(x.link_url)}));
  if(l)C.nodes=C.nodes.filter(n=>n.u).concat(l.map(x=>({l:escH(x.label),d:escH(x.description||''),u:okUrl(x.url)})));
  if(mm)C.members=mm.map((x,i)=>({n:i+1,name:x.name?escH(x.name):null,role:x.role?escH(x.role):null,img:okUrl(x.image_url)}));
  if(s){const st={};s.forEach(x=>st[x.key]=x.value);
   C.bio=st.bio||null;C.philosophy=st.philosophy||null;
   if(rawUrl(st.featured_src))C.featured={title:escH(st.featured_title||'Photonic Cascade'),src:rawUrl(st.featured_src)}}
  /* Albums: a real (non-empty) list from the CMS replaces the built-in album. Zero albums keeps the built-in Photonic Cascade, which is real content. */
  if(al&&tr&&al.length){const by={};tr.forEach(x=>(by[x.album_id]=by[x.album_id]||[]).push(x));const home='https://frostnovasys.bandcamp.com';
   C.albums=al.map(x=>{const url=okUrl(x.bandcamp_url)||home;return{title:escH(x.title),url:url,embed:okUrl(x.embed_url),art:okUrl(x.cover_url),released:x.release_date?escH(x.release_date):'',desc:x.description?escH(x.description):'',tags:String(x.tags||'').split(',').map(z=>escH(z.trim())).filter(Boolean),featured:!!x.featured,
    tracks:(by[x.id]||[]).map((q,i)=>({n:i+1,title:escH(q.title),len:escH(q.duration||''),url:okUrl(q.external_url)||url,src:rawUrl(q.audio_url)}))}});
   C.album=C.albums.find(x=>x.featured)||C.albums[0];C.fromCms=true;albumsChanged=true;if(ti>=0)ti=-1}
  if(typeof XM!=='undefined')XM.sync();
  if((cur>=3&&cur<=6)||((cur===1||cur===2)&&albumsChanged)){const c=cur;cur=-1;go(c)}
 }catch(e){console.warn('Remote content could not be applied.',e)}
}
function bioHTML(){const f=t=>String(t).split(/\n+/).map(x=>'<p>'+escH(x)+'</p>').join('');return (C.bio?f(C.bio):'')+(C.philosophy?'<div class="sub mono" style="margin-top:14px">PHILOSOPHY</div>'+f(C.philosophy):'')}
