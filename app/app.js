(function (window) {
  'use strict';
  const C=window.Studio,{store,$,$$,e,i,D,btn,today,stats,active,days,nearest,error,close}=C;
  const nav={home:['今日学习','今天'],path:['学习路线','路线'],practice:['编程实践','编程'],labs:['实验室','实验'],videos:['资料库','资料']};
  const views={home:'今日学习',path:'学习路线',unit:'课程',practice:'编程实践',videos:'视频导学',today:'专题学习',plan:'专题课表',library:'分册目录',labs:'实验室',settings:'同步与备份'};
  const roles=['lesson','gap','preview','review'];
  let snapshot=JSON.stringify(C.state),writing=0,dirty=false,lastDate=today();
  C.generation=store.status().generation;
  const replaced=()=>C.generation!==store.status().generation;
  function theme(){
    const dark=C.state.theme==='dark';
    document.documentElement.dataset.theme=dark?'dark':'light';
    const el=$('#theme');
    el.title=dark?'切换浅色':'切换深色';el.setAttribute('aria-label',el.title);
    el.innerHTML=i(dark?'sun':'moon',20);
  }
  function shell(){
    $('#site').innerHTML=`<div class="wrap mast"><button class="wordmark" data-do="go" data-val="home" aria-label="CS 自习室 5.0，回到今日学习"><img src="app/icon.svg" alt="" width="38" height="38"><span>自习室</span><small>5.0</small></button>
      <nav aria-label="工作台">${Object.entries(nav).map(([id,[label,short]])=>btn('go','<span class="nav-wide">'+label+'</span><span class="nav-mini">'+short+'</span>'+(id==='home'?'<span id="dueBadge" hidden></span>':''),'nav-link',id,`data-nav="${id}"`)).join('')}</nav>
      <div class="tools">${btn('timer',i('clock',19)+'<span id="timerChip">专注</span>','tool timer-btn','','aria-label="专注计时器" id="timerButton"')}
      ${btn('theme','','icon-btn','','id="theme"')}
      ${btn('go','<span class="dot"></span><span id="statusLine"></span>','tool sync-btn','settings','id="syncBtn" data-nav="settings" title="同步与备份"')}</div></div>`;
    $('#footer').innerHTML=`<div class="wrap foot"><span>CS 自习室 <span class="mono">5.0</span>　·　计算机与数学</span><div>${btn('help','使用指南','link')}${btn('go','同步与备份','link','settings')}</div></div>`;
    theme();C.tickTimer();
  }
  let dismissed=0;
  function status(){
    const st=store.status(), label=$('#statusLine');if(!label)return;
    const browser=st.local==='ok';
    let text=st.service==='file'?'本机记录':st.remote==='syncing'?'同步中':st.remote==='offline'?'离线待同步':st.remote==='error'?'同步异常':st.pending?'待同步':st.remote==='online'?(st.service==='local'?'本机已存':'已同步'):'连接中';
    if(!browser)text=st.unsafe?'未保存':'本机异常';
    if(st.conflicts)text=`${st.conflicts} 处冲突`;
    label.textContent=text;
    const b=$('#syncBtn');
    b.setAttribute('aria-label',`同步与备份，${text}`);
    b.dataset.kind=st.unsafe?'error':st.conflicts||!browser||['offline','error'].includes(st.remote)?'warn':st.remote==='syncing'||st.pending?'busy':'ok';
    const message=st.unsafe?`<div class="alert danger" role="alert">${i('alert')}<strong>新稿仅在当前页，关闭会丢失。</strong>${btn('export','导出备份','btn small')}${btn('sync','重试','btn small')}</div>`:
      !browser?`<div class="alert">${i('alert')}本机保存异常，请检查浏览器存储。${btn('export','另存备份','link')}</div>`:'';
    const conflict=st.conflicts&&C.view!=='settings'?`<div class="alert">保留了 ${st.conflicts} 处不同版本。${btn('conflicts','对比版本','link')}</div>`:'';
    const recovered=st.recovered&&C.view!=='settings'&&dismissed!==st.recovered?`<div class="alert">有 ${st.recovered} 份离线稿留在本机。${btn('history','查看历史','link')}${btn('dismiss',i('cross'),'icon-btn',st.recovered,'aria-label="收起提示"')}</div>`:'';
    const oldDraft=replaced()&&$('#note');
    const incoming=replaced()?`<div class="alert replaced" role="alert">其他设备已替换进度，当前页已暂停编辑。${oldDraft?.value?btn('saveOld','另存旧稿','btn small'):''}${btn('reloadView','查看新进度','link')}</div>`:
      dirty?`<div class="alert">其他位置有更新，当前输入已保留。${btn('reloadView','查看更新','link')}</div>`:'';
    const html=message+conflict+recovered+incoming;
    if($('#alerts')._value!==html){$('#alerts').innerHTML=html;$('#alerts')._value=html}
    C.refreshStatus?.(st);
    if(oldDraft){
      oldDraft.readOnly=true;
      $('#noteStatus').textContent='进度已替换，旧稿只读';
    }
  }
  function common(){
    theme();status();
    const due=C.due5().length;
    $('#dueBadge').hidden=!due;
    $('#dueBadge').textContent=due||'';
    $('#dueBadge').setAttribute('aria-label',`${due} 项到期复习`);
    for(const el of $$('[data-nav]')){
      if(el.dataset.nav===({unit:'path',library:'videos',today:C.role==='lesson'?'path':'videos',plan:'videos'}[C.view]||C.view))el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    }
    document.title=(C.view==='today'?C.current.title:C.view==='unit'?C.academyUnit(C.target).title:views[C.view])+' · CS 自习室 5.0';
  }

  function render({top=false,focus='',restore=false}={}){
    const saved=restore?{y:scrollY,id:document.activeElement?.id,details:$$('#main details[id][open]').map(el=>el.id),books:$('#bookList')?.scrollTop}:null;
    dirty=false;snapshot=JSON.stringify(C.state);C.generation=store.status().generation;
    if(C.role!=='main'&&C.role!=='lesson'&&!active(days[C.target])){C.role='main';C.target=0;setPath('today',0,true)}
    document.body.dataset.view=C.view;
    $('#main').className='wrap '+C.view+'-page';
    C.refreshPractice=null;
    C.views[C.view]($('#main'));
    C.frameExtras();
    common();C.tickTimer();
    if(saved){
      for(const id of saved.details){const el=document.getElementById(id);if(el?.tagName==='DETAILS')el.open=true}
      if(saved.id)document.getElementById(saved.id)?.focus({preventScroll:true});
      if($('#bookList')&&saved.books)$('#bookList').scrollTop=saved.books;
      window.scrollTo(0,saved.y);
    }
    if(top){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
    if(focus)$(focus)?.focus({preventScroll:true});
  }
  function rememberPosition(){
    try{history.replaceState({...history.state,y:window.scrollY,books:$('#bookList')?.scrollTop},'')}catch{}
  }
  function setPath(page,id,replace=false){
    const hash='#'+page+(id||page==='practice'?'/'+id:'');
    if(hash===location.hash&&!replace)return;
    try{history[replace?'replaceState':'pushState']({},'',hash)}catch{location.hash=hash}
  }
  function go(page,id=0,options={}){
    if(!Object.hasOwn(views,page)&&!roles.includes(page))page='home';
    if(roles.includes(page)&&(!days[id]||(page!=='lesson'&&!active(days[id]))))page='today';
    if(page==='unit')id=C.academyUnit(+id)?.id||1;
    else if(page==='practice')id=id==='free'?0:(window.CS_PRACTICE.list.find(p=>p.id===+id)?.id||C.nextPractice().id);
    else if(!days[id]||(!roles.includes(page)&&page!=='labs'))id=0;
    if($('#modal').open)close();
    $('#undoBar')?.remove();
    $('#toast').hidden=true;
    if(!options.pop){rememberPosition();setPath(page,id,options.replace)}
    if(!options.pop&&(options.origin||options.returnKey))try{history.replaceState({...history.state,academyOrigin:options.origin,returnKey:options.returnKey},'')}catch{}
    C.role=roles.includes(page)?page:'main';C.view=C.role==='main'?page:'today';C.target=+id;
    const saved=history.state;
    render({top:true,focus:options.focus});
    if(options.pop){
      window.scrollTo(0,saved?.y||0);
      if($('#bookList'))$('#bookList').scrollTop=saved?.books||0;
    }
  }
  function fromHash(){
    const [page,id]=location.hash.slice(1).split('/');
    if(page==='main'){go('home',0,{pop:true});$('#main').focus();return}
    go(page||'home',page==='practice'&&id==='0'?'free':Number(id),{pop:true});
  }
  function write(fn){
    writing++;
    try{return fn()}finally{writing--;snapshot=JSON.stringify(C.state);status()}
  }
  const change=fn=>write(()=>store.change(fn));
  Object.assign(C,{render,go,write,change,common,status});
  C.views.labs=root=>{
    const shortcut=C.target&&window.CS_LABS.forDay(C.target);
    root.innerHTML=`<div class="page-head"><div><h1>交互实验室</h1><p>改一个条件，先预测，再运行。</p></div>
      ${C.target?btn('returnStudy',i('back')+`回到 ${D(C.target)}`,'btn',C.target):btn('go',i('back')+' 今日学习','btn','home')}</div><div id="labHost"></div>`;
    window.CS_LABS.render($('#labHost'),shortcut||undefined);
  };
  Object.assign(C.actions,{
    go:b=>go(b.dataset.val),
    skip:()=>{window.scrollTo(0,0);$('#main').focus({preventScroll:true})},
    theme:()=>{change(s=>{s.theme=s.theme==='dark'?'light':'dark'});theme()},
    dismiss:b=>{dismissed=+b.dataset.val;status()},
    reloadView:()=>{if($('#modal').open)close();render({restore:true})},
    saveOld:()=>C.download(D(+$('#note').dataset.id)+'-替换前笔记.txt',$('#note').value,'text/plain'),
    returnStudy:b=>{
      const id=+b.dataset.val;
      if(C.labSource===id&&history.length>1&&history.state?.fromLesson){history.back();return}
      go(history.state?.fromLesson==='lesson'?'lesson':id===nearest()?'today':'preview',id);
    },
    openLab:b=>{
      const id=+b.dataset.val;
      const fromLesson=C.role;C.labSource=id;go('labs',id);
      try{history.replaceState({...history.state,fromLesson},'')}catch{}
    }
  });
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-do]');
    if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
    const action=C.actions[b.dataset.do];if(!action)return;
    event.preventDefault();
    if(replaced()&&!['saveOld','reloadView','close','export','sync','go','history','saveHistory','saveMerged','copyMerged'].includes(b.dataset.do)){
      if($('#modal').open&&$('#mergedNote')){C.preserveMerge('其他设备已替换进度，无法直接提交旧版本。');return}
      if($('#modal').open)close();
      status();$('#alerts').scrollIntoView({block:'start'});return;
    }
    try{Promise.resolve(action(b,event)).catch(error)}catch(err){error(err)}
  });
  for(const [name,map] of [['input',C.inputs],['change',C.changes],['keydown',C.keyHandlers]]){
    document.addEventListener(name,event=>{
      const fn=map[event.target.dataset.bind||event.target.id];if(!fn)return;
      try{Promise.resolve(fn(event.target,event)).catch(error)}catch(err){error(err)}
    });
  }
  $('#modal').addEventListener('click',ev=>{
    if(ev.target!=$('#modal'))return;
    const rect=ev.target.getBoundingClientRect();
    if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)close();
  });
  const editing=()=>document.activeElement?.matches('textarea,input,select,[contenteditable=true]');
  document.addEventListener('focusout',()=>{
    if(dirty)setTimeout(()=>{
      if(dirty&&!replaced()&&!editing()&&!$('#modal').open&&!['labs','practice'].includes(C.view))render({restore:true});
    },300);
  });
  history.scrollRestoration='manual';
  window.addEventListener('popstate',fromHash);
  shell();fromHash();
  store.subscribe(state=>{
    const next=JSON.stringify(state);
    if(!writing&&(next!==snapshot||replaced())){
      snapshot=next;
      if(replaced())$('#undoBar')?.remove();
      if(['labs','practice'].includes(C.view)&&!replaced()){
        if(C.view==='practice')C.refreshPractice?.(Object.keys(state.passed).map(Number));
        common();return
      }
      if(editing()||$('#modal').open||dirty&&replaced()){dirty=true;common();return}
      render({restore:true});
    }else status();
  });
  function updateDate(){
    if(lastDate!==today()){
      lastDate=today();
      if(C.view==='today')C.refreshDate();
      else if(!['labs','practice'].includes(C.view)&&!editing()&&!$('#modal').open)render({restore:true});
      common();
    }
    C.tickTimer();
  }
  setInterval(updateDate,1000);
  window.addEventListener('pageshow',updateDate);
  window.addEventListener('focus',updateDate);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDate()});
})(window);
