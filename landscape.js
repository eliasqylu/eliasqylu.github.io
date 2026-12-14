(() => {
  const cover=document.querySelector('.cover');
  const sun=document.querySelector('#sun');
  const sound=document.querySelector('#sound');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  sun.onclick=()=>{
    const night=cover.classList.toggle('night');
    sun.setAttribute('aria-pressed',night);
    sun.title=night?'切换到白天 / Switch to day':'切换到夜晚 / Switch to night';
    document.querySelector('meta[name="theme-color"]').content=night?'#101c2e':'#f7f6ef';
  };

  const planes=[...cover.querySelectorAll('.plane')];
  let x=0,y=0,dx=0,dy=0,frame=0,visible=true;
  function update(){
    frame=0;
    if(!visible || reduced.matches) return;
    x+=(dx-x)*.085; y+=(dy-y)*.085;
    const scroll=Math.min(1,Math.max(0,-cover.getBoundingClientRect().top/cover.clientHeight));
    planes.forEach((plane,i)=>{
      const offset=[.16,.48,1][i];
      const shiftY=offset*y*.85+scroll*[12,6,0][i];
      plane.style.transform='translate3d('+(-x*offset*1.22)+'%,'+shiftY+'%,0)';
    });
    if(Math.abs(dx-x)+Math.abs(dy-y)>.002)request();
  }
  function request(){if(!frame && visible && !reduced.matches)frame=requestAnimationFrame(update)}
  cover.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    dx=2*e.clientX/cover.clientWidth-1;
    dy=1-2*(e.clientY-cover.getBoundingClientRect().top)/cover.clientHeight;
    request();
  });
  cover.addEventListener('pointerleave',()=>{dx=dy=0;request()});
  addEventListener('scroll',request,{passive:true});
  reduced.addEventListener('change',()=>planes.forEach(plane=>plane.style.transform=''));
  const ambience=document.querySelector('#ambience');
  const preferenceKey='homepage-wind';
  let soundEnabled=true;
  try{soundEnabled=localStorage.getItem(preferenceKey)!=='off'}catch{}

  // Let the stream recede as the mountains leave the viewport.
  let targetVolume=.16;
  let fadeFrame=0;
  function fadeStream(){
    cancelAnimationFrame(fadeFrame);
    if(ambience.paused)return;
    const from=ambience.volume;
    const start=performance.now();
    function fade(now){
      const t=Math.min(1,Math.max(0,(now-start)/900));
      ambience.volume=from+(targetVolume-from)*t*(2-t);
      if(t<1)fadeFrame=requestAnimationFrame(fade);
    }
    fadeFrame=requestAnimationFrame(fade);
  }
  const thresholds=Array.from({length:21},(_,i)=>i/20);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    targetVolume=.16+.72*entry.intersectionRatio;
    fadeStream();
    request();
  },{threshold:thresholds}).observe(cover);

  function playAmbience(){
    if(!soundEnabled||document.hidden||!ambience.paused||ambience.error)return;
    ambience.volume=.04;
    // If autoplay requires a gesture, the next click or keypress can start it.
    ambience.play().catch(()=>{});
  }
  function showPlayback(playing){
    sound.setAttribute('aria-pressed',playing);
    fadeStream();
  }
  ambience.addEventListener('playing',()=>showPlayback(true));
  ambience.addEventListener('pause',()=>showPlayback(false));
  ambience.addEventListener('error',()=>{
    showPlayback(false);
    sound.disabled=true;
  });

  sound.onclick=()=>{
    soundEnabled=ambience.paused;
    try{localStorage.setItem(preferenceKey,soundEnabled?'on':'off')}catch{}
    if(soundEnabled)playAmbience();
    else ambience.pause();
  };
  function startOnInteraction(event){
    if(!sound.contains(event.target))playAmbience();
  }
  document.addEventListener('click',startOnInteraction);
  document.addEventListener('keydown',startOnInteraction);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)ambience.pause();
    else playAmbience();
  });
  addEventListener('pagehide',()=>ambience.pause());
  addEventListener('pageshow',playAmbience);
  playAmbience();
})();
