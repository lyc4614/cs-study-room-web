(function (C) {
  'use strict';
  const {data,books,days,lessons,$,$$,e,i,D,btn,stats,courseMode,day,sequence,nearest,subject,progress,modal,close,toast,options}=C;
  const filter={q:'',type:'all',subject:'all',open:new Set(),heat:0};
  const classic=data.weekNames.map((name,index)=>({
    name:`第 ${index+1} 周 · ${name}`,desc:data.phases.find(([a,z])=>index+1>=a&&index+1<=z)?.[2],
    dayIds:data.days.filter(d=>d.w===index+1).map(d=>d.id)
  }));
  function groups(){
    return C.state.mode==='classic'?classic:data.smoothBlocks;
  }
  function matches(d,s){
    const q=filter.q.trim().toLowerCase(),type=filter.type;
    if(type==='miss'&&!s.missing.includes(d.id))return false;
    if(type==='todo'&&C.state.completed[d.id])return false;
    if(type==='done'&&!C.state.completed[d.id])return false;
    if(type==='due'&&!s.due.some(r=>r.id===d.id))return false;
    if(type==='note'&&!C.state.notes[d.id])return false;
    if(filter.subject!=='all'&&!d.ids.some(c=>books[c]?.b===+filter.subject))return false;
    if(!q)return true;
    if(/^d\d{1,3}$/.test(q))return +q.slice(1)===d.id;
    if(/^\d{1,3}$/.test(q))return +q===d.id;
    if(/^第\s*\d+\s*节$/.test(q))return s.seq[parseInt(q.slice(1))-1]===d.id;
    const text=[D(d.id),d.title,d.task,d.check,d.weekTitle,d.kind,...d.ids.flatMap(c=>[c,books[c]?.book,books[c]?.title,books[c]?.keys])].join(' ').toLowerCase();
    return q.split(/\s+/).every(word=>text.includes(word));
  }
  function lessonRow(id,s){
    const d=day(id),done=!!C.state.completed[id],at=s.seq.indexOf(id);
    const kind=s.n===id?'原课表书签':done?'已完成':at<s.index?'漏课':d.core===null?'拓展':'';
    return btn(s.n===id?'go':s.missing.includes(id)?'gap':'preview',
      `<span class="lesson-no"><b class="mono">${D(id)}</b><small>第 ${at+1} 节</small></span>
       <span class="row-name">${e(d.title)}<small>${e(subject(d))} · ${e(d.kind)} · ${d.min} 分钟</small></span>
       <span class="tag ${kind==='漏课'?'amber':''}">${done?i('tick',15):''}${kind}</span>${i('right',17)}`,
      `lesson-row${s.n===id?' current':''}`,s.n===id?'today':id,`data-lesson-id="${id}"`);
  }
  function results(s){
    const list=s.seq.filter(id=>matches(day(id),s));
    const grouped=!filter.q.trim()&&filter.type==='all'&&filter.subject==='all';
    const count=$('#planCount');
    count.textContent=grouped?`共 ${list.length} 节 · 点击课名预览，原课表书签位置不变`:`找到 ${list.length} 节`;
    let html='';
    if(!list.length){
      const msg=C.state.hideExt?'拓展课已隐藏。可在原课表设置中选择完整内容。':'试试课号 D017、分册 DS03 或关键词「链表」。';
      html=`<div class="empty"><h3>没有找到符合条件的课</h3><p>${msg}</p>${btn('resetPlan','清除筛选')}${C.state.hideExt?btn('routeSettings','原课表设置','btn tint'):''}</div>`;
    }else if(!grouped){
      html=`<div class="lesson-list">${list.map(id=>lessonRow(id,s)).join('')}</div>`;
    }else html=groups().map((g,k)=>{
      const ids=g.dayIds.filter(id=>list.includes(id));if(!ids.length)return '';
      const current=ids.includes(s.n),done=ids.filter(id=>C.state.completed[id]).length;
      const title=g.name.replace(/^(?:模块\s*\d+|第\s*\d+\s*周)\s*·\s*/,'');
      return `<details class="module" id="module${k}" ${filter.open.has(k)||current?'open':''}>
        <summary><span class="order">${String(k+1).padStart(2,'0')}</span>
          <span class="module-title">${e(title)}${current?'<small>原课表书签所在</small>':''}</span>
          <span class="mono">${done} / ${ids.length}</span>${i('down',18)}</summary>
        <p class="module-desc">${e(g.desc||'')}</p>
        ${ids.map(id=>lessonRow(id,s)).join('')}</details>`;
    }).join('');
    $('#planResults').innerHTML=html;
    $$('.module').forEach(el=>el.addEventListener('toggle',()=>{
      if(!el.isConnected)return;
      const k=+el.id.slice(6);el.open?filter.open.add(k):filter.open.delete(k);
    }));
    $('#resetFilters').hidden=grouped;
  }
  function heat(s){
    const n=s.seq.includes(filter.heat)?filter.heat:s.n;
    return `<details class="panel heat" id="heatOpen"><summary>全程进度图 ${i('down')}</summary>
      <p class="fine">深色为已完成，描边为原课表书签。用方向键移动，回车查看。</p>
      <div class="heat-grid" role="group" aria-label="课节进度图">${s.seq.map(id=>{
        const done=!!C.state.completed[id],title=`${D(id)} ${day(id).title} · ${done?'已完成':'未完成'}${s.n===id?' · 原课表书签':''}`;
        return btn('preview',done?i('tick',12):'',`cell${done?' passed':''}${s.n===id?' anchor':''}`,id,
          `tabindex="${n===id?'0':'-1'}" data-bind="heat" aria-label="${e(title)}" title="${e(title)}"`);
      }).join('')}</div><div id="heatFocus" class="fine">${D(n)} · ${e(day(n).title)}</div></details>`;
  }
  C.keyHandlers.heat=(el,event)=>{
    const children=$$('.cell'),at=children.indexOf(el);
    const cols=getComputedStyle(el.parentElement).gridTemplateColumns.split(' ').length;
    const target={ArrowUp:at-cols,ArrowDown:at+cols,ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:children.length-1}[event.key];
    if(target===undefined)return;
    event.preventDefault();
    const next=children[Math.max(0,Math.min(target,children.length-1))];
    el.tabIndex=-1;next.tabIndex=0;next.focus();
  };
  document.addEventListener('focusin',ev=>{
    const el=ev.target;if(el.dataset.bind!=='heat')return;
    filter.heat=+el.dataset.val;
    for(const b of $$('.cell[tabindex="0"]'))if(el!==b)b.tabIndex=-1;
    el.tabIndex=0;$('#heatFocus').textContent=el.title;
  });
  function totals(s){
    const total=s.seq.filter(id=>days[id].main).length,read=s.done.filter(id=>days[id].main).length;
    return `<section class="panel">
      <div class="section-title"><h2>学习进度</h2><span class="mono">${Math.round(100*s.done.length/s.seq.length)}%</span></div>
      ${progress(s.done.length,s.seq.length)}<div class="stat-line"><span>完成课节</span><b>${s.done.length} / ${s.seq.length}</b></div>
      <div class="stat-line"><span>已学正文</span><b>${read} / ${total}</b></div>
      <div class="stat-line"><span>连续学习</span><b>${s.streak} 天</b></div>
      <p class="fine">课节和正文按原课表范围统计。连续学习计入所有打卡与复习日。</p>
      <details id="subjectStats"><summary>分学科看正文进度</summary>
        ${data.subjects.map((name,index)=>{
          const ids=s.seq.filter(id=>books[days[id].main]?.b===index);
          return `<div class="stat-line"><span>${e(name)}</span><b>${ids.filter(id=>C.state.completed[id]).length} / ${ids.length}</b></div>`;
        }).join('')}</details>
      </section>`;
  }
  C.views.plan=root=>{
    const s=stats(),d=day(s.n);
    root.innerHTML=`<div class="page-head"><div><h1>专题课表</h1><p>${courseMode()} · 顺序与隐藏设置只影响原课表，打卡与 5.0 共用。${btn('go','返回学习路线','link','path')}</p></div>
      ${btn('routeSettings','原课表设置 '+i('down',16),'btn')}</div>
      <div class="study-grid plan-grid"><article>
      <section class="resume"><div><b>原课表书签位置 · ${D(s.n)}</b><span>${e(d.title)}</span></div>
      ${btn('go',`继续第 ${s.index+1} 节 ${i('arrow',16)}`,'btn primary','today')}</section>
      ${s.missing.length?`<div class="gap-line">${btn('gap',`补学 ${D(s.missing[0])} ${i('arrow',16)}`,'link',s.missing[0])}${btn('showGaps',`查看 ${s.missing.length} 节漏课`,'link subtle')}</div>`:''}
      <div class="filters">
        <label class="search">${i('search')}<input type="search" id="planQuery" aria-label="搜索课名、课号或分册" placeholder="课名、课号或分册" value="${e(filter.q)}"></label>
        <select id="planSubject" class="field" aria-label="筛选课程学科">${options([['all','全部学科'],...data.subjects.map((n,k)=>[k,n])],filter.subject)}</select>
        <select id="planType" class="field" aria-label="筛选课程状态">${options([['all','全部课节'],['todo','未完成'],['done','已完成'],['miss','漏课'],['due','到期复习'],['note','有笔记']],filter.type)}</select></div>
      <div class="count-line"><span id="planCount" role="status"></span>${btn('resetPlan','清除筛选','link','','id="resetFilters" hidden')}</div>
      <div id="planResults"></div></article><aside class="study-rail">${totals(s)}${heat(s)}
      <section class="panel"><h2>如何调整原课表？</h2><p class="fine">初学可选循序学习，先打好编程基础，再按学科深入。想按原周计划交替练数学，选原版 44 周。</p>${btn('routeSettings','调整顺序和内容 '+i('arrow',16),'link')}</section></aside></div>`;
    results(s);
  };

  function routeSettings(){
    const s=C.state;
    modal('原课表设置',`<fieldset class="choices"><legend>学习顺序</legend>
      ${[['smooth','循序学习','零基础起步，连续学习同一学科，实作和复盘跟在相关主课之后。'],['classic','原版 44 周','保留原周次，交替学习 408 和数学一，课号按顺序递增。']].map(([value,name,desc])=>`<label><input type="radio" name="route" data-bind="routeDraft" value="${value}" ${value===s.mode?'checked':''}><span>${name}<small>${desc}</small></span></label>`).join('')}</fieldset>
      <fieldset class="choices"><legend>学习范围</legend>
      <label><input type="radio" name="scope" data-bind="routeDraft" value="all" ${!s.hideExt?'checked':''}><span>完整内容<small>保留所有主课、拓展和综合练习。</small></span></label>
      <label><input type="radio" name="scope" data-bind="routeDraft" value="core" ${s.hideExt?'checked':''}><span>只学核心<small>略过纯拓展课，部分练习换用核心题。已学、复习记录和笔记保留，切回完整内容可见。</small></span></label></fieldset>
      <div id="routeInfo" class="callout" role="status"></div>`,
      btn('close','取消')+btn('saveRoute','应用设置','btn primary'));
    draft();
  }
  function draft(){
    const mode=$('input[name=route]:checked').value,hideExt=$('input[name=scope]:checked').value==='core';
    const s={...C.state,mode,hideExt},seq=sequence(s),n=nearest(s);
    $('#routeInfo').textContent=(s.n===n?'保留原课表书签 '+D(n):`${D(s.n)} 不在新路线内，原课表书签将移到 ${D(n)}`)+` · 第 ${seq.indexOf(n)+1} 节，共 ${seq.length} 节。`;
    return {mode,hideExt,n};
  }
  function reset(type='all'){
    Object.assign(filter,{q:'',type,subject:'all'});$('#planSubject').value='all';$('#planType').value=type;$('#planQuery').value='';
    results(stats());
  }
  C.inputs.planQuery=el=>{filter.q=el.value;results(stats())};
  Object.assign(C.changes,{
    planType:el=>{filter.type=el.value;results(stats())},
    planSubject:el=>{filter.subject=el.value;results(stats())},
    routeDraft:draft
  });
  Object.assign(C.actions,{
    showGaps:()=>reset('miss'),resetPlan:()=>reset(),routeSettings,
    saveRoute:()=>{
      const update=draft();C.change(s=>Object.assign(s,update));
      filter.open.clear();filter.heat=0;close();C.render({top:true});toast(`已应用${courseMode()}，原课表书签 ${D(update.n)}`);
    }
  });
})(window.Studio);
