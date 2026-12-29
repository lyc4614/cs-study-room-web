(function (C) {
  'use strict';
  const {data,books,days,lessons,$,$$,e,i,D,btn,options,modal,close,toast,copy}=C;
  const files=new Set((document.documentElement.dataset.books||'').split(',').filter(Boolean));
  const isFile=location.protocol==='file:';
  const has=b=>isFile?!document.querySelector('meta[name="without-books"]'):files.has(b.code);
  const source=b=>isFile?b.rootPath.split('/').map(encodeURIComponent).join('/'):'/read/'+encodeURIComponent(b.code);
  const lib={selected:[],q:'',subject:'all',type:'all',tab:'catalog',warning:'',scroll:0};
  const done=b=>!!C.state.completed[lessons[b.code]];
  const titles=ids=>ids.map(id=>`${id}《${books[id].title}》`).join('、');
  C.bookLink=(b,label,cls)=>{
    const available=has(b);
    const title=`${available?'打开 PDF':'查找分册'} · ${b.code} ${b.title}`;
    const attrs=`class="${cls}" title="${e(title)}" aria-label="${e(title)}，原 PDF 第 ${b.start} 至 ${b.end} 页"`;
    const suffix=available?i('up',17):`<span class="locate">${i('search',15)}查找</span>`;
    return available?`<a ${attrs} href="${e(source(b))}" target="_blank" rel="noopener noreferrer">${label}${suffix}</a>`:
      `<button type="button" ${attrs} data-do="findBook" data-val="${b.code}">${label}${suffix}</button>`;
  };
  C.availability=()=>isFile?(has(data.books[0])?'打开本机分册目录':'部署包未附教材'):`已连接 ${files.size} / ${data.books.length} 份 PDF`;
  function find(b){
    modal(`查找 ${b.code}`,`<h3>${e(b.title)}</h3><p>${e(b.book)}　${e(b.edition)}<br>原 PDF 第 ${b.start}–${b.end} 页，共 ${b.pages} 页。</p>
      <div class="callout">当前地址未挂载这份 PDF。可在自己的教材目录中搜索 <b class="mono">${e(b.code)}</b>，或在 NotebookLM 对应笔记本中选择同编号来源。</div>
      <p class="fine">分册位置</p><pre>${e(b.rootPath)}</pre>`,
      btn('copyPath','复制位置','btn',b.code)+btn('copyId',i('copy',16)+'复制编号','btn primary',b.code));
  }
  function row(b){
    const selected=lib.selected.includes(b.code),read=done(b);
    const name=`<span class="book-label"><span class="book-code mono">${e(b.code)}</span><strong>${e(b.title)}</strong></span>`;
    const mark=lessons[b.code]?btn('markBook',read?i('tick',14)+' 撤销已学':'标为已学','link mark'+(read?' studied':''),b.code,`aria-label="${e(b.code)} ${read?'撤销已学':'标为已学'}"`):'';
    return `<div class="book-row" data-book="${b.code}">
      <div class="book-info">${C.bookLink(b,name,'book-open')}
        <div class="book-meta"><span>${e(b.book)} · ${b.ext?'拓展':b.kind} · ${b.pages} 页</span>${mark}</div>
      </div>
      ${btn('pickBook',selected?i('tick',15)+'已选':i('plus',15)+'加入','btn pick'+(selected?' primary':' tint'),b.code,`aria-label="${e(b.code)} ${selected?'从提问移除':'加入提问'}" aria-pressed="${selected}"`)}
      ${selected?btn('jumpCart','跳到已选和复制','skip cart-skip'):''}</div>`;
  }
  function filtered(){
    const words=lib.q.trim().toLowerCase().split(/\s+/);
    return data.books.filter(b=>{
      if(lib.subject!=='all'&&b.b!==+lib.subject)return false;
      if(lib.type==='picked'&&!lib.selected.includes(b.code))return false;
      if(lib.type==='read'&&!done(b))return false;
      if(lib.type==='todo'&&(b.kind!=='正文'||done(b)))return false;
      if(['导读','查阅','正文'].includes(lib.type)&&b.kind!==lib.type)return false;
      const hay=[b.code,b.title,b.keys,b.book,b.edition,b.kind,b.ch].join(' ').toLowerCase();
      return words.every(w=>hay.includes(w));
    });
  }
  function rows(keep=false){
    const list=filtered(),container=$('#bookList');
    const y=keep?container.scrollTop:0;
    $('#bookCount').textContent=`找到 ${list.length} 份`+(lib.type==='all'?' · 含正文、导读和查阅':'');
    $('#resetBook').hidden=lib.type==='all'&&lib.subject==='all'&&!lib.q;
    container.innerHTML=list.length?list.map(row).join(''):`<div class="empty"><h3>没有符合条件的分册</h3><p>换个关键词，或试试编号 CO00。</p>${btn('clearBooks','查看全部','btn')}</div>`;
    container.scrollTop=y;
  }
  function prompt(ids=lib.selected){
    return `请只用当前所选的 ${titles(ids)} 讲解。${ids.length===1?'先用一个小例子解释本节的核心概念，再给一个容易混淆的反例。':'用一个具体的小问题串起这些分册。说明每份材料能回答哪一部分，比较不同方法的适用条件。'}标出分册号和相关页码，证据不足请明确说明。最后出一道可手算或画图验证的题，等我作答再讲解。`;
  }
  function basket(){
    const ids=lib.selected;
    const list=ids.length?ids.map(id=>btn('pickBook',`${id} ${i('cross',14)}`,'choice',id,`aria-label="移除 ${id}"`)).join(''):'<span class="cart-hint">从目录加入分册</span>';
    $('#basket').innerHTML=`<div class="cart-top">
        <div><b id="pickCount">已选 ${ids.length} / 3 份</b><div class="selected-books">${list}</div></div>
        ${btn('copyBundle',`复制提问 ${i('copy',16)}`,'btn', '',ids.length?'':'disabled')}
      </div><div id="pickMessage" role="status">${e(lib.warning)}</div>
      <div class="cart-preview"><h3>组合提问</h3>${ids.length?`<p>${e(prompt())}</p>`:'<p>选择一至三份分册，生成一条可以直接复制的问题。加入提问不会改变打卡记录。</p>'}</div>`;
  }
  function pick(b){
    const code=b.dataset.val,at=lib.selected.indexOf(code),inside=b.classList.contains('choice');
    if(at>=0)lib.selected.splice(at,1);
    else if(lib.selected.length<3)lib.selected.push(code);
    else {
      lib.warning='最多选 3 份，请先移除一份。';
      $('#pickMessage').textContent=lib.warning;
      return;
    }
    lib.warning='';basket();
    if(lib.type==='picked')rows(true);
    else{
      const old=$(`[data-book="${code}"]`);if(old)old.outerHTML=row(books[code]);
    }
    const focus=inside?$('.choice')||$(`[data-book="${code}"] .pick`):$(`[data-book="${code}"] .pick`);
    (focus||$('.pick')||$('#bookQuery'))?.focus({preventScroll:true});
  }
  function casePrompt(index){
    const [title,ids,q]=data.routes[index];
    return `围绕「${title}」，请使用分册 ${titles(ids.split(' '))} 来辅导我。\n${q}\n先让我预测，再给出一个最小例子，按步骤验证并引用来源。每次只提一个问题，等我回答后再继续。`;
  }
  function cases(){
    return `<div class="cases">${data.routes.map(([title,ids,q],k)=>`<article class="panel case">
      <div class="section-title"><span class="mono">${String(k+1).padStart(2,'0')} / ${data.routes.length}</span><span class="mono">${e(ids)}</span></div>
      <h2>${ids.split(' ').some(code=>books[code].ext)?'<span class="case-extra">拓展</span> ':''}${e(title)}</h2><p>${e(q)}</p>
      <div class="button-row">${btn('caseBooks',(lib.selected.length?'改选这 3 份':'选用这 3 份')+' '+i('arrow',16),'link',k)}${btn('copyCase',i('copy',16)+' 复制问题','btn small',k)}</div>
    </article>`).join('')}</div>`;
  }
  C.views.library=root=>{
    const isList=lib.tab==='catalog';
    root.classList.toggle('catalog',isList);
    root.innerHTML=`<div class="page-head"><div><h1>${isList?'分册目录':'跨科练习'}</h1>
      <p>${isList?'挑选至多 3 份分册，组合成一个问题。':'从一个问题出发，连接不同章节。'}</p></div>
      ${btn('libTab',isList?'跨科练习 '+i('arrow',16):i('back',16)+' 分册目录','btn',isList?'cases':'catalog')}</div>
      ${isList?`<div class="catalog-grid"><div class="book-main">
       <div class="filters">
        <label class="search">${i('search')}<input id="bookQuery" type="search" aria-label="搜索书名或编号" placeholder="搜索书名、编号或关键词" value="${e(lib.q)}"></label>
        <select class="field" id="bookSubject" aria-label="筛选分册学科">${options([['all','全部学科'],...data.subjects.map((x,k)=>[k,x])],lib.subject)}</select>
        <select class="field" id="bookType" aria-label="筛选分册类型">${options([['all','全部类型'],['正文','全部正文'],['todo','未学正文'],['read','已学正文'],['导读','导读'],['查阅','查阅'],['picked','已选提问']],lib.type)}</select>
       </div><div class="count-line"><span id="bookCount" role="status"></span>${btn('clearBooks','清除筛选','link','','id="resetBook" hidden')}</div>
       ${btn('jumpCart','跳到已选和复制','skip cart-skip')}
       <div id="bookList" aria-label="分册列表" role="region" tabindex="0"></div>
      </div><aside id="basket" aria-label="组合提问" tabindex="-1"></aside></div>`:cases()}`;
    if(isList){rows();basket()}
  };

  let focusRow=0;
  function focusBook(code){
    const marks=$$('.book-row .mark');
    const target=$(`[data-book="${code}"] .mark`)||marks[Math.min(focusRow,marks.length-1)]||$('#bookQuery');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
  }
  function mark(b){
    const id=lessons[b.code];
    focusRow=Math.max(0,$$('.book-row .mark').findIndex(el=>el.dataset.val===b.code));
    if(done(b)){C.undoLesson(id);return}
    const hidden=!C.active(days[id]);
    modal(`将 ${b.code} 标为已学？`,`<h3>${e(b.title)}</h3><p>同时会完成 ${D(id)} 并从今天起安排四轮复习。${hidden?'这节课属于拓展，切回完整路线后显示。':''}主线位置和提问选择保持不变。</p>`,
      btn('close','取消','btn','','autofocus')+btn('markConfirm','标为已学','btn primary',b.code));
  }
  function refreshList(){
    rows(true);C.common();
  }
  C.offerUndo=(id,record)=>{
    $('#toast').hidden=true;
    const el=document.createElement('div');
    $('#undoBar')?.remove();
    el.id='undoBar';el.setAttribute('role','status');
    el.innerHTML=`已撤销 ${D(id)} 打卡 <button class="link" type="button">恢复原记录</button> <button class="link" type="button" aria-label="关闭恢复提示">${i('cross')}</button>`;
    document.body.append(el);
    const back=()=>{
      el.remove();
      if(C.view==='library')focusBook(days[id].main);
      else $('#finish .finish-box button')?.focus();
    };
    $('button:last-child',el).onclick=back;
    $('button',el).onclick=()=>{
      if(!C.state.completed[id]){
        C.change(s=>{s.completed[id]=record});C.render({restore:true});toast('已恢复原打卡和复习记录');
      }else toast('这节课已有新记录，未覆盖');
      back();
    };
    $('button',el).focus({preventScroll:true});
    const clearLater=()=>setTimeout(()=>{if(!el.matches(':focus-within'))el.remove()},14000);
    el.addEventListener('focusout',clearLater);
    clearLater();
  };
  C.inputs.bookQuery=b=>{lib.q=b.value;rows()};
  Object.assign(C.changes,{
    bookType:b=>{lib.type=b.value;rows()},bookSubject:b=>{lib.subject=b.value;rows()}
  });
  Object.assign(C.actions,{
    copyPath:b=>copy(books[b.dataset.val].rootPath),copyId:b=>copy(b.dataset.val,'编号已复制'),
    findBook:b=>find(books[b.dataset.val]),
    libTab:b=>{lib.tab=b.dataset.val;C.render({top:true})},
    clearBooks:()=>{Object.assign(lib,{q:'',subject:'all',type:'all'});C.render({focus:'#bookQuery'})},
    pickBook:pick,
    jumpCart:()=>{($('#basket [data-do="copyBundle"]:enabled')||$('#basket')).focus()},
    copyBundle:()=>copy(prompt(),'提问已复制'),
    copyCase:b=>copy(casePrompt(+b.dataset.val),'问题已复制'),
    caseBooks:b=>{
      const ids=data.routes[+b.dataset.val][1].split(' ');
      Object.assign(lib,{q:'',subject:'all',type:'picked',tab:'catalog',warning:'',selected:ids});
      C.render({top:true});
    },
    markBook:b=>mark(books[b.dataset.val]),
    markConfirm:b=>{
      const id=lessons[b.dataset.val];
      if(!C.state.completed[id])C.change(s=>{s.completed[id]=C.completion()});
      close();refreshList();focusBook(b.dataset.val);toast(`${b.dataset.val} 已标为已学，已完成 ${D(id)}`);
    }
  });
})(window.Studio);
