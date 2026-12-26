const $=selector=>document.querySelector(selector);
const all=selector=>document.querySelectorAll(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=$('#stage'), range=$('#depth');
const language=$('#language'), copy=$('#copy'), address=$('#address');
const local=location.protocol==='file:';
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const frames=all('[data-frame]');
const panels=all('[data-frame], [data-for]');
panels.forEach(panel=>{
  panel.setAttribute('aria-hidden',panel.hidden);
  panel.hidden=false;
});
function updateLabels(){
  document.title=tr('Vetroform · 陆启源','Vetroform · Qiyuan Lu');
  language.setAttribute('aria-label',tr('Switch to English','切换到中文'));
  copy.querySelector('span').textContent=tr('复制链接','Copy link');
  range.setAttribute('aria-label',tr('图层间距','Layer spacing'));
  stage.setAttribute('aria-label',tr('Nightfall 图标的底图、太阳、两颗星和两道波浪','Nightfall icon with separate sky, sun, stars and waves'));
  const labels=[
    tr('编辑器中同时选中两颗星，右侧显示五个前景部件','Two stars selected in the editor, with five separate foreground elements in the sidebar'),
    tr('太阳被分成两部分，星星已移动','The sun split in two, with the stars moved closer'),
    tr('编辑后的图标在模拟 iPhone 主屏幕上','The edited icon on a simulated iPhone Home Screen')
  ];
  frames.forEach((img,i)=>img.alt=labels[i]);
  all('.return').forEach(a=>a.href=local?'../index.html?lang='+tr('zh','en')+'#tools':'../#tools');
}
language.hidden=copy.hidden=false;
updateLabels();
language.onclick=()=>{
  document.documentElement.lang=tr('en','zh-CN');
  try{localStorage.setItem('homepage-lang',document.documentElement.lang)}catch{}
  updateLabels();
};
let resetCopy;
copy.onclick=async()=>{
  const url=$('link[rel=canonical]').href;
  clearTimeout(resetCopy);
  try{
    await navigator.clipboard.writeText(url);
    copy.querySelector('span').textContent=tr('已复制','Copied');
    resetCopy=setTimeout(updateLabels,2200);
  }catch{
    address.value=url;
    address.hidden=false;
    address.select();
  }
};
address.onblur=()=>address.hidden=true;
address.onkeydown=e=>{if(e.key==='Escape')copy.focus()};

// Five foreground shapes share three glass planes for the exploded view.
// The closed view is the unmodified system preview.
let value=0, frame=0;
function draw(amount){
  value=amount;
  const d=value/100;
  stage.style.setProperty('--d',d);
  stage.style.setProperty('--glow',Math.min(1,d*3));
  stage.style.setProperty('--joined',Math.max(0,1-d*11));
  range.value=Math.round(value);
  range.style.setProperty('--fill',range.value+'%');
}
function moveTo(target,ms=680){
  cancelAnimationFrame(frame);
  if(reduced.matches || target===value){draw(target);return}
  const start=performance.now(),from=value;
  function animate(now){
    const t=Math.max(0,Math.min(1,(now-start)/ms));
    draw(from+(target-from)*(1-Math.pow(1-t,4)));
    if(t<1)frame=requestAnimationFrame(animate);
  }
  frame=requestAnimationFrame(animate);
}
$('.adjust').hidden=false;
range.oninput=()=>{cancelAnimationFrame(frame);draw(+range.value)};
range.onpointerdown=()=>cancelAnimationFrame(frame);
all('[data-depth]').forEach(b=>b.onclick=()=>moveTo(+b.dataset.depth));
let drag;
stage.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  cancelAnimationFrame(frame);
  drag={x:e.clientX,initial:value};
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove=e=>{
  if(!drag||!e.isPrimary)return;
  const delta=(e.clientX-drag.x)/stage.clientWidth*180;
  draw(Math.max(0,Math.min(100,drag.initial+delta)));
};
stage.onpointerup=e=>{
  if(drag&&e.isPrimary&&Math.abs(e.clientX-drag.x)<4)moveTo(value>50?0:90);
  drag=null;
};
stage.onpointercancel=stage.onlostpointercapture=()=>drag=null;
draw(0);
moveTo(72,1320);

function select(button){
  for(const choice of button.parentElement.children){
    choice.setAttribute('aria-pressed',choice===button);
  }
}
function reveal(element){
  if(!reduced.matches && element.animate)element.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
}
all('[data-view]').forEach(button=>button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  select(button);
  const view=button.dataset.view;
  panels.forEach(panel=>{
    panel.setAttribute('aria-hidden',(panel.dataset.frame||panel.dataset.for)!==view);
  });
  reveal($('.window'));
});
const previews=all('.previews img');
all('[data-sample]').forEach(button=>button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  select(button);
  previews.forEach(img=>{
    const appearance=img.getAttribute('src').split('-').pop();
    img.src='art/'+button.dataset.sample+'-'+appearance;
    img.alt=button.textContent;
  });
  reveal($('.previews'));
});
