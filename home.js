const $ = id => document.getElementById(id);
let lang='zh';
try {
  const localLang=location.protocol==='file:'&&new URLSearchParams(location.search).get('lang');
  if((localLang||localStorage.getItem('homepage-lang'))==='en')lang='en';
} catch {}
const tr=(zh,en)=>lang==='zh'?zh:en;
function escapeLabel(value){
  const span=document.createElement('span');
  span.textContent=value;
  return span.innerHTML;
}
const both=(zh,en)=>'<span class="cn">'+escapeLabel(zh)+'</span><span class="en">'+escapeLabel(en)+'</span>';
const arrow='<svg class="arrow"><use href="#arrow"/></svg>';
const projects=$('projects');
const stacked=matchMedia('(max-width: 760px)');

function mountProject(key,item){
  const button=document.createElement('button');
  button.type='button';
  button.className='project';
  button.id='project-'+key;
  button.setAttribute('aria-expanded','false');
  const title=item.short?escapeLabel(item.short):both(item.title.zh,item.title.en);
  button.innerHTML=`
    <span class="project-art"><img alt="" loading="lazy" width="1200" height="800"></span>
    <span class="project-title"><strong>${title}</strong><i aria-hidden="true"></i></span>`;
  button.querySelector('img').src='assets/'+key+'.webp';

  const panel=document.createElement('div');
  panel.className='project-details';
  panel.id='about-'+key;
  panel.inert=true;
  panel.setAttribute('role','region');
  panel.setAttribute('aria-labelledby',button.id);
  button.setAttribute('aria-controls',panel.id);
  panel.innerHTML=`
    <div class="project-clip">
      <div class="project-copy">
        <div>
          <small>${both(item.kicker.zh,item.kicker.en)}</small>
          <h3>${both(item.summary.zh,item.summary.en)}</h3>
          <div class="project-resources">
            <button type="button" disabled aria-label="作品网站 / Website"><svg aria-hidden="true"><use href="#globe"/></svg></button>
            <button type="button" disabled aria-label="GitHub"><svg aria-hidden="true"><use href="#git"/></svg></button>
            <button type="button" disabled aria-label="论文 / Paper"><svg aria-hidden="true"><use href="#file"/></svg></button>
          </div>
        </div>
        <div class="project-body"></div>
      </div>
    </div>`;
  const body=panel.querySelector('.project-body');
  if(item.short){
    const fullTitle=document.createElement('strong');
    fullTitle.innerHTML=both(item.title.zh,item.title.en);
    body.append(fullTitle);
  }
  for(const locale of ['zh','en']){
    const text=document.createElement('div');
    text.className=locale==='zh'?'cn':'en';
    renderStory(text,item,locale);
    body.append(text);
  }
  projects.append(button,panel);
}

for(const [key,item] of Object.entries(DETAILS)){
  if(item.draft)continue;
  if(item.summary){
    mountProject(key,item);
    continue;
  }
  const row=document.createElement('button');
  row.className='shelf-row';
  row.dataset.detail=key;
  row.setAttribute('aria-haspopup','dialog');
  const topic=both(item.kicker.zh.split('·').slice(1).join('·'),item.kicker.en.split('·').slice(1).join('·'));
  row.innerHTML='<span class="row-tag">'+topic+'</span><strong>'+both(item.title.zh,item.title.en)+'</strong>'+arrow;
  $('writing').append(row);
}

function setExpanded(button,open){
  button.setAttribute('aria-expanded',open);
  button.nextElementSibling.inert=!open;
}
function closeProjects(){
  projects.querySelectorAll('[aria-expanded="true"]').forEach(button=>setExpanded(button,false));
}
function expandProject(button){
  // Stacked covers open independently so another panel never moves the tap target.
  if(!stacked.matches)closeProjects();
  setExpanded(button,true);
}
let hoverTimer;
let leaveTimer;
for(const button of projects.querySelectorAll('.project')){
  // Scrolling a cover under a stationary pointer must not open it.
  let movedInside=false;
  button.onpointermove=event=>{
    if(stacked.matches||event.pointerType!=='mouse'||movedInside)return;
    movedInside=true;
    hoverTimer=setTimeout(()=>{
      if(!projects.querySelector('.project-details:focus-within'))expandProject(button);
    },130);
  };
  button.onpointerleave=()=>{
    movedInside=false;
    clearTimeout(hoverTimer);
  };
  button.onclick=()=>{
    clearTimeout(hoverTimer);
    if(button.getAttribute('aria-expanded')==='true')setExpanded(button,false);
    else expandProject(button);
  };
}
projects.onpointerenter=()=>clearTimeout(leaveTimer);
projects.onpointerleave=event=>{
  if(stacked.matches||event.pointerType!=='mouse')return;
  leaveTimer=setTimeout(()=>{
    if(!projects.querySelector(':focus-visible, .project-details:focus-within'))closeProjects();
  },220);
};
projects.onfocusout=event=>{
  if(!stacked.matches&&event.relatedTarget&&!projects.contains(event.relatedTarget))closeProjects();
};
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  clearTimeout(hoverTimer);
  const panel=document.activeElement.closest('.project-details');
  if(panel)panel.previousElementSibling.focus({preventScroll:true});
  closeProjects();
});
stacked.addEventListener('change',closeProjects);

function displayLanguage(){
  document.documentElement.lang=tr('zh-CN','en');
  document.title=tr('陆启源 · Qiyuan Lu','Qiyuan Lu · 陆启源');
  const toolLink=document.querySelector('.tool-vetro');
  toolLink.href=location.protocol==='file:'?'vetroform/index.html?lang='+lang:'vetroform/';
  $('language').setAttribute('aria-label',tr('Switch to English','切换到中文'));
  $('copy').setAttribute('aria-label',tr('复制邮箱','Copy email address'));
  $('sound').setAttribute('aria-label',tr('溪流声','Stream sounds'));
  $('email-tip').lastElementChild.textContent=tr('点击复制','Click to copy');
}
displayLanguage();
$('language').onclick=()=>{
  lang=tr('en','zh');
  displayLanguage();
  try{localStorage.setItem('homepage-lang',document.documentElement.lang)}catch{}
};
function closeMenu(){
  $('menu').setAttribute('aria-expanded','false');
  $('nav').classList.remove('visible');
}
$('menu').onclick=()=>{
  if($('nav').classList.toggle('visible')) $('menu').setAttribute('aria-expanded','true');
  else closeMenu();
};
document.addEventListener('click',event=>{
  if(!event.target.closest('#menu'))closeMenu();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && $('nav').classList.contains('visible')){
    closeMenu(); $('menu').focus();
  }
});
let copyTimer;
$('copy').onclick=async()=>{
  const tip=$('email-tip'), email=tip.firstElementChild;
  try{
    await navigator.clipboard.writeText(email.textContent);
    tip.lastElementChild.textContent=tr('已复制','Copied');
  }catch{
    tip.lastElementChild.textContent=tr('长按或选中复制','Select to copy');
    window.getSelection().selectAllChildren(email);
  }
  tip.classList.add('show');
  clearTimeout(copyTimer);
  copyTimer=setTimeout(()=>{
    tip.classList.remove('show');
    tip.lastElementChild.textContent=tr('点击复制','Click to copy');
  },3200);
};

function openDialog(dialog){
  dialog.showModal();
  dialog.scrollTop=0;
}
function renderStory(container,item,locale,source){
  for(const paragraph of item.body[locale]){
    const p=document.createElement('p');
    p.textContent=paragraph;
    container.append(p);
  }
  const tags=document.createElement('small');
  tags.textContent=item.tags[locale].join('   /   ');
  container.append(tags);
  if(source&&item.link){
    const link=document.createElement('a');
    link.target='_blank';
    link.rel='noopener';
    link.href=item.link.url;
    link.textContent=item.link[locale];
    source.append(link);
  }
}
function detail(key){
  const item=DETAILS[key];
  if(!item||item.summary||item.draft)return;
  $('detail-title').textContent=item.title[lang];
  $('kicker').textContent=item.kicker[lang];
  $('story').replaceChildren();
  $('source').replaceChildren();
  renderStory($('story'),item,lang,$('source'));
  openDialog($('detail'));
}
document.querySelectorAll('[data-detail]').forEach(button=>button.onclick=()=>detail(button.dataset.detail));
document.querySelectorAll('[data-cv]').forEach(button=>button.onclick=()=>openDialog($('cv')));
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.querySelector('.dlg-close').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();
  };
  dialog.onclose=()=>{
    if(location.hash==='#cv') history.replaceState(null,'',location.pathname+location.search+'#about');
  };
});
function route(){
  if(location.hash==='#travel') location.replace('travel-map/travel.html');
  if(location.hash==='#cv'&&!$('cv').open) openDialog($('cv'));
}
addEventListener('hashchange',route);
route();
