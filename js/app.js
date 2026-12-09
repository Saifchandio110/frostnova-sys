/* ===== UI ===== */
const $=s=>document.querySelector(s),V=$('#view');let cur=-1,ti=-1,lbi=0,unlocked=false;
const au=new Audio();au.preload='none';
const PH=(t)=>'<p class="ph">PLACEHOLDER: '+t+'</p>';
const ph=i=>{const h=(i*53)%360;return '<svg viewBox="0 0 100 100" role="img" aria-label="Placeholder artwork"><rect width="100" height="100" fill="hsl('+h+',55%,8%)"/>'+[0,1,2,3].map(k=>'<circle cx="50" cy="50" r="'+(10+k*11+i*2)+'" fill="none" stroke="hsl('+(h+k*20)+',80%,60%)" stroke-opacity=".5" stroke-dasharray="'+(2+k*3)+' 4"/>').join('')+'<path d="M0 '+(30+i*8)+'L100 '+(80-i*6)+'" stroke="#ff8a3d" stroke-opacity=".6"/></svg>'};
const ext=(l,t,c='b')=>'<a class="'+c+'" href="'+l+'" target="_blank" rel="noopener">'+t+'</a>';
const S=[
{k:'COMMAND DECK',p:'HOME',m:'Core engaged. Welcome, visitor.',cam:[0,1.2,8.2],look:[0,1,0],r:()=>'<div class="hero"><div><div class="wm mono">NEW: PHOTONIC CASCADE, OUT NOW</div><h1><svg class="lg" viewBox="0 0 1376 262" role="img" aria-label="FROSTNOVA.SYS"><use href="#fnlogo"/></svg></h1><p id="tl">'+C.lines[0]+'</p></div><div class="xm"><button class="xmb" data-xmit>▶ PLAY TRANSMISSION</button><small class="mono">PHOTONIC CASCADE // AUDIO SIGNAL</small></div><div class="btns"><button class="b" data-go="1">▶ EXPLORE MUSIC</button><button class="b a" data-go="3">◈ VISUAL ARCHIVE</button></div></div>'},
{k:'AUDIO ARCHIVE',p:'AUDIO',m:'Audio archive mounted.',cam:[-2.4,1.5,5.6],look:[-.6,1,0],r:()=>{const A=C.album,has=A.tracks.some(t=>t.src);return '<div class="sec"><h2>AUDIO ARCHIVE</h2><div class="sub mono">'+A.title.toUpperCase()+'</div>'+(has?'<div id="np" class="mono" style="color:var(--cy)">NO TRACK LOADED</div><div class="ctl"><button data-a="prev" aria-label="Previous">⏮</button><button data-a="play" id="pp" aria-label="Play or pause">▶</button><button data-a="next" aria-label="Next">⏭</button><div id="pr" data-a="seek"><i></i></div></div><p class="note" id="as">Select a track.</p>':(A.embed?'<iframe class="bc" loading="lazy" title="'+A.title+' on Bandcamp" src="'+A.embed+'"></iframe><p class="note">Official Bandcamp player. Tap a track below to open it on Bandcamp.</p>':'<p class="note">Tap a track below to listen.</p>'))+A.tracks.map(t=>(t.src?'<button class="trk mono" data-t="'+(t.n-1)+'">':'<a class="trk mono" href="'+t.url+'" target="_blank" rel="noopener">')+'<span>'+String(t.n).padStart(2,'0')+'</span><span style="flex:1">'+t.title+'</span><span class="note">'+t.len+'</span>'+(t.src?'</button>':'</a>')).join('')+'<div class="btns" style="justify-content:flex-start;margin-top:10px">'+ext(A.url,'FULL ALBUM ON BANDCAMP ↗')+'</div></div>'}},
{k:'RELEASE BAY',p:'RELEASES',m:'Release bay open.',cam:[2.4,1,5.6],look:[.6,1,0],r:()=>{const L=C.albums||[C.album];return '<div class="sec"><h2>RELEASE BAY</h2><div class="sub mono">'+L.length+' RELEASE'+(L.length===1?'':'S')+' ON RECORD</div>'+L.map((A,k)=>'<div class="grid" style="grid-template-columns:150px 1fr'+(k?';margin-top:14px':'')+'"><div class="tile" style="cursor:default">'+ph(2+k)+(A.art?'<img src="'+A.art+'" alt="'+A.title+' cover art" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">':'')+'</div><div><h3>'+A.title+'</h3><p class="note">'+(A.desc?A.desc+' · ':'')+'Frostnova.sys'+(A.released?'<br>Released '+A.released:'')+'<br>'+A.tracks.length+' tracks listed'+(A.tags.length?'<br>'+A.tags.join(' · '):'')+'</p>'+ext(A.url,'LISTEN ↗')+'</div></div>').join('')+(C.fromCms?'':'<p class="note" style="margin-top:12px">Cover loaded from the official Bandcamp release page.</p>'+PH('Bandcamp also calls this a 7 track album but lists 5 tracks. Confirm the final track list.'))+'</div>'}},
{k:'VISUAL ARCHIVE',p:'VISUAL',m:'Visual archive decrypted.',cam:[0,3.2,5],look:[0,1,0],r:()=>'<div class="sec"><h2>VISUAL ARCHIVE</h2><div class="sub mono">TAP TO ENLARGE</div>'+(C.gallery.some(g=>g.src)?'':PH('No client artwork supplied yet.'))+'<div class="grid">'+gal().map((g,i)=>'<button class="tile" data-lb="'+i+'" aria-label="'+g.t+'">'+(g.src?'<img src="'+g.src+'" alt="'+g.t+'" loading="lazy" style="width:100%;height:100%;object-fit:cover">':ph(i))+'<em>'+g.t+'</em></button>').join('')+'</div></div>'},
{k:'VIDEO FEED',p:'VIDEO',m:'Video feed standing by.',cam:[-1.6,.5,5.8],look:[0,1,0],r:()=>{const live=C.videos.some(v=>v.embed||v.link);return '<div class="sec"><h2>VIDEO FEED</h2><div class="sub mono">'+(live?'TRANSMISSIONS':'NO FEEDS LINKED')+'</div>'+C.videos.map(v=>'<div class="vid mono">'+(v.embed?'<iframe loading="lazy" src="'+v.embed+'" title="'+v.t+'" allowfullscreen></iframe>':v.link?'<a href="'+v.link+'" target="_blank" rel="noopener">▶ '+v.t+' ↗</a>':v.t+': link pending')+'</div>'+(v.embed?'<p class="note" style="margin:-4px 0 12px">'+v.t+'</p>':'')).join('')+(live?'':PH('Videos will appear here once they are added in the admin panel.'))+'</div>'}},
{k:'SYSTEM PROFILE',p:'PROFILE',m:'Profile file opened.',cam:[1.6,1.8,4.6],look:[0,1.4,0],r:()=>'<div class="sec"><h2>SYSTEM PROFILE</h2><div class="sub mono">UNIT: FROSTNOVA.SYS // ARIZONA</div><p style="font-size:16px;line-height:1.8">'+C.lines.join('<br>')+'</p><p class="note">Words from the official frostnova.tech entrance page.</p><p>Tagged chiptune, electronic and synthwave on Bandcamp. First release: Photonic Cascade, December 2025.</p>'+(C.bio||C.philosophy?bioHTML():PH('Full biography, creative philosophy and credits awaiting client copy.'))+crew()+'</div>'},
{k:'NETWORK NODES',p:'NODES',m:'Network nodes scanned.',cam:[0,1.2,8.6],look:[0,1,0],r:()=>'<div class="sec"><h2>NETWORK NODES</h2><div class="sub mono">EXTERNAL LINKS</div>'+C.nodes.map(n=>n.u?'<a class="lnk" href="'+n.u+'" target="_blank" rel="noopener"><span>'+n.l+'</span><span class="note">'+n.d+' ↗</span></a>':'<a class="lnk" aria-disabled="true" role="link"><span>'+n.l+'</span><span class="note">'+n.d+'</span></a>').join('')+'</div>'}
];
const gal=()=>unlocked?C.gallery.concat([C.secretArt]):C.gallery;
$('#nb').innerHTML=S.map((s,i)=>'<button data-go="'+i+'"><i>'+String(i).padStart(2,'0')+'</i>'+s.k+'</button>').join('');
$('#rb').href=C.album.url;$('#eq').innerHTML=Array.from({length:28},()=>'<i style="animation-delay:-'+(Math.random()*2).toFixed(2)+'s"></i>').join('');
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function go(i){if(i===cur)return;if(cur>=0){au.pause()}cur=i;const s=S[i];V.innerHTML=s.r();V.scrollTop=0;
 document.querySelectorAll('#nb button').forEach((b,j)=>j==i?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('#path').textContent='SYS/DECK/'+s.p;$('#fs').textContent=s.k;$('#fm').textContent='TRANSMISSION: '+s.m.toUpperCase();const lg=$('#lg');lg.insertAdjacentHTML('afterbegin','<li>'+new Date().toLocaleTimeString([],{hour12:false})+' '+s.m+'</li>');while(lg.children.length>6)lg.lastChild.remove();
 const f=$('#fl');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');if(window.setPose)setPose(s);if(i)V.focus({preventScroll:true});ti=-1}
document.addEventListener('click',e=>{const t=e.target.closest('[data-go],[data-t],[data-a],[data-lb]');if(!t)return;const d=t.dataset;
 if(d.go!==undefined)go(+d.go);else if(d.t!==undefined)load(+d.t,true);else if(d.lb!==undefined)lb(+d.lb);
 else if(d.a==='play')tog();else if(d.a==='next')load(nxt(1),true);else if(d.a==='prev')load(nxt(-1),true);
 else if(d.a==='seek'&&au.duration){au.currentTime=au.duration*(e.offsetX/t.clientWidth)}});
function load(i,p){ti=i;const t=C.album.tracks[i];document.querySelectorAll('.trk').forEach((b,j)=>b.classList.toggle('on',j==i));
 $('#np').textContent='TRACK '+String(t.n).padStart(2,'0')+' // '+(t.title||'TITLE PENDING');
 if(t.src){au.src=t.src;$('#as').textContent='Loading…';if(p)au.play().catch(()=>$('#as').textContent='Playback blocked or file missing. Use Bandcamp.')}
 else{au.pause();au.removeAttribute('src');au.load();$('#as').textContent='No audio file linked for this slot. Listen on Bandcamp below.';$('#pp').textContent='▶'}}
function tog(){if(ti<0)return load(Math.max(0,C.album.tracks.findIndex(t=>t.src)),true);if(!au.src)return;if(au.paused)au.play().catch(()=>{const a=$('#as');if(a)a.textContent='Playback blocked or file missing. Use Bandcamp.'});else au.pause()}
function nxt(d){const n=C.album.tracks.length;let j=ti;for(let k=0;k<n;k++){j=(j+d+n)%n;if(C.album.tracks[j].src)return j}return (ti+d+n)%n}
au.onplay=()=>{const b=$('#pp');if(b)b.textContent='⏸'};au.onpause=()=>{const b=$('#pp');if(b)b.textContent='▶'};
au.ontimeupdate=()=>{const b=$('#pr i');if(b&&au.duration)b.style.width=au.currentTime/au.duration*100+'%'};
au.onerror=()=>{const a=$('#as');if(a)a.textContent='Audio failed to load. Use Bandcamp.'};
function lb(i){const g=gal()[i];if(!g)return;lbi=i;$('#lbc').innerHTML='<div class="tile" style="aspect-ratio:1;max-height:70vh;margin:auto;cursor:default">'+(g.src?'<img src="'+g.src+'" alt="'+g.t+'" style="width:100%;height:100%;object-fit:contain">':ph(i))+'</div><p class="mono" style="margin-top:8px">'+g.t+' // CREDIT: '+(g.credit||'pending')+(g.desc?'<br><span class="note">'+g.desc+'</span>':'')+'</p><button data-l="-1">◀</button><button data-l="0">CLOSE</button><button data-l="1">▶</button>';$('#lb').classList.add('on');$('#lbc button:nth-of-type(2)').focus()}
$('#lb').addEventListener('click',e=>{const l=e.target.dataset.l;if(l===undefined&&e.target.id!=='lb')return;const n=gal().length;if(l==='1')lb((lbi+1)%n);else if(l==='-1')lb((lbi+n-1)%n);else $('#lb').classList.remove('on')});
/* clock, session, telemetry */
/* NIXIE CLOCK: 6 glass tubes (HH:MM:SS), orange wire digits, dim ghost digits behind, like the client's reference video */
(function(){const c=$('#clk');if(!c)return;
const P=['M18 4C6 4 5 16 5 30C5 44 6 56 18 56C30 56 31 44 31 30C31 16 30 4 18 4Z','M9 15L20 4L20 56','M6 14C6 6 13 4 18 4C27 4 31 11 29 19C27 28 7 44 5 56L32 56','M6 9C12 3 27 2 30 13C31 22 23 28 15 28C26 28 33 35 31 46C29 58 12 60 5 50','M27 56L27 4L4 40L34 40','M30 4L9 4L7 28C14 24 26 24 30 34C34 46 28 58 17 58C11 58 7 55 5 50','M29 9C24 3 12 3 8 14C4 26 5 44 8 50C12 59 28 58 31 44C33 32 22 25 11 31','M5 4L32 4L14 56','M18 4C8 4 8 26 18 28C28 26 28 4 18 4ZM18 28C5 30 5 57 18 57C31 57 31 30 18 28Z','M7 52C12 58 28 58 30 46C32 34 31 14 28 10C24 3 12 3 6 14C3 26 14 33 25 29'];
const defs='<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'+P.map((d,i)=>'<path id="nx'+i+'" d="'+d+'"/>').join('')+'</defs></svg>';
const ghosts=P.map((d,i)=>'<use href="#nx'+i+'"/>').join('');
const tube=()=>'<i class="nt"><svg viewBox="0 0 36 60" aria-hidden="true"><g class="gh">'+ghosts+'</g><use class="g2" href="#nx0"/><use class="on" href="#nx0"/></svg></i>';
const sep='<i class="nd"><u></u><u></u></i>';
c.innerHTML=defs+tube()+tube()+sep+tube()+tube()+sep+tube()+tube();
c.setAttribute('role','timer');
const T=[...c.querySelectorAll('.nt')];let last='';
function upd(){const d=new Date(),s=[d.getHours(),d.getMinutes(),d.getSeconds()].map(n=>String(n).padStart(2,'0')).join('');
 if(s===last)return;
 T.forEach((t,i)=>{if(last[i]===s[i])return;
  t.querySelectorAll('.on,.g2').forEach(u=>u.setAttribute('href','#nx'+s[i]));
  t.classList.remove('fl');void t.offsetWidth;if(last)t.classList.add('fl')});
 last=s;c.setAttribute('aria-label','Time '+s.slice(0,2)+':'+s.slice(2,4)+':'+s.slice(4))}
upd();setInterval(upd,250)})();
$('#gst').textContent='GUEST // '+String(100+Math.floor(Math.random()*900));
setInterval(()=>document.querySelectorAll('.bar i').forEach(i=>i.style.width=(55+Math.random()*40)+'%'),2800);
/* easter eggs */
function egg(c){if(c==='ov'){setTheme('amber');toast('OVERRIDE ACCEPTED // AMBER PROTOCOL')}
 else if(c==='ice'){setTheme('ice');toast('FROST PROTOCOL // CORE TEMP NOMINAL')}else if(c==='hz'){toast(C.lines[3].toUpperCase());document.body.classList.add('glitch');setTimeout(()=>document.body.classList.remove('glitch'),900)}else if(c==='art'||c==='konami'){unlocked=true;document.body.classList.add('glitch');setTimeout(()=>document.body.classList.remove('glitch'),900);toast('UNIT 07 UNLOCKED // HIDDEN ARCHIVE SLOT ADDED');if(cur===3){cur=-1;go(3)}}}
$('#ovr').onsubmit=e=>{e.preventDefault();const v=$('#ok').value.trim().toUpperCase();$('#ok').value='';C.codes[v]?egg(C.codes[v]):toast('ACCESS DENIED // UNKNOWN KEY')};
const K='ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a'.split(',');let kp=0;
addEventListener('keydown',e=>{if(!e.key)return;if(e.key==='Escape'){$('#lb').classList.remove('on');return}
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 if($('#lb').classList.contains('on')){if(e.key==='ArrowRight')$('#lb [data-l="1"]').click();if(e.key==='ArrowLeft')$('#lb [data-l="-1"]').click();return}
 kp=(e.key===K[kp]||e.key.toLowerCase()===K[kp])?kp+1:0;if(kp===K.length){kp=0;egg('konami')}
 if(/^[0-6]$/.test(e.key))go(+e.key);if(e.key==='t'||e.key==='T')nextTheme()});

let tx=0;$('#lb').addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});$('#lb').addEventListener('touchend',e=>{if(!$('#lb').classList.contains('on'))return;const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)$('#lb [data-l="'+(d<0?1:-1)+'"]').click()},{passive:true});

function crew(){const n=C.members.length;return '<div class="sub mono" style="margin-top:16px">'+(n===7?'THE SEVEN':'THE CREW')+'</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">'+C.members.map((m,i)=>'<div class="tile" style="aspect-ratio:3/4;cursor:default">'+ph(i+3)+(m.img?'<img src="'+m.img+'" alt="'+(m.name||'')+'" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':'')+'<em>'+(m.name||'UNIT '+String(m.n).padStart(2,'0'))+(m.role?' · '+m.role:'')+'</em></div>').join('')+'</div>'+(C.members.some(m=>m.name)?'':PH('Member names, roles and character art pending from the client.'))}

let ci=0;function coreSay(){const k=ci++%C.lines.length,t=C.lines[k],e=$('#tl');if(e){e.textContent=t;e.style.opacity=1;li=k}else{const lg=$('#lg');if(lg){lg.insertAdjacentHTML('afterbegin','<li>'+new Date().toLocaleTimeString([],{hour12:false})+' '+t+'</li>');while(lg.children.length>6)lg.lastChild.remove()}}}
