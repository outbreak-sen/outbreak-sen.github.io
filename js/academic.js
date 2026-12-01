'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const menu = $('.menu-toggle'), nav = $('#main-nav');
  menu?.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', open); });
  document.addEventListener('keydown', e => { if(e.key==='Escape' && nav?.classList.contains('open')) {nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus();} });
  const top = $('.back-top');
  const updateTop = () => top?.classList.toggle('visible', window.scrollY > 600);
  window.addEventListener('scroll', updateTop, { passive:true }); updateTop();
  top?.addEventListener('click', () => window.scrollTo({ top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth' }));
  async function copy(text, button) {
    const label = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = '已复制'; }
    catch { button.textContent = '请选中文字复制'; }
    setTimeout(() => button.textContent = label, 2200);
  }
  $$('.copy-bib').forEach(button => button.addEventListener('click', () => copy(button.previousElementSibling.textContent,button)));
  $$('.prose pre').forEach(pre => {
    if(pre.closest('.gutter')) return;
    const text = pre.textContent;
    const button = document.createElement('button'); button.className='copy-code';button.type='button';button.textContent='复制';button.setAttribute('aria-label','复制代码');
    button.addEventListener('click',()=>copy(text,button));pre.append(button);
  });
  const dialog = $('#site-search'), globalQuery = $('#global-query'), resultBox = $('#search-results'), status = $('#search-status');
  let searchIndex, indexPromise;
  const loadIndex = () => indexPromise ||= fetch('/search.json').then(r=>{if(!r.ok) throw Error('search');return r.json();}).then(data=>searchIndex=data).catch(error=>{ indexPromise=null; throw error; });
  const openSearch = async () => {
    if(!dialog.open) dialog.showModal();globalQuery.focus();
    try { await loadIndex(); runSearch(); } catch {status.textContent='搜索索引暂时无法加载，请稍后重试，或到研究笔记页浏览。';}
  };
  $$('[data-open-search]').forEach(b=>b.addEventListener('click',openSearch));
  $('[data-close-search]')?.addEventListener('click',()=>dialog.close());
  dialog?.addEventListener('click',e=>{if(e.target===dialog && (e.clientX<dialog.getBoundingClientRect().left || e.clientX>dialog.getBoundingClientRect().right || e.clientY<dialog.getBoundingClientRect().top || e.clientY>dialog.getBoundingClientRect().bottom))dialog.close();});
  function runSearch() {
    if(!searchIndex) return;
    const q=globalQuery.value.trim().toLowerCase(); resultBox.replaceChildren();
    if(!q){status.textContent='输入关键词，探索笔记中的内容。';return;}
    const tokens=q.split(/\s+/);
    const results=searchIndex.filter(p=>tokens.every(t=>(p.title+' '+p.topic+' '+p.tags+' '+p.type+' '+p.text).toLowerCase().includes(t)));
    status.textContent=results.length ? `找到 ${results.length} 篇笔记${results.length>40?'，显示前 40 条':''}` : '没有匹配结果，试试其他关键词。';
    results.slice(0,40).forEach(p=>{
      const a=document.createElement('a');a.className='search-result';a.href=p.url;
      const title=document.createElement('strong');title.textContent=p.title;
      const meta=document.createElement('span');meta.textContent=[p.type,p.topic].filter(Boolean).join(' · ');
      const excerpt=document.createElement('p');const index=p.text.toLowerCase().indexOf(tokens[0]); const start=Math.max(0,index-35);excerpt.textContent=(start?'…':'')+p.text.slice(start,start+150)+'…';
      a.append(title,meta,excerpt);resultBox.append(a);
    });
  }
  globalQuery?.addEventListener('input',runSearch);
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!document.activeElement.isContentEditable){e.preventDefault();$('#note-query')?$('#note-query').focus():openSearch();}});
  if($('#all-notes')) {
    const rows=$$('[data-note]'), query=$('#note-query'), topic=$('#topic-select'), count=$('#note-count'), more=$('#load-more');
    let type='', limit=20;
    const params=new URLSearchParams(location.search);query.value=params.get('q')||'';topic.value=params.get('topic')||'';type=params.get('type')||'';
    if(!$$('[data-filter-type]').some(b=>b.dataset.filterType===type))type='';
    function filter(reset=true,updateUrl=true) {
      if(reset)limit=20;
      const q=query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const matching=rows.filter(row=>(!type||row.dataset.type===type)&&(!topic.value||row.dataset.topic===topic.value)&&q.every(t=>(row.dataset.title+' '+row.dataset.keywords+' '+row.dataset.topic).toLowerCase().includes(t)));
      rows.forEach(r=>r.hidden=true);matching.slice(0,limit).forEach(r=>r.hidden=false);
      count.textContent=`共 ${matching.length} 篇笔记 · 已显示 ${Math.min(limit,matching.length)} 篇`;
      $('#notes-empty').hidden=!!matching.length;more.hidden=matching.length<=limit;
      $$('[data-filter-type]').forEach(b=>{const active=b.dataset.filterType===type;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);});
      if(updateUrl){const p=new URLSearchParams();if(type)p.set('type',type);if(topic.value)p.set('topic',topic.value);if(query.value.trim())p.set('q',query.value.trim());history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():''));}
    }
    $$('[data-filter-type]').forEach(b=>b.addEventListener('click',()=>{type=b.dataset.filterType;filter();}));
    query.addEventListener('input',()=>filter());topic.addEventListener('change',()=>filter());
    $('.reset-filters').addEventListener('click',()=>{type='';query.value='';topic.value='';filter();});
    more.addEventListener('click',()=>{limit+=20;filter(false);});
    window.addEventListener('popstate',()=>{const p=new URLSearchParams(location.search);query.value=p.get('q')||'';topic.value=p.get('topic')||'';type=p.get('type')||'';filter(true,false);});
    filter(true,false);
  }
  const viewer=$('#image-viewer');
  if(viewer) {
    $$('.prose img').forEach(img=>{if(img.closest('a'))return;img.loading='lazy';img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','放大图片：'+(img.alt||'文章配图'));const show=()=>{const full=document.createElement('img');full.src=img.currentSrc||img.src;full.alt=img.alt||'文章配图';viewer.querySelector('.image-viewer-stage').replaceChildren(full);viewer.querySelector('p').textContent=img.alt;viewer.showModal();};img.addEventListener('click',show);img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});});
    $('[data-close-image]').addEventListener('click',()=>viewer.close());viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
  }
  const toc=$('.toc-box details');if(toc&&matchMedia('(max-width:760px)').matches)toc.open=false;
  if('IntersectionObserver' in window && $('.toc-box')) {
    const links=$$('.toc-box nav a');
    const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.toggle('is-current',decodeURIComponent(a.hash.slice(1))===e.target.id));}});},{rootMargin:'-100px 0px -65% 0px'});
    $$('.prose h2[id],.prose h3[id]').forEach(h=>observer.observe(h));
  }
})();
