// 도표 모션 준비, 장표에 들어올 때 돌리는 동작, 11장 앱 화면 세 개.
// 지도는 부산교통공사 역 좌표(motion-data.js)를 OpenStreetMap 타일 위에 같은 좌표계로 얹은 것이다.
(()=>{
const D=window.MOTION_DATA;
const LITE=/[?&]lite\b/.test(location.search);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// 5장 가중치: 음수 막대는 오른쪽 끝에서 자라고, 신뢰구간 선은 길이를 1로 맞춘다
$$('.wgt rect.wb').forEach(r=>{if(+r.getAttribute('x')<399)r.classList.add('neg')});
$$('.wgt .we').forEach(p=>p.setAttribute('pathLength','1'));
// 6장 인사이트 산점도: 작년과 올해를 그대로 비교한 자리에서, 8개 요인으로 설명되는 부분을 뺀 자리로 점이 옮겨 간다.
// 좌표는 scripts/build_insight_chart.py가 만든 insight-data.js. 기본 모습은 옮겨 간 뒤(미리보기·움직임 줄임에서 그대로 보인다)
const IZ=window.INSIGHT_DATA,izS=$('#izS');
let izPlace=null;
if(IZ&&izS){
  const L=90,R=780,T=20,B=670,RAW=[1.35,3.9],RES=[-.5,.8];
  const sx=(v,d)=>L+(v-d[0])/(d[1]-d[0])*(R-L),sy=(v,d)=>B-(v-d[0])/(d[1]-d[0])*(B-T);
  const axis=(c,d,tk,lx,ly)=>{let h=`<g class="iz-ax ${c}">`;
    for(const [v,t] of tk)h+=`<path class="iz-g" d="M${L} ${sy(v,d)}H${R}M${sx(v,d)} ${T}V${B}"/><text class="iz-t" x="${L-12}" y="${sy(v,d)+7}" text-anchor="end">${t}</text><text class="iz-t" x="${sx(v,d)}" y="${B+30}" text-anchor="middle">${t}</text>`;
    return h+`<text class="iz-al" x="${(L+R)/2}" y="${B+74}" text-anchor="middle">${lx}</text><text class="iz-al" transform="translate(14 ${(T+B)/2}) rotate(-90)" text-anchor="middle">${ly}</text></g>`};
  let h=axis('raw',RAW,[[2,'100'],[3,'1,000']],'2024.8~2025.7 일평균(명)','2025.8~2026.7 일평균(명)')
    +axis('res',RES,[[-.30103,'0.5배'],[0,'1배'],[.30103,'2배'],[.60206,'4배']],'2024.8~2025.7, 예측한 인원 대비','2025.8~2026.7, 예측한 인원 대비')
    +`<path class="iz-b" d="M${L} ${T}V${B}H${R}"/><path class="iz-dg" pathLength="1" d="M${L} ${B}L${R} ${T}"/>`;
  const P=IZ.p.map(q=>({n:q[0],m:q[0]==='부전2동',a:[sx(q[1],RAW),sy(q[2],RAW)],b:[sx(q[3],RES),sy(q[4],RES)]}));
  const ord=[...P].sort((x,y)=>(x.m-y.m)||(x.a[0]-y.a[0]));
  ord.forEach((p,k)=>{p.k=k/ord.length;h+=`<circle class="iz-p${p.m?' m':''}" r="${p.m?11:6}" style="--i:${p.k.toFixed(4)}"><title>${p.n}</title></circle>`});
  h+='<circle class="iz-rg" r="11"/><text class="iz-pl" text-anchor="end">서면</text>';
  izS.innerHTML=h;
  const cs=$$('circle.iz-p',izS),rg=$('.iz-rg',izS),pl=$('.iz-pl',izS),sm=ord[ord.length-1];
  const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  // t: 0이면 그대로 비교한 자리, 1이면 요인을 뺀 자리. 점마다 조금씩 늦게 출발한다
  izPlace=t=>{ord.forEach((p,i)=>{const e=io(Math.min(1,Math.max(0,(t*1.35-p.k*.35)))),x=p.a[0]+(p.b[0]-p.a[0])*e,y=p.a[1]+(p.b[1]-p.a[1])*e;
    cs[i].setAttribute('cx',x.toFixed(1));cs[i].setAttribute('cy',y.toFixed(1));
    if(p===sm){rg.setAttribute('cx',x.toFixed(1));rg.setAttribute('cy',y.toFixed(1));pl.setAttribute('x',(x-22).toFixed(1));pl.setAttribute('y',(y+10).toFixed(1))}})};
  izPlace(1);
  document.getElementById('period-summary').hidden = true;
}

/* ───── 11장 앱 화면 ───── */
const IC={
  pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  home:'<path d="M4 11l8-7 8 7v9H4z"/>',
  map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  mark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5.5 15-5.5 16 0"/>',
  spark:'<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  swap:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',
  link:'<path d="M12 4v13M6 12l6 6 6-6"/>'
};
const ico=(k,c='')=>`<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const SB='<div class="stb"><b>9:41</b><span class="si"><svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg width="26" height="12" viewBox="0 0 26 12"><rect x=".7" y=".7" width="21" height="10.6" rx="3.2" fill="none" stroke="#111" stroke-opacity=".45"/><rect x="2.3" y="2.3" width="15" height="7.4" rx="2" fill="#111"/><rect x="23" y="4" width="2" height="4" rx="1" fill="#111" fill-opacity=".45"/></svg></span></div>';
const TAB=a=>`<div class="tabb">${[['home','홈'],['map','지도'],['mark','저장'],['user','내 정보']].map(([k,t],i)=>`<div class="${i===a?'on2':''}">${ico(k)}<span>${t}</span></div>`).join('')}</div>`;

// 지도: 타일 위에 노선, 경로, 서면·망미 표시를 같은 좌표로 그린다
function mapHTML(o){
  const T=D.tiles;let im='';
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)im+=`<img class="mtl" alt="" src="img/map/${T.z}_${T.x0+i}_${T.y0+j}.png" style="left:${i*256}px;top:${j*256}px">`;
  const pts=a=>a.map(p=>p.join(',')).join(' ');
  let s=`<svg viewBox="0 0 768 1024" aria-hidden="true">`;
  for(const k in D.lines)s+=`<polyline class="ml" points="${pts(D.lines[k])}"/>`;
  for(const k in D.lines)for(const p of D.lines[k])s+=`<circle class="ms" cx="${p[0]}" cy="${p[1]}" r="4.5"/>`;
  const R=D.route,a=R[0],b=R[R.length-1];
  const path='M'+R.map(p=>p.join(' ')).join('L');
  if(!o.mini){
    for(const n of ['연산','수영','광안']){const p=D.labels[n];s+=`<text class="stn" x="${p[0]+12}" y="${p[1]+7}">${n}</text>`}
    s+=`<polyline class="rc" pathLength="1" points="${pts(R)}"/><polyline class="rte" pathLength="1" points="${pts(R)}"/>`;
    s+=`<circle class="mvd" r="8"><animateMotion dur="3.2s" repeatCount="indefinite" path="${path}"/></circle>`;
    const pill=(p,t,cls,al)=>{const w=t.length*20+30,x=al==='l'?-22:-w+22;return `<g transform="translate(${p[0]} ${p[1]})"><g class="mk ${cls}"><rect class="pl2 ${cls}" x="${x}" y="-62" width="${w}" height="36" rx="18"/><text class="plt" x="${x+w/2}" y="-37">${t}</text><circle class="dot${cls==='b'?'b':'k'}" r="13"/></g></g>`};
    s+=pill(a,'서면역','a','l');
    s+=`<g transform="translate(${b[0]} ${b[1]})"><circle class="pr" r="13"/><circle class="pr" r="13" style="animation-delay:-1s"/></g>`;
    s+=pill(b,'망미역','b','r');
  }else{
    s+=`<g transform="translate(${b[0]} ${b[1]})"><circle class="pr" r="13"/><g class="mk b"><circle class="dotb" r="13"/></g></g>`;
  }
  s+='</svg>';
  return `<div class="mapw" style="transform:translate(${o.tx}px,${o.ty}px) scale(${o.s})">${im}<div class="tint"></div>${s}</div>`;
}

// 10월 31일 서면역 하차 예측 · 직전 네 토요일의 시간별 평균
const H=window.analysisData.rail.origin.map(Math.round),HM=Math.max(...H);
const bars=H.map((v,k)=>`<div class="bcl"><div class="hbar${v===HM?' pk':v>HM*.78?' hot':''}" style="--h:${Math.round(v/HM*100)}%;--b:${k}"></div></div>`).join('');
const bax=H.map((v,k)=>`<small>${k%3===0?(8+k)+'시':''}</small>`).join('');
const pkH=H.indexOf(HM) + 7;
const man=n=>n.toLocaleString('ko-KR');

const P1=`<div class="xs bs">${SB}
  <div class="bh"><span class="lg"><svg viewBox="0 0 24 24">${IC.pin}</svg></span><b>닮은곳</b></div>
  <div class="bsr">${ico('search')}<span class="typ">서면</span><i class="caret"></i><em>10월 31일 토</em></div>
  <div class="bc"><div class="bch"><b>서면역 예상 하차 인원</b><span class="tg2">출발지</span></div>
    <div class="hbars">${bars}</div><div class="bax">${bax}</div>
    <div class="bpk"><span>가장 많이 내릴 때</span><b>${pkH+1}~${pkH+2}시 · ${man(HM)}명</b></div>
    <p class="bnt">2026년 10월 3~24일 토요일 같은 시간 평균</p></div>
  <div class="bcta">${ico('spark')}10정거장 안에서 카페 찾기</div>
  ${TAB(0)}</div>`;

const P2=`<div class="xs bs">
  <div class="mapv">${mapHTML({s:.95,tx:-155,ty:-62})}</div>
  ${SB}
  <div class="mpill">${ico('pin')}서면 → 망미단길</div>
  <div class="sheet"><div class="grab"></div>
    <div class="srow"><div><b>망미단길</b><small>서면처럼 골목 카페를 즐길 수 있는 곳</small></div><span class="tg2 lo">추천</span></div>
    <div class="chips"><i>골목 카페</i><i>책방</i></div>
    <div class="rtl"><div><u>1</u><b>서면 → 연산</b><small>4정거장</small></div><div><u class="l3">3</u><b>연산 → 망미</b><small>3정거장</small></div></div>
    <div class="bcta">길 안내 시작</div></div>
  ${TAB(1)}</div>`;

const P3=`<div class="xs bs">${SB}
  <div class="bh2">${ico('back')}<b>예상 하차 인원 비교</b></div>
  <div class="rc a"><div class="ph" style="background-image:url(img/seomyeon-poster.jpg)"><video data-loop src="img/seomyeon.mp4" muted loop playsinline preload="metadata" aria-hidden="true"></video></div><span class="tg2">출발지</span>
    <div class="rin"><b>서면</b><small>12~13시 예상 하차 7,405명</small><div class="vb"><i style="--w:100%"></i></div></div></div>
  <div class="cn"><span>${ico('link')}공통점 · 골목 카페</span></div>
  <div class="rc b"><div class="ph" style="background-image:url(img/mangmi-poster.jpg)"><video data-loop src="img/mangmi.mp4" muted loop playsinline preload="metadata" aria-hidden="true"></video></div><span class="tg2 lo">추천</span>
    <div class="rin"><b>망미단길</b><small>12~13시 예상 하차 243명</small><div class="vb"><i style="--w:3.3%"></i></div></div></div>
  <div class="cta2"><div class="bcta">여기로 갈래요</div><div class="swap">${ico('swap','ico')}다른 곳으로 바꾸기</div></div>
  ${TAB(0)}</div>`;

const aps=$('.aps');
if(aps){
  $('#ap1').innerHTML=P1;$('#ap2').innerHTML=P2;$('#ap3').innerHTML=P3;
  // 미리보기와 움직임을 줄인 환경에서는 처음부터 마지막 모습
  aps.classList.add('s0','s1','s2','s3');
}

/* ───── 장표에 들어올 때 도는 동작 ───── */
const run=new Map(),stop=new Map();
const timers=[];
function tween(ms,delay,fn){let raf=0,t0=0;const to=setTimeout(()=>{t0=performance.now();const f=n=>{const p=Math.min(1,(n-t0)/ms);fn(1-Math.pow(1-p,4));if(p<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)},delay);fn(0);return()=>{clearTimeout(to);cancelAnimationFrame(raf)}}
function cancelAll(fs){fs.forEach(f=>f())}

// 4장: 막대 값이 0에서 올라간다
const rows=$('#rows');
if(rows)run.set(rows.closest('.slide'),()=>{
  const fs=$$('.v',rows).map((el,i)=>{const to=+el.textContent.replace(/\D/g,'');return tween(1500,(.5+i*.04)*1000,e=>{el.textContent=man(Math.round(to*e))+'명'})});
  return()=>{cancelAll(fs);$$('.v',rows).forEach((el,i)=>{el.textContent=man(+(window.__rowsV?.[i]??el.textContent.replace(/\D/g,'')))+'명'})};
});
// 5장: 가중치 값이 올라간다
const wgt=$('.wgt');
if(wgt)run.set(wgt.closest('.slide'),()=>{
  const els=$$('.wv',wgt),fin=els.map(e=>e.textContent);
  const fs=els.map((el,i)=>{const t=el.textContent,neg=/[−-]/.test(t),v=parseFloat(t.replace(/[^0-9.]/g,''));
    const d=(parseFloat(getComputedStyle(el.parentNode).getPropertyValue('--d'))||0)*1000+300;
    return tween(900,d,e=>{el.textContent=(neg?'−':'+')+(v*e).toFixed(2)})});
  return()=>{cancelAll(fs);els.forEach((e,i)=>e.textContent=fin[i])};
});
// 6장: 그대로 비교한 산점도를 보여 준 뒤, 8개 요인으로 설명되는 부분을 빼면 점이 옮겨 가고 상관계수가 0.996에서 0.96으로 내려간다
const izN=$('#izN'),izV=$('#izV');
const izRaw=()=>{izPlace(0);izS.classList.add('raw');izS.classList.remove('done');izN.textContent=IZ.rawTxt;izV.firstChild.nodeValue='방문 인구 그대로 비교'};
if(izPlace)run.set(izS.closest('.slide'),()=>{
  let raf=0;izRaw();
  const to=setTimeout(()=>{
    izS.classList.remove('raw');izV.firstChild.nodeValue='8개 요인을 고려한 뒤';
    const t0=performance.now(),f=n=>{const p=Math.min(1,(n-t0)/2600),e=1-Math.pow(1-p,3);izPlace(p);
      izN.textContent=(IZ.rRaw+(IZ.rRes-IZ.rRaw)*e).toFixed(3);
      if(p<1)raf=requestAnimationFrame(f);else{izN.textContent=IZ.resTxt;izS.classList.add('done')}};
    raf=requestAnimationFrame(f)},3200);
  return()=>{clearTimeout(to);cancelAnimationFrame(raf);izRaw()};
});
// 11장: 단계 목록과 폰이 함께 움직인다
if(aps){
  const sl=aps.closest('.slide'),fl=$('.fl',sl),lis=$$('.fl .r',sl),phones=['ap1','ap1','ap2','ap3'];
  run.set(sl,()=>{
    const ts=[];
    const set=k=>{
      aps.classList.add('stepping');fl.classList.add('stepping');
      ['s0','s1','s2','s3'].forEach((c,i)=>aps.classList.toggle(c,i<=k));
      lis.forEach((r,i)=>r.classList.toggle('act',i===k));
      ['ap1','ap2','ap3'].forEach(id=>$('#'+id).classList.toggle('lit',id===phones[k]));
    };
    ['s0','s1','s2','s3'].forEach(c=>aps.classList.remove(c));
    aps.classList.add('stepping');fl.classList.add('stepping');
    lis[0].classList.add('act');$('#ap1').classList.add('lit');
    [700,3700,8100,12300].forEach((t,k)=>ts.push(setTimeout(()=>set(k),t)));
    ts.push(setTimeout(()=>{ // 끝: 모두 켜고 마지막 모습으로
      aps.classList.remove('stepping');fl.classList.remove('stepping');
      lis.forEach(r=>r.classList.remove('act'));$$('.xp',aps).forEach(p=>p.classList.remove('lit'));
    },16300));
    return()=>{ts.forEach(clearTimeout);aps.classList.remove('stepping');fl.classList.remove('stepping');
      ['s0','s1','s2','s3'].forEach(c=>aps.classList.add(c));lis.forEach(r=>r.classList.remove('act'));$$('.xp',aps).forEach(p=>p.classList.remove('lit'))};
  });
}

if(!LITE&&!RM){
  if(izPlace)izRaw();
  // 4장 값은 처음 글자를 기억해 두었다가 되돌린다
  if(rows)window.__rowsV=$$('.v',rows).map(e=>e.textContent.replace(/\D/g,''));
  const mo=new MutationObserver(ms=>{for(const m of ms){
    const s=m.target,was=(m.oldValue||'').split(/\s+/).includes('on'),is=s.classList.contains('on');
    if(is&&!was){stop.get(s)?.();const f=run.get(s);if(f)stop.set(s,f())}
    if(!is&&was){stop.get(s)?.();stop.delete(s)}
  }});
  $$('.slide').forEach(s=>mo.observe(s,{attributes:true,attributeFilter:['class'],attributeOldValue:true}));
  // 영상(서면)은 그 장이 켜져 있을 때만 재생한다
  const vo=new MutationObserver(ms=>{for(const m of ms){const s=m.target,is=s.classList.contains('on')||s.classList.contains('cur');
    $$('video[data-loop]',s).forEach(v=>{if(is){if(v.paused)v.play().catch(()=>{})}else{v.pause();v.currentTime=0}})}});
  $$('.slide').forEach(s=>{if($('video[data-loop]',s))vo.observe(s,{attributes:true,attributeFilter:['class']})});
}
})();
