// One-shot visual handoff. Authentication and navigation are handled by app.js.
(() => {
  'use strict';
  const key = 'lg.login.transition.v1';
  const marker = /^#lg-enter=(\d{13})$/.exec(location.hash);
  let at = marker ? Number(marker[1]) : 0;
  if (marker) {
    try { history.replaceState(history.state, '', location.pathname + location.search); }
    catch { /* A stale marker expires even when history is unavailable. */ }
  }
  try {
    const stamp = sessionStorage.getItem(key);
    if (stamp) {
      sessionStorage.removeItem(key);
      const saved = JSON.parse(stamp);
      if (!marker && saved.page === document.body.dataset.lgPage) at = saved.at;
    }
  } catch { /* Storage is optional. */ }
  const age = Date.now() - at;
  if (!(age >= 0 && age < 30000)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  const logo = document.querySelector('body > header .brand img');
  if (!logo) return;

  const host = document.createElement('div');
  host.setAttribute('aria-hidden','true');
  host.id = 'lg-login-transition';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;overflow:hidden;touch-action:none;pointer-events:auto';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    svg { display:block; width:100%; height:100%; position:absolute }
    div { position:absolute; top:0; left:0; display:flex; align-items:center; gap:9px; width:max-content;
      font:900 15px/1 -apple-system,BlinkMacSystemFont,Arial,sans-serif; letter-spacing:-.6px;
      white-space:nowrap;transform-origin:0 0;opacity:0 }
    .mark {position:static;width:31px;height:25px;overflow:visible}
    span {clip-path:inset(0 100% 0 0)}
  </style><svg preserveAspectRatio="none"></svg><div><svg class="mark" viewBox="0 0 84 67" aria-hidden="true"><path fill="#141317" d="M1 2h14v53h22v11H1z"/><path fill="#5b1dac" d="M20 51L32 18l8-7h44l-5 12H44L34 51zm21-8 4-11h34L68 60l-7 6H38l5-11h14l5-12z"/></svg><span>LUAN GUIRON</span></div>`;
  const waves=root.querySelector('svg'), fly=root.querySelector('div');
  const [L,G]=fly.querySelectorAll('path'), word=fly.querySelector('span');
  waves.innerHTML=['#e6d6ff','#b99aff','#9155f4','#7735e2','#6121c2'].map(c=>'<path fill="'+c+'"/>').join('');
  const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},ease=x=>1-(1-clamp(x))**3;
  let raf, timer, begin = null, elapsed = 0;
  function finish(){
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    host.remove();
    window.removeEventListener('pagehide',finish);
    window.removeEventListener('keydown',finish,true);
    document.removeEventListener('visibilitychange',visibility);
  }
  window.addEventListener('pagehide',finish);
  window.addEventListener('keydown',finish,true);
  document.addEventListener('visibilitychange',visibility);
  host.addEventListener('click',finish);

  document.body.append(host);
  function visibility(){
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    if (document.hidden) {
      if (begin !== null) elapsed += Math.max(0, performance.now() - begin);
      begin = null;
      timer = setTimeout(finish, 15000);
      return;
    }
    timer = setTimeout(finish, 4000);
    raf = requestAnimationFrame(frame);
  }
  function frame(now){
    if (document.hidden) { visibility(); return; }
    if (begin === null) begin = now;
    const t = elapsed + now - begin;
    if(t>=2180 || reduce.matches || document.querySelector('dialog[open]')){finish();return}
    const W=host.clientWidth,H=host.clientHeight;
    const land=smooth((t-1180)/880), reveal=smooth((t-710)/360);
    const target=logo.getBoundingClientRect();
    const scale=(1-land)*(Math.min(2.7,W*.70/fly.offsetWidth)+1.05*(1-reveal))+land*(target.width*.76/31);
    const x=(W-scale*(31+(fly.offsetWidth-31)*reveal))*.5,y=(H-25*scale)*.5;
    const tx=target.left+(target.width-31*scale)*.5,ty=target.top+(target.height-25*scale)*.5;
    fly.style.transform='translate('+(x*(1-land)+tx*land)+'px,'+(y*(1-land)+ty*land)+'px) scale('+scale+')';
    fly.style.opacity=smooth((t-260)/160)*(1-smooth((t-1900)/175));
    word.style.opacity=1-smooth((t-1390)/380);
 const join=ease((t-270)/490);
 L.setAttribute('transform','translate('+(-55*(1-join))+' '+(24*(1-join))+')');
 G.setAttribute('transform','translate('+(55*(1-join))+' '+(-24*(1-join))+')');
 word.style.clipPath='inset(0 '+(100*(1-reveal))+'% 0 0)';
 const ink=smooth((t-1740)/290);
 function color(a,b){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*ink)).join(',')+')'}
 fly.style.color=color([255,255,255],[32,29,40]);L.style.fill=color([255,255,255],[20,19,23]);G.style.fill=color([213,185,255],[91,29,172]);
 for(let i=0;i<5;i++){
 const leave=smooth((t-1140-48*(4-i))/800);
 const base=H*(-.32-leave*1.55);
 const bottom=H*(1.32-leave*1.64);
 const amp=Math.min(165,H*.17),shift=Math.sin(t/380+i*.42)*amp;
 waves.children[i].setAttribute('d', 'M0 '+base+' C'+W*.35+' '+(base-amp*1.8)+' '+W*.68+' '+(base+amp)+' '+W+' '+base+' V'+(bottom-shift*.55)+' C'+W*.62+' '+(bottom+amp*1.45)+' '+W*.37+' '+(bottom-amp*1.55)+' 0 '+(bottom+shift*.55)+'Z');
 }

    raf=requestAnimationFrame(frame);
  }
  visibility();
})();
