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

// The source illustration and two native exports are never recoloured in CSS.
const examples={
  H02:{
    title:['天黑了，黑色的 g 怎么办？','A black g after dark?'],
    copy:['荧光绿暗下来，黑色笔画就容易和背景融在一起。把字母翻成银白色，保留向左上扬的长尾。换了明暗，还是那个 g。','When lime deepens to forest green, black lettering starts to disappear. A silver letter brings back the contrast. The long, curved tail keeps it unmistakably the same g.']
  },
  F08:{
    title:['一池蓝水，怎样衬出一条小鱼？','A whole pond for one tiny fish.'],
    copy:['底稿只有一片纯蓝。让水面从右上方的白鸟向左下方渐渐变深，亮黄的小鱼就从深蓝里跳了出来。','The sketch starts with a flat field of blue. The water deepens from the white bird down towards the fish, giving that tiny flash of yellow room to stand out.']
  },
  G02:{
    title:['一朵花，先看花瓣之间的缝。','A flower drawn by the gaps.'],
    copy:['五片花瓣同样红，缩小时很容易连成一团。每一片都沿着自己的弧线接住光，转到深色背景上，花心依然留得住。','Five red petals can merge into a single spot at small sizes. Let light trace each curve and the centre stays open, even on a dark background.']
  },
  H01:{
    title:['把 i 上的点，做成一滴墨。','A drop of ink above the i.'],
    copy:['斜体的笔画宽、收尾细，边缘只留一线亮色。上面的橙点更饱满，和笔画之间隔着一小段酒红。','The italic stroke tapers to a fine tip. A brighter rim rounds out the orange dot, with just a sliver of burgundy keeping the two apart.']
  },
  D03:{
    title:['给这一步，留一道白边。','A white border in mid-stride.'],
    copy:['脚蹼、橘子叶、翘起的小尾巴，共用一圈贴纸白边。换到深色背景，小鸭迈开步子的轮廓还是很清楚。','One white border follows the feet, the leaf and the upturned tail. Against a darker background, you can still make out the duck’s little stride.']
  },
  F01:{
    title:['让眼睛先被看见。','Eyes first.'],
    copy:['黑猫藏在画面下沿。背景从薄荷绿变成墨绿时，耳尖仍和背景分得开，最亮的地方留给了那双眼睛。','The cat hides at the bottom of the frame. As mint turns to deep green, the ears still read against the background. The brightest colour belongs to the eyes.']
  }
};
const wipe=$('#wipe'), zoom=$('#zoom'), lineup=$('#lineup'), zoomToggle=$('#zoom-toggle');
let sample=$('.samples [aria-pressed=true]');
const asset=(key,suffix='')=>'art/'+key+suffix+'.webp?v=7609';
function animateIn(el){
  if(!reduced.matches && el.animate) el.animate(
    [{opacity:.4,transform:'translateY(6px) scale(.985)'},{opacity:1,transform:'none'}],
    {duration:380,easing:'cubic-bezier(.16,1,.3,1)'});
}
function macView(){
  const view=$('#mac-views [aria-pressed=true]');
  const key=view.dataset.view;
  const img=$('#mac img');
  img.src='art/'+(key==='mac'?tr('mac-zh','mac-en'):key)+'.webp';
  img.alt='Mac · '+view.innerText;
}
function describe(){
  const name=sample.querySelector('img').alt.split(' / ')[tr(0,1)];
  const example=examples[sample.dataset.sample];
  $('#sample-name').textContent=tr('图标灵感 · ','Icon Ideas · ')+name;
  $('#sample-title').textContent=tr(...example.title);
  $('#sample-text').textContent=tr(...example.copy);
  $('#zoom-text').textContent=zoom.hidden?tr('放大对比','Zoom in'):tr('并排查看','Side by side');
  wipe.setAttribute('aria-label',name+tr('，原图占比',', original artwork percentage'));
  brand.setAttribute('aria-label',tr('展开远日的五个图层','Separate the layers of Far Sun'));
  macView();
}
function redraw(){
  const key=sample.dataset.sample;
  const urls=['-draft','','-dark'].map(s=>asset(key,s));
  all('.triptych img').forEach((img,i)=>img.src=urls[i]);
  $('#before').src=urls[0];
  $('#after').src=urls[$('#theme [aria-pressed=true]').dataset.theme==='dark'?2:1];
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
  redraw();describe();
  if(zoom.hidden)all('.triptych img').forEach(animateIn);
  else animateIn($('.wipe'));
});
zoomToggle.onclick=()=>{
  zoom.hidden=!zoom.hidden;
  lineup.hidden=!zoom.hidden;
  $('#theme').hidden=zoom.hidden;
  zoomToggle.setAttribute('aria-expanded',!zoom.hidden);
  describe();
  animateIn(zoom.hidden?lineup:zoom);
};
all('button[data-theme]').forEach(b=>b.onclick=()=>{
  select(b);
  if(+wipe.value>85){wipe.value=39;split()}
  redraw();
});
const controls={contour:'lift',glass:'amount',eye:'glint'};
all('[data-scene]').forEach(b=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  select(b);
  const scene=b.dataset.scene;
  for(const [key,control] of Object.entries(controls)){
    $('#'+key).hidden=$('#'+control).hidden=$('[data-copy="'+key+'"]').hidden=key!==scene;
  }
  animateIn($('#'+scene));
});
$('#lift').onclick=()=>{
  const separated=$('#contour').classList.toggle('separated');
  $('#lift').setAttribute('aria-checked',separated);
};
$('#glint').onclick=()=>{
  const off=$('#eye').classList.toggle('off');
  $('#glint').setAttribute('aria-checked',!off);
};
all('[data-amount]').forEach(b=>b.onclick=()=>{
  select(b);
  $('#glass img').src='art/glass'+b.dataset.amount+'.webp';
});
all('[data-view]').forEach(b=>b.onclick=()=>{
  select(b);macView();animateIn($('#mac img'));
});
language.hidden=copy.hidden=false;
labels();
split();
redraw();

if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    observer.disconnect();
    const urls=Object.keys(examples).flatMap(key=>[asset(key,'-draft'),asset(key,'-dark')]);
    all('[data-amount]').forEach(b=>urls.push('art/glass'+b.dataset.amount+'.webp'));
    for(const src of urls){
      const img=new Image();
      img.fetchPriority='low';
      img.src=src;
    }
  },{rootMargin:'300px'});
  observer.observe($('#compare'));
}
