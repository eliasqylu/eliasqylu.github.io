const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const local = location.protocol === 'file:';
const tr = (zh,en) => document.documentElement.lang === 'en' ? en : zh;
const language = $('#language'), copy = $('#copy'), address = $('#address');
function select(button) {
  for (const sibling of button.parentElement.children) sibling.setAttribute('aria-pressed',sibling === button);
}
function labels(){
  document.title = tr('Vetroform · 陆启源','Vetroform · Qiyuan Lu');
  language.setAttribute('aria-label',tr('Switch to English','切换到中文'));
  copy.querySelector('span').textContent = tr('复制链接','Copy link');
  all('.return').forEach(a=>a.href = local ? '../index.html?lang='+tr('zh','en')+'#tools' : '../#tools');
  describe();
}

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

// Use the five unframed planes and relative offsets of Vetroform's landing artwork.
const brand=$('.brand');
let pinned=false, hovering=false, preview=false, interacted=false;
const touch=matchMedia('(hover:none) and (pointer:coarse)');
function openMark(){
  brand.toggleAttribute('data-open',hovering||pinned||preview);
  brand.setAttribute('aria-pressed',pinned);
}
brand.onpointerenter=e=>{
  if(e.pointerType==='mouse' && !reduced.matches){hovering=true;openMark()}
};
brand.onpointermove=e=>{
  if(!brand.hasAttribute('data-open')||reduced.matches)return;
  const rect=brand.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
  brand.style.setProperty('--dx',x*12+'%');
  brand.style.setProperty('--dy',y*15+'%');
  brand.style.setProperty('--yaw',x*10+'deg');
  brand.style.setProperty('--pitch',-y*10+'deg');
};
brand.onpointerleave=()=>{
  hovering=false;
  brand.removeAttribute('style');
  openMark();
};
brand.onclick=()=>{
  interacted=true;
  pinned=!(pinned||preview);
  hovering=preview=false;
  openMark();
};
if(touch.matches && !reduced.matches) setTimeout(()=>{
  if(interacted||reduced.matches||document.hidden||brand.getBoundingClientRect().bottom<0)return;
  preview=true;
  openMark();
  setTimeout(()=>{preview=false;openMark()},2300);
},3200);

const examples={
  D03:['#f0ebfb','给小鸭加一圈白边。脚蹼和橘子叶都连在同一张贴纸上，还能看清它迈出的那一步。','A white border turns the duck into a sticker. It follows the leaf and both feet, keeping that little waddle intact.'],
  F08:['#e5ecff','那条小黄鱼只占画面的一角。保留鱼和鸟喙之间的距离，才有等待的感觉。','The tiny fish takes up just a corner of the frame. Leave some blue between the beak and the fish, and you can feel the wait.'],
  F06:['#ffeae7','让鼻子贴着画面边缘，耳朵只露出一半。沿着鼻尖加一点光，就有了凑到镜头前的感觉。','The nose fills the frame and the ear slips out of view. A little light along the nose brings it right up to the lens.'],
  F01:['#dff6f0','换成深色外观，背景从薄荷绿沉到墨绿。黑猫的轮廓还在，先看见的依然是那双眼睛。','Switch to dark mode. Mint deepens to forest green, preserving the black silhouette and those wide yellow eyes.'],
  C12:['#f5f1e8','让两座山各自透出一点光。山脊交叠的地方多了一层颜色，太阳的轮廓也更清楚了。','The two slopes let light through. Their overlap creates a third shade, with the sun tucked behind them.']
};
const compare=$('#compare'), wipe=$('#wipe');
let sample=$('.samples [aria-pressed=true]');
function describe(){
  const en=document.documentElement.lang==='en';
  const name=sample.querySelector('img').alt.split(' / ')[+en];
  $('#sample-name').textContent=name;
  $('#sample-text').textContent=examples[sample.dataset.sample][en?2:1];
  wipe.setAttribute('aria-label',name+tr('，原图占比',', original artwork percentage'));
  brand.setAttribute('aria-label',tr('展开远日的五个图层','Separate the layers of Far Sun'));
}
function redraw(){
  const key=sample.dataset.sample;
  const theme=compare.dataset.theme;
  $('.gallery').style.setProperty('--wash',examples[key][0]);
  $('#before').src='art/'+key+'-draft.webp';
  $('#after').src='art/'+key+(theme==='dark'?'-dark':'')+'.webp';
  describe();
}
function split(){
  $('.wipe').style.setProperty('--x',wipe.value+'%');
  wipe.setAttribute('aria-valuetext',wipe.value+'%');
}
wipe.oninput=split;
// The whole comparison can be dragged. Keep the native slider for the keyboard.
function drag(e){
  const bounds=wipe.getBoundingClientRect();
  wipe.value=100*(e.clientX-bounds.left)/bounds.width;
  split();
}
wipe.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  e.preventDefault();
  wipe.setPointerCapture(e.pointerId);
  wipe.focus({preventScroll:true});
  drag(e);
};
wipe.onpointermove=e=>{if(wipe.hasPointerCapture(e.pointerId))drag(e)};
all('[data-pos]').forEach(b=>b.onclick=()=>{wipe.value=b.dataset.pos;split()});
all('[data-sample]').forEach(b=>b.onclick=()=>{
  if(b===sample)return;
  sample=b;select(b);
  redraw();
  if(!reduced.matches) $('.wipe').animate(
    [{transform:'scale(.964)',opacity:.66},{transform:'none',opacity:1}],
    {duration:330,easing:'cubic-bezier(.16,1,.3,1)'});
});
all('button[data-theme]').forEach(b=>b.onclick=()=>{
  select(b);
  compare.dataset.theme=b.dataset.theme;
  if(+wipe.value>85){wipe.value=39;split()}
  redraw();
});
const glint=$('#glint');
glint.onclick=()=>glint.setAttribute('aria-checked',glint.getAttribute('aria-checked')!=='true');
language.hidden=copy.hidden=false;
labels();
split();
redraw();

if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    observer.disconnect();
    for(const key of Object.keys(examples)){
      for(const suffix of ['-draft','-dark']){
        const img=new Image();
        img.fetchPriority='low';
        img.src='art/'+key+suffix+'.webp';
      }
    }
  },{rootMargin:'300px'});
  observer.observe(compare);
}
