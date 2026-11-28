/* ===== THEMES: click the chin plate on the mech (or press T) to cycle ===== */
const THEMES=[
 {id:'cryo',name:'CRYO',cy:'#6ff5e0',mn:'#3fd9a8',am:'#ff8a3d',cyr:'111,245,224',lnA:.28,main:0x6ff5e0,vis:0x7a55ff,warm:0xff8a3d},
 {id:'amber',name:'AMBER',cy:'#ffc27a',mn:'#ff9a4d',am:'#7ad7ff',cyr:'255,194,122',lnA:.34,main:0xffb35c,vis:0xff8a3d,warm:0x7ad7ff},
 {id:'ice',name:'ICE',cy:'#b8d8ff',mn:'#8fb4ff',am:'#ff8a3d',cyr:'184,216,255',lnA:.3,main:0xb8d8ff,vis:0x5a7bff,warm:0xff8a3d},
 {id:'violet',name:'VIOLET',cy:'#c9a8ff',mn:'#9b7bff',am:'#ffb86b',cyr:'201,168,255',lnA:.32,main:0xb18cff,vis:0xff5ec8,warm:0xffb86b},
 {id:'crimson',name:'CRIMSON',cy:'#ff8a9a',mn:'#ff5c78',am:'#ffd27a',cyr:'255,138,154',lnA:.32,main:0xff6a85,vis:0xff3355,warm:0xffd27a}
];
let themeI=0;
try{const i=THEMES.findIndex(t=>t.id===localStorage.getItem('fn-theme'));if(i>=0)themeI=i}catch(e){}
function setTheme(k){const i=typeof k==='number'?k:THEMES.findIndex(t=>t.id===k);if(i<0)return;themeI=i;
 const T=THEMES[i],s=document.documentElement.style;
 s.setProperty('--cy',T.cy);s.setProperty('--mn',T.mn);s.setProperty('--am',T.am);s.setProperty('--cyr',T.cyr);s.setProperty('--amr',[T.warm>>16&255,T.warm>>8&255,T.warm&255].join(','));s.setProperty('--ln','rgba('+T.cyr+','+T.lnA+')');
 try{localStorage.setItem('fn-theme',T.id)}catch(e){}
 if(window.recolor)recolor()}
function nextTheme(){setTheme((themeI+1)%THEMES.length);toast('THEME: '+THEMES[themeI].name);if(typeof SND!=='undefined')SND.beep(420+themeI*110,.12,'triangle',.07)}
setTheme(themeI);
