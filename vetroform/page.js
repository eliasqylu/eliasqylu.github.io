const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const local = location.protocol === 'file:';
const tr = (zh,en) => document.documentElement.lang === 'en' ? en : zh;
const language = $('#language'), copy = $('#copy'), address = $('#address');
const stage = $('#stage'), trial = $('#trial'), level = $('#level'), wipe = $('#wipe');
function select(button) {
  for (const sibling of button.parentElement.children) sibling.setAttribute('aria-pressed',sibling === button);
}
function modeLabel(){
  const img = $('.modes [aria-pressed=true] img');
  $('#mode-label').textContent = tr(...img.alt.split(' / '));
}
function labels(){
  document.title = tr('Vetroform · 陆启源','Vetroform · Qiyuan Lu');
  language.setAttribute('aria-label',tr('Switch to English','切换到中文'));
  copy.querySelector('span').textContent = tr('复制链接','Copy link');
  stage.setAttribute('aria-label',tr('Vetroform 图标「远日」的原图、五个图层和成品','Far Sun, the Vetroform icon. Original artwork, five layers and final result'));
  all('.screens img').forEach(img=>{
    const lang=tr('zh','en');
    img.alt=img.dataset[lang];
    const src=img.getAttribute('src');
    const next=src.replace(/-(en|zh)\.webp$/,'-'+lang+'.webp');
    if(src!==next)img.src=next;
  });
  all('.return').forEach(a=>a.href = local ? '../index.html?lang='+tr('zh','en')+'#tools' : '../#tools');
  modeLabel();
}
language.hidden=copy.hidden=false;
labels();
language.onclick=()=>{
  document.documentElement.lang=tr('en','zh-CN');
  try {localStorage.setItem('homepage-lang',document.documentElement.lang)} catch {}
  labels();
};
let resetCopy;
copy.onclick=async()=>{
  const url=$('link[rel=canonical]').href;
  clearTimeout(resetCopy);
  try {
    await navigator.clipboard.writeText(url);
    copy.querySelector('span').textContent=tr('已复制','Copied');
    resetCopy=setTimeout(labels,2200);
  } catch {
    address.value=url;
    address.hidden=false;
    address.select();
  }
};
address.onblur=()=>address.hidden=true;
address.onkeydown=e=>{if(e.key==='Escape')copy.focus()};

// The central view illustrates depth. The two end points are the flat artwork
// and the native export. Both are also available to keyboard users.
let selected=2, depth=0, original=0, frame;
const clamp=(v,max=1)=>Math.max(0,Math.min(v,max));
function draw(d,o){
  depth=d;
  original=o;
  const blend=clamp(d*3.2);
  stage.style.setProperty('--depth',d);
  stage.style.setProperty('--visible',blend);
  stage.style.setProperty('--flat',o*(1-blend));
  stage.style.setProperty('--native',(1-o)*(1-blend));
}
function showView(index,ms=720){
  selected=index;
  $('.segments').style.setProperty('--choice',index);
  select($('[data-state="'+index+'"]'));
  const d=+(index===1),o=+(index===0);
  cancelAnimationFrame(frame);
  if(reduced.matches){draw(d,o);return}
  const start=performance.now(),from=depth,flat=original;
  function move(now){
    const t=clamp((now-start)/ms);
    const u=1-(1-t)**4;
    draw(from+(d-from)*u,flat+(o-flat)*u);
    if(t<1)frame=requestAnimationFrame(move);
  }
  frame=requestAnimationFrame(move);
}
all('[data-state]').forEach(b=>b.onclick=()=>showView(+b.dataset.state));
let grab;
stage.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  cancelAnimationFrame(frame);
  grab={x:e.clientX,from:selected};
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove=e=>{
  if(!grab||!e.isPrimary)return;
  const position=clamp(grab.from+(e.clientX-grab.x)*2.5/stage.clientWidth,2);
  draw(1-Math.abs(position-1),position<1?1:0);
};
stage.onpointerup=e=>{
  if(!grab||!e.isPrimary)return;
  const dx=e.clientX-grab.x;
  showView(Math.abs(dx)<5?(selected+1)%3:clamp(grab.from+Math.sign(dx),2));
  grab=null;
};
stage.onpointercancel=()=>{grab=null;showView(selected)};
stage.onlostpointercapture=()=>{if(grab){grab=null;showView(selected)}};
draw(0,0);

function showDevice(button,animate=true){
  if(button.getAttribute('aria-pressed')==='true')return;
  select(button);
  const active=$('#'+button.getAttribute('aria-controls'));
  all('.screens').forEach(group=>group.hidden=group!==active);
  active.scrollLeft=0;
  if(animate && !reduced.matches && active.animate)active.animate(
    [{opacity:.35,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
    {duration:390,easing:'cubic-bezier(.2,.75,.25,1)'});
}
all('.devices button').forEach(button=>button.onclick=()=>showDevice(button));
if(matchMedia('(max-width:560px)').matches)showDevice($('[aria-controls="phone"]'),false);

all('[data-step]').forEach(b=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  all('[data-step]').forEach(step=>step.setAttribute('aria-pressed',step===b));
  const panel=$('#'+b.dataset.step);
  all('.panel').forEach(p=>p.hidden=p!==panel);
  if(!reduced.matches && panel.animate)panel.animate(
    [{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
    {duration:300,easing:'ease-out'});
});
function positionSun(){
  const height=+level.value;
  trial.style.setProperty('--lift',(53-height*.325)+'%');
  level.style.setProperty('--rise',height+'%');
}
level.oninput=positionSun;
positionSun();
function lift(e){
  const rect=trial.getBoundingClientRect();
  level.value=(53-100*(e.clientY-rect.top)/rect.height)/.325;
  positionSun();
}
trial.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  trial.setPointerCapture(e.pointerId);
  lift(e);
};
trial.onpointermove=e=>{if(trial.hasPointerCapture(e.pointerId))lift(e)};
wipe.oninput=()=>$('.compare').style.setProperty('--split',wipe.value+'%');
wipe.oninput();
all('.modes button').forEach(b=>b.onclick=()=>{
  select(b);
  $('#screen').dataset.mode=b.dataset.mode;
  all('.sizes img').forEach(img=>img.src=b.firstElementChild.src);
  modeLabel();
});
