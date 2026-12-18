// Scenody 최종 발표 덱(cg_final)의 화면 엔진을 가져와 이 덱에 쓰지 않는 기능을 뺀 것
{
const stage=document.getElementById('stage');
const slides=[...document.querySelectorAll('.slide')];
const N=slides.length;
let cur=-1, timers=[], raf=0;
/* 내용은 1920x1080 비율을 지키고, 배경과 효과는 창 전체를 채운다.
   V = 창 전체를 장표 좌표로 나타낸 값. x,y는 장표 바깥으로 남는 폭과 높이(한쪽) */
let V={x:0,y:0,w:1920,h:1080};
// ?lite: 대본 페이지의 미리보기용. 전환, 입자, 등장 효과 없이 바로 보여 준다
const LITE=/[?&]lite\b/.test(location.search);if(LITE)document.documentElement.classList.add('lite');
const PAD=90; // 물결이 가장자리를 끌어당겨도 빈 곳이 보이지 않게 두는 여유
function fitCanvas(c,g){const k=Math.min(1,2880/Math.max(V.w,V.h));c.width=Math.ceil(V.w*k);c.height=Math.ceil(V.h*k);Object.assign(c.style,{left:-V.x+'px',top:-V.y+'px',width:V.w+'px',height:V.h+'px'});g.setTransform(k,0,0,k,V.x*k,V.y*k)}
const wipeAll=g=>g.clearRect(-V.x,-V.y,V.w,V.h);

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function later(fn,ms){const t=setTimeout(fn,ms);timers.push(t);return t}
function every(fn,ms){const t=setInterval(fn,ms);timers.push(t);return t}
function clearAll(){timers.forEach(t=>{clearTimeout(t);clearInterval(t)});timers=[];cancelAnimationFrame(raf)}

/* split headlines into masked lines */
$$('[data-split]').forEach(el=>{
  const lines=el.innerHTML.split(/<br\s*\/?>/i);
  el.innerHTML=lines.map((l,i)=>`<span class="ln"><span style="--i:${i}">${l}</span></span>`).join('');
});

/* ---------- wipe ---------- */
/* The divider sweeps between before and after on its own; dragging pauses it for a few seconds. */
$$('.wipe').forEach(w=>{let on=false;w._hold=0;const set=e=>{const r=w.getBoundingClientRect();w.style.setProperty('--x',Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100))+'%')};
  w.addEventListener('pointerdown',e=>{on=true;w.setPointerCapture(e.pointerId);w._hold=Infinity;set(e);e.stopPropagation()});
  w.addEventListener('pointermove',e=>{if(on)set(e)});
  const rel=()=>{if(on){on=false;w._hold=performance.now()+4000}};w.addEventListener('pointerup',rel);w.addEventListener('pointercancel',rel)});
let wipeRun=0;
function wipeIntro(){
  const id=++wipeRun, HI=94, LO=6, DUR=2800, HOLD=1600;
  $$('.wipe').forEach((w,i)=>{
    let a=HI,b=LO,cx=HI,t0=performance.now()+900+i*450;w._hold=0;w.style.setProperty('--x',HI+'%');
    const f=now=>{
      if(id!==wipeRun||!w.closest('.slide.cur'))return;
      if(now<w._hold){cx=parseFloat(w.style.getPropertyValue('--x'))||cx;a=cx;b=cx>50?LO:HI;t0=(isFinite(w._hold)?w._hold:now)+400}
      else if(now>=t0){
        const q=Math.min(1,(now-t0)/DUR),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2;
        cx=a+(b-a)*e;w.style.setProperty('--x',cx+'%');
        if(now-t0>=DUR+HOLD){const n=b;b=a;a=n;t0=now}
      }
      requestAnimationFrame(f)};
    requestAnimationFrame(f)})}

/* ---------- count-up ---------- */
function counts(s){if(LITE)return;$$('[data-count]',s).forEach(el=>{const to=+el.dataset.count,dec=+(el.dataset.dec||0);const host=el.closest('[data-a]');const delay=(host?parseFloat(getComputedStyle(host).getPropertyValue('--d'))||0:0)*1000+150;el.textContent=(0).toFixed(dec);later(()=>{const t0=performance.now();const f=now=>{const p=Math.min(1,Math.max(0,(now-t0)/1400));const e=1-Math.pow(1-p,4);el.textContent=(to*e).toLocaleString('ko-KR',{minimumFractionDigits:dec,maximumFractionDigits:dec});if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)},delay)})}

/* ---------- particle fields on dark slides ----------
   dunes: a grain landscape (thousands of dots on drifting sine ridges, lit from the left)
   dust:  slow drifting specks. Both are drawn under the slides and only run while a dark slide asks for them. */
const pf=$('#pf'),pc=pf.getContext('2d'),PF={mode:'',raf:0,t0:0,stop:0,pts:[]};
// 발표용이라 PC의 '움직임 줄이기'(윈도우 애니메이션 효과 끔 등) 설정과 상관없이 움직인다
const reduceMotion=false;
function pfSeed(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function pfBuild(mode){
  const r=pfSeed(mode==='dunes'?7:19),n=Math.round(mode==='dunes'?22000*Math.min(2,V.w/1920*Math.sqrt(1+V.y/450)):900*Math.min(3,V.w*V.h/2073600)),p=[];
  for(let i=0;i<n;i++)p.push(mode==='dunes'?{x:(r()*2-1)*1.7,z:Math.pow(r(),.8),ph:r()*6.283,s:.8+r()*.9}:{x:r()*V.w,y:r()*V.h,vx:(r()-.5)*7,vy:-2-r()*7,ph:r()*6.283,s:.6+r()*1.5});
  PF.pts=p;
}
function pfFrame(now){
  const t=(now-PF.t0)/1000;wipeAll(pc);pc.fillStyle=PF.ink;const kx=V.w/1920,ky=1+V.y/450,X0=-V.x,X1=1920+V.x,Y1=1084+V.y;
  if(PF.mode==='dunes'){
    for(const q of PF.pts){
      const A=1.5*q.x+2.2*q.z+t*.25,B=3.1*q.x-1.7*q.z-t*.35+1.3,C=6.2*q.x+3.9*q.z+t*.5;
      const h=.16*Math.sin(A)+.09*Math.sin(B)+.05*Math.sin(C), hx=.24*Math.cos(A)+.28*Math.cos(B)+.31*Math.cos(C);
      const near=1-q.z, sx=960+q.x*(520+520*near)*kx+Math.sin(t*.8+q.ph*9)*1.6;
      const sy=770+Math.pow(near,1.5)*300*ky-h*(150+420*near)+Math.cos(t*.7+q.ph*7)*1.3;
      if(sx<X0-4||sx>X1+4||sy>Y1)continue;
      const rg=Math.sin(2.2*q.x+3*q.z+t*.2), rg2=Math.sin(1.3*q.x-2.6*q.z-t*.16+1), ridge=Math.pow(Math.max(0,1-Math.abs(rg)*2.4),2)+.8*Math.pow(Math.max(0,1-Math.abs(rg2)*2.8),2);
      const shade=Math.min(1,Math.max(0,.34+hx*1.7));
      let a=(.14+.7*shade+1.5*ridge)*(.6+.4*near)*(.72+.28*Math.sin(t*2.2+q.ph*6));
      a*=Math.min(1,(Y1-sy)/90)*Math.min(1,(sx-X0+4)/180)*Math.min(1,(X1+4-sx)/180);
      a*=Math.min(1,Math.max(0,(Math.hypot((sx-1728)/110,(sy-1012)/42)-.75)*2)); // 쪽번호 자리는 비운다
      if(a<.03)continue;
      pc.globalAlpha=a>1?1:a;const s=q.s*(.8+.6*near);pc.fillRect(sx,sy,s,s);
    }
  }else{
    for(const q of PF.pts){
      let x=(q.x+q.vx*t+Math.sin(t*.25+q.ph)*14)%V.w,y=(q.y+q.vy*t)%V.h;if(x<0)x+=V.w;if(y<0)y+=V.h;x-=V.x;y-=V.y;
      pc.globalAlpha=.16+.5*(.5+.5*Math.sin(t*1.3+q.ph*5));pc.fillRect(x,y,q.s,q.s);
    }
  }
  pc.globalAlpha=1;
  if(PF.mode&&!reduceMotion)PF.raf=requestAnimationFrame(pfFrame);else PF.raf=0;
}
function setParticles(s,instant){
  if(LITE)return;
  const mode=s.dataset.pf||'';PF.ink=isDark(s)?'#fff':'#111113';
  clearTimeout(PF.stop);clearTimeout(PF.show);
  if(mode){
    if(mode!==PF.mode){PF.mode=mode;pfBuild(mode)}
    // 유리 전환이 화면을 덮는 동안은 숨겨 두고, 끝난 뒤에 서서히 나타낸다
    pf.style.transition='none';pf.style.opacity=0;
    PF.show=setTimeout(()=>{pf.style.transition='opacity 2.4s ease-in-out';pf.style.opacity=1},instant?300:1320);
    if(!PF.raf){PF.t0=performance.now()-(PF.t0?0:0);PF.raf=requestAnimationFrame(pfFrame)}
  }else{
    pf.style.transition='';pf.style.opacity=0;
    PF.stop=setTimeout(()=>{PF.mode='';cancelAnimationFrame(PF.raf);PF.raf=0;wipeAll(pc)},1400);
  }
}

/* ---------- shared stage: theme + travelling orb ---------- */
const chrome=$('#chrome'), gorb=$('#gorb'), scene=$('#scene'), fxc=$('#fx'), fx=fxc.getContext('2d');
const isDark=s=>s.classList.contains('dark');
const root=document.documentElement;
function stageTheme(s,instant){
  if(instant){gorb.style.transition='none';stage.style.transition='none';root.style.transition='none';document.body.style.transition='none'}
  const bg=getComputedStyle(s).getPropertyValue('--sbg').trim();
  stage.style.backgroundColor=bg;root.style.backgroundColor=bg;document.body.style.backgroundColor=bg;
  let tc=document.querySelector('meta[name=theme-color]');if(!tc){tc=document.createElement('meta');tc.name='theme-color';document.head.appendChild(tc)}tc.content=bg;
  gorb.classList.toggle('dk',isDark(s));
  const [x,y,sz,op]=(s.dataset.orb||'960,540,0,0').split(',').map(Number);
  gorb.style.transform=`translate(${x-500}px,${y-500}px) scale(${sz/1000})`;gorb.style.opacity=isDark(s)?op:0;
  setParticles(s,instant);
  if(instant){void gorb.offsetWidth;gorb.style.transition='';stage.style.transition='';root.style.transition='';document.body.style.transition=''}
}

/* ---------- easing ---------- */
const clamp01=v=>Math.min(1,Math.max(0,v));
const seg=(p,a,b)=>clamp01((p-a)/(b-a));
const eOut=t=>1-Math.pow(1-t,3), eIn=t=>t*t*t, eIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const eBack=t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- liquid glass: refraction maps ---------- */
/* Each map is a displacement image: red = x offset, green = y offset, 128 = none.
   lens: a glass bubble that magnifies its centre and bends hard at the rim (rim at r=.78).
   wave: a travelling water ring whose front sits at r=.8, with trailing ripples behind it. */
const MAPS={};
function glassMap(kind){
  if(MAPS[kind])return MAPS[kind];
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const nx=(x+.5)/S*2-1, ny=(y+.5)/S*2-1, r=Math.hypot(nx,ny)||1e-6, ux=nx/r, uy=ny/r;
    let m=0;
    if(kind==='rings'){m= r<1 ? Math.sin(r*Math.PI*2*4.2)*Math.pow(1-r,.7) : 0}
    else if(kind==='lens'){const R=.78,q=r/R;
      m= q<1 ? -(.22*q+.78*Math.pow(q,4)) : -Math.exp(-Math.pow((r-R)/.045,2));}
    else{const R=.8,u=r-R;
      m= u>0 ? Math.sin(u/.05*Math.PI)*Math.exp(-Math.pow(u/.05,2))
             : Math.sin(u/.12*Math.PI)*Math.exp(-Math.pow(u/.2,2))*.5;}
    const i=(y*S+x)*4;d[i]=128+127*m*ux;d[i+1]=128+127*m*uy;d[i+2]=128;d[i+3]=255;
  }
  g.putImageData(im,0,0);const url=MAPS[kind]=c.toDataURL('image/png');
  const pre=new Image();pre.src=url;pre.decode&&pre.decode().catch(()=>{});(window.__glassPre=window.__glassPre||[]).push(pre);
  return url;
}
function sliceMask(){
  if(MAPS.mask)return MAPS.mask;
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data;
  const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const nx=(x+.5)/S*2-1,ny=(y+.5)/S*2-1,r=Math.hypot(nx,ny);
    const a=ss(.5,.72,r)*(1-ss(.9,1,r))*(1-.6*Math.abs(ny)); const i=(y*S+x)*4;d[i]=d[i+1]=d[i+2]=0;d[i+3]=255*a}
  g.putImageData(im,0,0);const url=MAPS.mask=c.toDataURL('image/png');
  const pre=new Image();pre.src=url;pre.decode&&pre.decode().catch(()=>{});(window.__glassPre=window.__glassPre||[]).push(pre);return url;
}
/* One SVG filter: the map is drawn at (x,y,w,h) over a neutral flood, then the source is displaced three times
   with slightly different strengths per colour channel and recombined, which gives the prism fringe of glass. */
function makeGlass(id,opt={}){
  const defs=$('#glassDefs');
  defs.insertAdjacentHTML('beforeend',`<filter id="${id}" x="-60" y="-60" width="2040" height="1200" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
  <feFlood flood-color="rgb(128,128,128)" result="nt"/>
  ${opt.glitch?'<feTurbulence class="gt" type="fractalNoise" baseFrequency="0.0011 0.05" numOctaves="1" seed="3" result="nz"/><feColorMatrix in="nz" type="matrix" values="1 0 0 0 0  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1" result="nzx"/><feImage class="gk" x="0" y="0" width="10" height="10" preserveAspectRatio="none" result="mk"/><feComposite in="nzx" in2="mk" operator="in" result="nzm"/><feFlood flood-color="rgb(128,128,128)" result="gf"/><feComposite in="nzm" in2="gf" operator="over" result="nzf"/><feDisplacementMap class="gs" in="SourceGraphic" in2="nzf" scale="0" xChannelSelector="R" yChannelSelector="G" result="src"/>':''}
  <feImage class="gm" x="0" y="0" width="10" height="10" preserveAspectRatio="none" result="mi"/>
  <feComposite in="mi" in2="nt" operator="over" result="map"/>
  <feDisplacementMap class="dr" in="${opt.glitch?'src':'SourceGraphic'}" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="d1"/>
  <feDisplacementMap class="dg" in="${opt.glitch?'src':'SourceGraphic'}" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="d2"/>
  <feDisplacementMap class="db" in="${opt.glitch?'src':'SourceGraphic'}" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="d3"/>
  <feColorMatrix in="d1" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="c1"/>
  <feColorMatrix in="d2" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="c2"/>
  <feColorMatrix in="d3" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="c3"/>
  <feComposite in="c1" in2="c2" operator="arithmetic" k2="1" k3="1" result="c12"/>
  <feComposite in="c12" in2="c3" operator="arithmetic" k2="1" k3="1"/></filter>`);
  const f=document.getElementById(id), img=f.querySelector('.gm'), dr=f.querySelector('.dr'), dg=f.querySelector('.dg'), db=f.querySelector('.db');
  const gsEl=f.querySelector('.gs'), nzEl=f.querySelector('.gt'), gkEl=f.querySelector('.gk'); let kind='';
  if(gkEl)gkEl.setAttribute('href',sliceMask());
  return {
    el:f,
    on(el,k){if(k!==kind){kind=k;img.setAttribute('href',glassMap(k))}el.style.backgroundColor=getComputedStyle(stage).backgroundColor;el.style.filter=`url(#${id})`},
    off(el){el.style.filter='';el.style.backgroundColor='';dr.setAttribute('scale',0);dg.setAttribute('scale',0);db.setAttribute('scale',0);if(gsEl)gsEl.setAttribute('scale',0)},
    glitch(gs,seed){if(!gsEl)return;gsEl.setAttribute('scale',gs.toFixed(1));if(seed!=null)nzEl.setAttribute('seed',String(seed))},
    set(cx,cy,w,h,s,sp=.09){if(gkEl){gkEl.setAttribute('x',(cx-w/2).toFixed(1));gkEl.setAttribute('y',(cy-h/2).toFixed(1));gkEl.setAttribute('width',Math.max(1,w).toFixed(1));gkEl.setAttribute('height',Math.max(1,h).toFixed(1))}
      img.setAttribute('x',(cx-w/2).toFixed(1));img.setAttribute('y',(cy-h/2).toFixed(1));img.setAttribute('width',Math.max(1,w).toFixed(1));img.setAttribute('height',Math.max(1,h).toFixed(1));
      dr.setAttribute('scale',(s*(1+sp)).toFixed(1));dg.setAttribute('scale',s.toFixed(1));db.setAttribute('scale',(s*(1-sp)).toFixed(1))}
  };
}
const GL=makeGlass('glassScene'), GLI=makeGlass('glassIntro',{glitch:true});
// build both refraction maps up front so the first transition does not stall
glassMap('lens');glassMap('wave');glassMap('rings');

/* ---------- one animation clock for filters, rims and sound rings ---------- */
let anims=[],fxJobs=[],RIMS=[],ticking=false;
function anim(dur,fn,delay=0){return new Promise(res=>{anims.push({t0:performance.now()+delay,dur,fn,res});kick()})}
function kick(){if(!ticking){ticking=true;requestAnimationFrame(tick)}}
function tick(now){
  RIMS=[];
  anims=anims.filter(a=>{const p=(now-a.t0)/a.dur;if(p<0)return true;const q=Math.min(1,p);try{a.fn(q)}catch(e){console.warn(e)}if(q>=1){a.res();return false}return true});
  wipeAll(fx);
  fxJobs=fxJobs.filter(j=>now<j.t0+j.dur);
  try{for(const r of RIMS)drawRim(r)}catch(e){console.warn(e);fx.restore()}
  if(anims.length||fxJobs.length)requestAnimationFrame(tick);else{ticking=false;wipeAll(fx)}
}
/* glass rim: soft drop shadow, prism edges and a specular highlight on the upper left */
function drawRim(r){
  const a=r.a;if(a<=.01||r.rx<8||r.ry<8)return;
  if(r.ridge){ // thick soft glass ridges (intro): a band in the page background colour, no shadow, no outline
    fx.save();fx.translate(r.x,r.y);
    for(const k of [.30,.54,.78]){const R=r.rx*k,lw=Math.max(14,R*.2);
      fx.filter='blur(2px)';fx.strokeStyle=`rgba(244,244,242,${.8*a})`;fx.lineWidth=lw;fx.beginPath();fx.arc(0,0,R,0,6.2832);fx.stroke();}
    fx.filter='none';fx.restore();return}
  fx.save();fx.translate(r.x,r.y);fx.scale(1,r.ry/r.rx);const R=r.rx;
  const dk=r.dark;
  fx.filter='blur(14px)';fx.lineWidth=Math.min(60,R*.1+12);fx.strokeStyle=dk?`rgba(0,0,0,${.45*a})`:`rgba(40,40,46,${.16*a})`;
  fx.beginPath();fx.arc(0,0,R+8,0,6.2832);fx.stroke();fx.filter='none';
  if(dk){fx.lineWidth=3;
    fx.strokeStyle=`rgba(255,120,70,${.5*a})`;fx.beginPath();fx.arc(0,0,R-3,Math.PI*.15,Math.PI*1.2);fx.stroke();
    fx.strokeStyle=`rgba(60,140,255,${.55*a})`;fx.beginPath();fx.arc(0,0,R+2,Math.PI*1.05,Math.PI*2.1);fx.stroke();
  }else{ // 흰 화면: 같은 주황과 파랑을 번지게, 끝이 끊기지 않게 원을 따라 이어 준다
    const ring=(rr,lw,bl,al,st)=>{const c=fx.createConicGradient(0,0,0);for(const [o,v,k] of st)c.addColorStop(o,`rgba(${v},${(k*al*a).toFixed(3)})`);fx.filter=`blur(${bl}px)`;fx.lineWidth=lw;fx.strokeStyle=c;fx.beginPath();fx.arc(0,0,rr,0,6.2832);fx.stroke()};
    const O='255,110,50',B='40,125,255',P='170,90,235',C='40,200,235';
    const st=[[0,B,.5],[.12,P,.35],[.28,O,.9],[.46,O,.8],[.56,P,.4],[.68,B,.9],[.8,C,.7],[.92,B,.9],[1,B,.5]];
    ring(R-7,16,6,.5,st);ring(R,3,.8,.8,st);fx.filter='none';
  }
  const g=fx.createLinearGradient(-R,-R,R,R);g.addColorStop(0,`rgba(255,255,255,${.95*a})`);g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(.8,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(255,255,255,${.55*a})`);
  fx.lineWidth=2.4;fx.strokeStyle=g;fx.beginPath();fx.arc(0,0,R,0,6.2832);fx.stroke();
  fx.restore();
}

/* ---------- 표지 ---------- 유리 물결이 한 번 지나가며 제목이 나타나고, 이어서 부제와 과목·이름이 올라온다 */
function wordmarkIn(wm,dur=700){
  wm.classList.add('show');
  wm.animate([{opacity:0,filter:'blur(14px)'},{opacity:1,filter:'blur(0px)'}],{duration:dur,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
}
function intro(cover){
  const wm=$('#wm');
  cover.classList.add('pre');cover.classList.remove('on');wm.classList.remove('show');wm.getAnimations().forEach(a=>a.cancel());
  const CX=760,CY=470;gorb.classList.add('hid');
  GLI.on(scene,'rings');GLI.set(CX,CY,1,1,0);GLI.glitch(0);
  later(()=>wordmarkIn(wm,600),350);
  later(()=>{cover.classList.remove('pre');cover.classList.add('on')},950);
  anim(1700,p=>{
    const u=seg(p,.1,.95), e=eOut(seg(u,0,.3))*(1-eIn(seg(u,.3,1))), w=lerp(200,2300,eOut(u));
    GLI.set(CX,CY,w,w,70*e,.17);GLI.glitch(120*e,1+Math.floor(performance.now()/65)%60);
  }).then(()=>{GLI.off(scene);gorb.classList.remove('hid');cover.classList.remove('pre');cover.classList.add('on')});
}

/* ---------- liquid-glass transitions between slides ---------- */
/* ripple: a water ring travels out from an origin; the next slide fills in behind the wave front.
   drop:   a glass droplet lands, shows the next slide magnified inside it, then swells to fill the frame.
   back:   a short droplet from the left edge, used for every backward move. */
function farR(x,y){const a=x+V.x,b=1920+V.x-x,c=y+V.y,d=1080+V.y-y;return Math.hypot(Math.max(a,b),Math.max(c,d))}
function transition(spec,prev,next,dir){
  let [type,o]=(spec||'slide').split('@');if(type==='drop')type='ripple';let [ox,oy]=(o||'960,540').split(',').map(Number);
  const dark=isDark(next)||isDark(prev), max=farR(ox,oy)+80;
  const glass=type!=='slide';
  if(glass){next.classList.add('solid');prev.classList.add('solid');gorb.classList.add('hid')}
  next.style.transformOrigin=prev.style.transformOrigin=`${ox}px ${oy}px`;
  let run;
  if(type==='slide'){
    run=anim(800,p=>{const a=eOut(p),b=eIO(seg(p,0,.8));
      next.style.opacity=clamp01(seg(p,.2,.8)).toFixed(3);next.style.transform=`translateX(${(dir*64*(1-a)).toFixed(1)}px)`;
      prev.style.opacity=(1-clamp01(seg(p,0,.5))).toFixed(3);prev.style.transform=`translateX(${(-dir*36*b).toFixed(1)}px)`});
  }else{
    const D=1300;
    GL.on(scene,'wave');
    // one continuous expansion: it starts moving at once (no slow-in), then settles softly
    run=anim(D,p=>{
      const e=.3*p+.7*(1-Math.pow(1-p,3)), R=lerp(0,max,e);
      const env=Math.pow(Math.sin(Math.PI*Math.min(1,p*1.04)),.8);
      if(p>.88)GL.off(scene);else GL.set(ox,oy,R/.8*2,R/.8*2,105*env*(1-.35*p),dark?.09:.2);
      next.style.clipPath=`circle(${(R*.985).toFixed(1)}px at ${ox}px ${oy}px)`;
      next.style.transform=`scale(${lerp(1.06,1,eOut(p))})`;
      const a=env*.9;
      RIMS.push({x:ox,y:oy,rx:R,ry:R,dark,a:a*.8});
    });
  }
  return run.then(()=>{GL.off(scene);for(const s of [prev,next]){s.style.clipPath='';s.style.transform='';s.style.filter='';s.style.opacity='';s.style.transformOrigin='';s.classList.remove('solid')}gorb.classList.remove('hid')});
}
const ENTER={slide:260,ripple:140,drop:140};

/* ---------- navigation ---------- */
let busy=false;var wLock=0;
function enterFx(s){
  counts(s);
  const k=s.dataset.fx;
  if(k==='wipe')wipeIntro();
}
function go(n,opt={}){
  n=Math.max(0,Math.min(N-1,n));if(n===cur&&!opt.replay)return;if(busy&&!opt.force)return;
  const prev=cur>=0&&n!==cur?slides[cur]:null, next=slides[n], dir=n>cur?1:-1;
  const spec=prev?(dir>0?(prev.dataset.tr||'slide'):'slide'):'none';
  clearAll();$$('video').forEach(v=>v.pause());
  cur=n;next.classList.remove('on','pre');next.classList.add('cur');
  stageTheme(next,!prev);
  chrome.classList.toggle('dk',isDark(next));chrome.classList.toggle('hide',n===0||n===N-2);
  $('#cSec').textContent=next.dataset.sec||'';$('#cNum').textContent=String(n+1).padStart(2,'0')+' / '+String(N).padStart(2,'0');setBar();
  try{history.replaceState(null,'','#'+(n+1))}catch(e){}
  if(LITE){slides.forEach(x=>x.classList.remove('cur','on','leaving','pre'));next.classList.add('cur','on');if(n===0)$('#wm').classList.add('show');return}
  const start=()=>{if(n===0&&opt.intro){intro(next);return}next.classList.add('on');enterFx(next);if(n===0)wordmarkIn($('#wm'),600)};
  if(n===0&&opt.intro)next.classList.add('pre');
  if(prev){busy=true;prev.classList.remove('cur');prev.classList.add('leaving');
    transition(spec,prev,next,dir).then(()=>{prev.classList.remove('leaving','on');if(slides[cur]!==prev)prev.classList.remove('pre');busy=false;wLock=performance.now()+250});
    later(start,ENTER[spec.split('@')[0]]||400)}
  else if(n===0)intro(next);else{requestAnimationFrame(()=>requestAnimationFrame(start));
    // direct load on a later page: touch the glass filter once so the first transition does not stall
    setTimeout(()=>{GL.on(scene,'wave');GL.set(960,540,10,10,0);requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!busy)GL.off(scene)}))},700)}
}
function setBar(){$('#cBar').style.width=(cur+1)/N*V.w+'px'}
function fit(){
  const s=Math.min(innerWidth/1920,innerHeight/1080)||1;
  V={w:innerWidth/s,h:innerHeight/s};V.x=(V.w-1920)/2;V.y=(V.h-1080)/2;
  stage.style.transformOrigin='50% 50%';stage.style.transform=`translate(-50%,-50%) scale(${s})`;
  stage.style.setProperty('--bx',V.x+'px');stage.style.setProperty('--by',V.y+'px');
  fitCanvas(pf,pc);fitCanvas(fxc,fx);
  for(const G of [GL,GLI]){const A={x:-V.x-PAD,y:-V.y-PAD,width:V.w+PAD*2,height:V.h+PAD*2};for(const k in A)G.el.setAttribute(k,A[k].toFixed(0))}
  if(PF.mode){pfBuild(PF.mode);if(!PF.raf)pfFrame(performance.now())}
  if(cur>=0)setBar();
}
addEventListener('resize',fit);fit();
addEventListener('keydown',e=>{
  if(e.target.closest?.('[data-int]') && [' ', 'Enter'].includes(e.key))return;
  if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();go(cur+1)}
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(e.key)){e.preventDefault();go(cur-1)}
  else if(e.key==='Home')go(0);else if(e.key==='End')go(N-1);
  else if(e.key==='r'||e.key==='R'){try{history.replaceState(null,'','#1')}catch(err){}location.reload()}
  else if(e.key==='f'||e.key==='F'){const d=document.documentElement;(document.fullscreenElement?document.exitFullscreen():d.requestFullscreen?.())?.catch?.(()=>{})}
});
let wAcc=0,wT=0;
addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('[data-int]'))return;if(busy||performance.now()<wLock){wLock=Math.max(wLock,performance.now()+250);wAcc=0;return}wAcc+=e.deltaY;clearTimeout(wT);wT=setTimeout(()=>wAcc=0,180);if(Math.abs(wAcc)>70&&!busy){go(cur+(wAcc>0?1:-1));wAcc=0}},{passive:true});
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-int]'))return;go(e.clientX<innerWidth*.25?cur-1:cur+1)});
let tx=0,ty=0;addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
addEventListener('touchend',e=>{if(e.target.closest&&e.target.closest('[data-int]'))return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;const d=Math.abs(dx)>Math.abs(dy)?dx:dy;if(Math.abs(d)>60)go(cur+(d<0?1:-1))});
// 사진을 미리 풀어 두어 전환 중에 멈칫하지 않게 한다
setTimeout(()=>$$('.slide img').forEach(i=>i.decode&&i.decode().catch(()=>{})),1200);
const h0=parseInt(location.hash.slice(1));go(isFinite(h0)?h0-1:0);
addEventListener('hashchange',()=>{const h=parseInt(location.hash.slice(1));if(isFinite(h)&&h-1!==cur)go(h-1,{force:true})});

}
