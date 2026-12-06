/* ===== LIVE CONTENT FROM SUPABASE (optional) =====
   Artworks, videos, links, members, profile text and the featured track are managed by Sara in /admin/.
   If CFG is empty or the request fails, the built-in content in content.js is used. */
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rawUrl=u=>/^https?:\/\//i.test(u||'')?u:null;
const okUrl=u=>rawUrl(u)?escH(u):null;
function ytEmbed(u){const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);return m?'https://www.youtube.com/embed/'+m[1]:null}
async function rest(t,q){const h={apikey:CFG.key};if(!/^sb_/.test(CFG.key))h.Authorization='Bearer '+CFG.key;const r=await fetch(CFG.url+'/rest/v1/'+t+'?select=*'+q,{headers:h});if(!r.ok)throw new Error(t+' '+r.status);return r.json()}
async function loadRemote(){
 if(!CFG.url||!CFG.key)return;
 /* Each table is handled on its own: a failed request keeps that part's current content,
    a successful request with zero rows means the CMS is really empty and is shown as empty. */
 const o='&order=sort.asc,created_at.asc',p='&published=eq.true',names=['artworks','videos','links','members','site_settings'];
 let res;
 try{res=await Promise.allSettled([rest('artworks',p+o),rest('videos',p+o),rest('links',p+o),rest('members',p+o),rest('site_settings','')])}
 catch(e){console.warn('Remote content unavailable, using built-in content.',e);return}
 const ok=res.map((r,i)=>{if(r.status==='fulfilled'&&Array.isArray(r.value))return r.value;console.warn('Remote '+names[i]+' unavailable, keeping the current content.',r.reason);return null});
 const [a,v,l,mm,s]=ok;
 try{
  if(a)C.gallery=a.map(x=>({t:escH(x.title),credit:x.credit?escH(x.credit):null,desc:x.description?escH(x.description):null,src:okUrl(x.image_url)}));
  if(v)C.videos=v.map(x=>({t:escH(x.title),embed:ytEmbed(x.link_url),link:okUrl(x.link_url)}));
  if(l)C.nodes=C.nodes.filter(n=>n.u).concat(l.map(x=>({l:escH(x.label),d:escH(x.description||''),u:okUrl(x.url)})));
  if(mm)C.members=mm.map((x,i)=>({n:i+1,name:x.name?escH(x.name):null,role:x.role?escH(x.role):null,img:okUrl(x.image_url)}));
  if(s){const st={};s.forEach(x=>st[x.key]=x.value);
   C.bio=st.bio||null;C.philosophy=st.philosophy||null;
   if(rawUrl(st.featured_src))C.featured={title:escH(st.featured_title||'Photonic Cascade'),src:rawUrl(st.featured_src)}}
  if(typeof XM!=='undefined')XM.sync();
  if(cur>=3&&cur<=6){const c=cur;cur=-1;go(c)}
 }catch(e){console.warn('Remote content could not be applied.',e)}
}
function bioHTML(){const f=t=>String(t).split(/\n+/).map(x=>'<p>'+escH(x)+'</p>').join('');return (C.bio?f(C.bio):'')+(C.philosophy?'<div class="sub mono" style="margin-top:14px">PHILOSOPHY</div>'+f(C.philosophy):'')}
