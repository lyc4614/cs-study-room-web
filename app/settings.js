(function (C) {
  'use strict';
  const {data,store,days,$,$$,e,i,D,btn,day,stats,fmt,today,options,modal,close,toast,copy,download}=C;
  const formats={file:'浏览器存档',local:'本机数据库',private:'私人服务器'};
  const remotes={local:'未连接服务器',online:'连接正常',offline:'离线',syncing:'同步中',error:'连接失败'};
  const kinds={'recent':'历史版本','daily':'每日快照','before-restore':'替换前','before-merge':'合并前','restore':'替换后','offline':'本机离线稿','merge':'合并后'};
  const blurb={
    file:'进度保存在这个浏览器中。移动文件、更换浏览器或清理网站数据前，请导出 JSON 备份。',
    local:'进度写入本机数据库。当前地址仅限这台电脑，其他设备不能通过这个地址同步。',
    private:'在手机和电脑登录同一私人地址，即可同步进度。离线修改会在连接恢复后尝试提交。'
  };
  const titleFor=id=>C.isUnit(id)?C.academyUnit(+id-C.bounds.unitBase).title:day(id).title;
  function latest(){
    const s=C.state;
    return Object.keys(s.notes).filter(id=>s.notes[id]).sort((a,b)=>(s.noteTimes[b]||'').localeCompare(s.noteTimes[a]||'')||a-b);
  }
  function noteList(ids){
    const s=C.state;
    return ids.map(id=>`<div class="saved-note"><div class="section-title"><b>${D(id)} · ${e(titleFor(id))}</b><small>${s.noteTimes[id]?fmt(s.noteTimes[id]):'时间未知'}</small></div>
      <p>${e(s.notes[id].slice(0,120))}${s.notes[id].length>120?'…':''}</p>
      <div class="button-row">${btn('noteLesson','回到此课 '+i('arrow',16),'link',id)}
      ${btn('readNote','看全文','link subtle',id)}</div></div>`).join('')||'<p class="fine">在今日学习中写下笔记后，可以从这里回看。</p>';
  }
  function openNotes(){
    modal('我的笔记',`<label class="search">${i('search')}<input type="search" id="noteQuery" aria-label="搜索笔记" placeholder="搜索课名、编号或正文"></label>
      <div id="savedNotes">${noteList(latest())}</div>`,btn('exportMd',i('save',16)+' 导出学习记录','btn primary'),'wide');
  }
  C.inputs.noteQuery=field=>{
    const q=field.value.trim().toLowerCase();
    const matches=latest().filter(id=>[D(id),C.state.notes[id],titleFor(id),days[id]?.title,days[id]?.core?.title].join(' ').toLowerCase().includes(q));
    $('#savedNotes').innerHTML=matches.length?noteList(matches):'<p class="fine">没有匹配的笔记。</p>';
  };
  function summary(){
    const s=C.state,t=stats();
    return `# CS 自习室 · 学习记录\n\n${today()}　${C.program5()}　原专题课表 ${C.courseMode()}　位置 ${D(t.n)} ${day(t.n).title}\n\n专题课表已完成 ${t.done.length} / ${t.seq.length} 节。\n\n${C.academySummary()}\n\n当前共有 ${C.due5().length} 项到期复习。\n\n`+
      `## 近期复习\n\n${C.reviewList5().slice(0,12).map(r=>`- ${r.planned} ${D(r.id)} ${titleFor(r.id)}`).join('\n')||'暂无'}\n\n`+
      `## 我的笔记\n\n${latest().map(id=>`### ${D(id)} ${titleFor(id)}\n\n${s.notes[id]}\n`).join('\n')||'暂无'}\n\n`+
      `## 已完成的课程\n\n${Object.entries(s.completed).map(([id,rec])=>`- ${rec.date||'日期未知'} ${D(id)} ${titleFor(id)}`).join('\n')||'暂无'}`;
  }
  function formatValue(value,path=''){
    if(value===null)return '（无记录）';
    if(path==='program')return ({rebuild:'系统重修',quick:'快速入门',exam:'备考强化'})[value]||value;
    if(path==='mode')return value==='smooth'?'循序学习':'原版 44 周';
    if(path==='theme')return value==='dark'?'深色':'浅色';
    if(path==='n')return D(value);
    if(path==='hideExt')return value?'是':'否';
    if(typeof value==='object')return JSON.stringify(value,null,2);
    if(value==='')return path.startsWith('completed/')?'已完成，日期未知':'（空）';
    return value;
  }
  function update(el,html){
    if(el&&el._html!==html){el.innerHTML=html;el._html=html}
  }
  C.refreshStatus=st=>{
    const msg=st.unsafe?'仅在当前页，请导出':st.local==='error'?(st.remote==='online'&&!st.pending?'数据库已存，本机异常':'本机保存异常'):st.conflicts?'有版本待对比':st.service==='file'?'本机自动保存':st.pending?'本机已存，待同步':'本机已保存';
    const note=$('#noteStatus');
    if(note){note.textContent=msg;note.classList.toggle('bad',st.unsafe)}
    const box=$('#syncInfo');if(!box)return;
    update(box,`<div class="stat-line"><span>浏览器</span><b>${st.local==='ok'?'可用':'异常'}</b></div>
      ${st.lastLocal?'<div class="stat-line"><span>最近本机保存</span><b>'+fmt(st.lastLocal)+'</b></div>':''}
      ${st.localError?`<p class="bad">${e(st.localError)}</p>`:''}
      ${st.service!=='file'?`<div class="stat-line"><span>数据库</span><b>${remotes[st.remote]||'连接中'}${st.pending?' · 待提交':''}</b></div>
      <div class="stat-line"><span>最近同步</span><b>${fmt(st.lastSync)}</b></div>
      <div class="stat-line"><span>修订号</span><b class="mono">${st.revision}</b></div>`:''}
      ${st.remoteError?`<p class="bad">${e(st.remoteError)}</p>`:''}
      ${st.unsafe?'<p class="bad">新稿仅在当前页，请先另存备份。</p>':''}
      ${st.conflicts?`<div class="callout">${btn('conflicts',`对比 ${st.conflicts} 处笔记版本 ${i('arrow',16)}`,'link')}</div>`:''}
      ${st.recovered?`<p class="fine">已保留 ${st.recovered} 份本机离线稿。可从历史记录查看。</p>`:''}`);
  };
  C.views.settings=root=>{
    const st=store.status(),s=C.state,t=stats();
    root.innerHTML=`<div class="page-head"><div><h1>同步与备份</h1><p>进度、复习、笔记和学习偏好</p></div>${btn('help','使用指南','btn')}</div>
      <div class="settings-grid">
      <div class="stack">
        <section class="panel"><div class="section-title"><h2>${formats[st.service]}</h2>${i('cloud',22)}</div>
          <p>${blurb[st.service]}</p><div id="syncInfo"></div>
          <div class="button-row">${btn('sync',i('refresh',16)+(st.service==='file'?'检查本机保存':'立即同步'),'btn tint')}${btn('history','历史记录 '+i('right',15),'link')}</div>
        </section>
        <section class="panel"><h2>备份与迁移</h2>
          <p>JSON 可恢复全部进度和待对比笔记，不包含教材。可以导入旧版记录，先看差异再决定合并或替换。</p>
          <input id="importFile" type="file" accept=".json,application/json" hidden>
          <div class="button-row">${btn('export',i('save',16)+'导出 JSON','btn primary')}${btn('import','导入或恢复','btn')}</div>
          <p class="fine">JSON 包含双线自评、练习通关、笔记和复习记录。编程草稿仅存当前浏览器，换设备前请下载源码。${C.availability()}。</p>
        </section>
        <section class="panel"><h2>专题课表的学习节奏</h2><p>选择计划起始日后，专题学习页会按每天一节显示进度差。复习按实际打卡日安排。</p>
          <div class="button-row"><input type="date" class="field" id="startDate" aria-label="计划起始日" value="${e(s.start)}" min="2000-01-01" max="2099-12-31">
          ${btn('saveStart','保存日期','btn')}${btn('clearStart','清除','link')}</div>
          ${t.undated.length?btn('undated',`为 ${t.undated.length} 节补记日期`,'link'):''}</section>
      </div>
      <aside class="stack">
        <section class="panel"><div class="section-title"><h2>最近的笔记</h2>${btn('openNotes',`全部 ${latest().length} 篇`,'link')}</div>
          ${noteList(latest().slice(0,3))}</section>
        <section class="panel"><h2>整理学习记录</h2><p>将当前路线、后续复习、笔记和已完成的课程整理成 Markdown，供自己回顾或按需导入 NotebookLM。</p>
          <div class="button-row">${btn('exportMd',i('save',16)+'下载 Markdown','btn')}${btn('copyMd',i('copy',16)+'复制','link')}</div>
          <p class="fine">Markdown 只供阅读。换设备或恢复进度请使用 JSON。</p></section>
      </aside></div>`;
  };

  let plan,sourceLabel,operation=0,activeConflict,saving=false;
  function versions(){
    const list=store.conflicts();
    if(!list.length){close();toast('没有待对比的笔记');return}
    modal('笔记版本',`<p>同一节课收到不同修改。选择或合并之前，两份原文都会保留在 JSON 备份里。</p>
      ${list.map((item,k)=>btn('compare',`<span>${e(item.label)}<small> ${fmt(item.date)}</small></span>${i('right')}`,'review-link',item.id)).join('')}`,
      btn('export','先导出 JSON')+btn('close','稍后处理'));
  }
  function compare(id){
    const item=store.conflicts().find(x=>x.id===id);
    if(!item){versions();return}
    activeConflict=id;
    modal(item.label+' · 对比版本',`<p class="fine">保留单个版本会取代另一份。也可以编辑下面的合并稿，一次保留两份内容。</p>
      <div class="compare">${['local','remote'].map((key,k)=>`<section><h3>${k?'另一版':'当前版'}</h3><small>${fmt(item[key+'Date'])}</small>
        <pre>${e(formatValue(item[key]))}</pre>${btn('resolve',item[key]===null?'按此版删除笔记':'只留这版','btn small',key)}</section>`).join('')}</div>
      <label for="mergedNote">合并稿</label><textarea id="mergedNote" rows="6"></textarea>`,
      btn('conflicts','返回列表')+btn('resolve','保存合并稿','btn primary','combined'),'wide');
    $('#mergedNote').value=[item.local,item.remote].filter(x=>x!==null).join('\n\n');
  }
  C.preserveMerge=message=>{
    const draft=$('#mergedNote').value;
    modal('笔记版本已改变',`<p role="alert">${e(message)} 你的合并稿仍在下方，可以复制或另存。</p>
      <textarea id="mergedNote" rows="8" aria-label="原合并稿"></textarea>`,
      btn('saveMerged','另存合并稿')+btn('copyMerged','复制合并稿','btn primary'));
    $('#mergedNote').value=draft;
  };
  function resolve(choice){
    const selected=choice==='combined'?{value:$('#mergedNote').value}:choice;
    if(choice==='combined'&&!selected.value.trim()){$('#mergedNote').focus();return}
    try{C.write(()=>store.resolve(activeConflict,selected))}
    catch(err){
      C.preserveMerge(err.message);
      return;
    }
    close();C.render({restore:true});
    if(store.conflicts().length)versions();else toast('已处理笔记版本');
  }
  const versionRow=r=>`<div class="version-row"><div><b>${e(kinds[r.kind]||'进度快照')}</b><small>${fmt(r.date)} · 修订 ${e(r.revision)}</small></div><div class="button-row">${btn('loadHistory','预览','btn small',r.id)}${btn('saveHistory',i('save',17),'icon-btn',r.id,'aria-label="下载这份历史记录"')}</div></div>`;
  async function historyView(){
    const key=++operation;
    modal('历史记录','<p id="loading" role="status">正在读取历史记录…</p>');
    const list=await store.history();if(!$('#loading')||!$('#modal').open||operation!==key)return;
    const local=store.status().service==='file';
    modal('历史记录',`<p class="fine">${local?'本机保留导入或替换前的记录。':'服务端保留最近 60 版、90 个有写入的日期快照（北京时间），以及合并和替换前各 30 份快照。'}
      可先下载或预览，确认才会更改进度。</p>
      ${!local&&store.status().remote!=='online'?'<p class="callout">暂时只能读取本机历史。</p>':''}
      ${list.length?list.map(versionRow).join(''):'<p>暂时没有历史记录。</p>'}`,btn('close','关闭'));
  }
  function showPreview(action='merge'){
    const replacing=action==='restore',list=replacing?plan.changes:plan.mergeChanges;
    const add=list.filter(x=>x.type==='add').length,remove=list.filter(x=>x.type==='remove').length;
    const metrics=`新增 ${add} 项 · 更新 ${list.length-add-remove} 项 · 移除 ${remove} 项`;
    modal('核对备份',`<p class="fine">${e(sourceLabel)} · ${Object.keys(plan.state.notes).length} 篇笔记 · ${Object.keys(plan.state.completed).length} 节已完成</p>
      <div class="button-row">${btn('importMode','合并记录','btn'+(!replacing?' tint':''),'merge',`aria-pressed="${!replacing}"`)}
      ${btn('importMode','恢复并替换','btn'+(replacing?' tint':''),'restore',`aria-pressed="${replacing}"`)}</div>
      <p>${replacing?'使用备份完整替换当前进度，备份中没有的记录也会移除。替换前将保留快照。':'补入缺失记录。已有进度时保留当前主线与设置，同一笔记内容不同时保留两个版本。'}</p>
      ${plan.warnings.map(w=>`<p class="callout">${e(w)}</p>`).join('')}
      ${!replacing&&plan.otherCycles?.length?`<p class="callout">${plan.otherCycles.map(D).join('、')} 的打卡批次不同，将保留当前复习安排。旧批次复习仍在原备份中。</p>`:''}
      ${!replacing&&plan.mergeConflicts?`<p class="callout">合并后有 ${plan.mergeConflicts} 处笔记需要对比。</p>`:''}
      <h3>${metrics}</h3>
      <div class="diffs">${list.map(x=>`<details><summary>${e(x.label)} · ${{add:'新增',remove:'移除',replace:'更新'}[x.type]}</summary>
        <div class="compare"><section>当前<pre>${e(formatValue(x.before,x.path))}</pre></section><section>${replacing?'替换':'合并'}后<pre>${e(formatValue(x.after,x.path))}</pre></section></div></details>`).join('')||'<p class="fine">未检测到进度差异。</p>'}</div>
      ${replacing?'<label class="confirm-check"><input type="checkbox" id="approveReplace">我已核对差异，确认用备份替换当前进度。</label>':''}`,
      btn('close','取消')+btn('applyImport',replacing?'确认替换':'确认合并',replacing?'btn danger':'btn primary',action,`id="applyBackup" ${!plan.online||replacing?'disabled':''}`),'wide');
  }
  async function preview(loader,label){
    const key=++operation;
    modal('预览备份','<p id="loading" role="status">正在核对当前版本和备份内容…</p>');
    const result=await loader();
    if(!$('#loading')||!$('#modal').open||key!==operation)return;
    plan=result;sourceLabel=label;showPreview();
  }
  async function apply(b){
    if(saving||!plan?.online)return;
    const replacing=b.dataset.val==='restore';
    if(replacing&&!$('#approveReplace')?.checked)return;
    saving=true;b.disabled=true;
    try{
      if(replacing)await store.restore(plan);else await store.merge(plan);
      close();C.render({restore:true});
      const st=store.status();
      if(st.unsafe){toast('有记录尚未保存，请导出检查');return}
      if(st.conflicts)versions();
      else toast((replacing?'已替换记录':'已合并记录')+(stats().undated.length?` · ${stats().undated.length} 节待补日期`:''));
    }finally{saving=false}
  }
  C.changes.approveReplace=b=>{$('#applyBackup').disabled=!plan.online||!b.checked};
  C.changes.importFile=async b=>{
    const file=b.files?.[0];if(!file)return;
    await preview(async()=>store.preview((await file.text()).replace(/^\uFEFF/,'')),file.name);
  };

  function help(){
    modal('使用指南',`<h3>第一次学习</h3>
      <p>默认走「系统重修」。U 是原单元，D 是教材专题，X 是加练、项目和验收。按章节顺序学习，也可以从首页分别进入计算机和数学。D 达标后点完成，U 和 X 选择自评。读例子，亲手做题，再打开答案。每个单元按自评记录掌握程度。选「独立完成」或「能举一反三」后进入第 1、3、7、15 天的复习队列。编程测试通过记录与自评分开。</p>
      <h3>查教材和补课</h3>
      <p>在「资料库 → 专题课表」中，D 编号对应原 308 节课程，「第几节」反映当前顺序。预览、补学和复习保留主线位置。想从另一课开始，预览时选择「从这节开始」。</p>
      <h3>教材与辅助讲解</h3><p>${C.availability()}。遇到「查找」时，可复制编号到自己的资料库检索。独立完成任务、自测和实验不需要登录外部平台。</p>
      <details><summary>如何使用 NotebookLM</summary><p>可按学科建立笔记本，按需加入自己有权使用的分册。只选本节列出的编号，再粘贴「学习辅助」中的提问。跨科时可另建笔记本，导入相关分册。</p>
      <p>自习室不会自动上传教材或笔记。外部工具的可用性取决于网络和账号。</p></details>
      <h3>换设备前</h3><p>文件、本机服务与私人网址各自保存记录。首次迁移先从旧版导出 JSON，再在同步与备份中导入并核对。专注计时和实验操作仅保存在当前浏览器中。</p>`,
      btn('close','知道了','btn primary'));
  }
  Object.assign(C.actions,{
    help,openNotes,
    saveMerged:()=>download('待合并的笔记-'+today()+'.txt',$('#mergedNote').value,'text/plain'),
    copyMerged:()=>copy($('#mergedNote').value,'合并稿已复制'),
    noteLesson:b=>{
      const id=+b.dataset.val;if(C.isUnit(id)) C.go('unit',id-C.bounds.unitBase);else C.go('lesson',id);
      $('#note').focus();$('#note').scrollIntoView({block:'center'});
    },
    readNote:b=>{
      const id=+b.dataset.val;
      modal(`${D(id)} · ${titleFor(id)}`,`<pre class="full-note">${e(C.state.notes[id])}</pre>`,btn('openNotes','回到列表')+btn('copyNote','复制全文','btn primary',id));
    },
    copyNote:b=>copy(C.state.notes[b.dataset.val]),
    export:()=>download(`CS-Study-5.0-${today()}.json`,store.export()),
    import:()=>{const f=$('#importFile');f.value='';f.click()},
    exportMd:()=>download(`学习记录-${today()}.md`,summary(),'text/markdown'),copyMd:()=>copy(summary()),
    history:historyView,loadHistory:b=>preview(()=>store.previewHistory(b.dataset.val),'历史快照'),
    saveHistory:async b=>download(`CS-History-${today()}.json`,await store.downloadHistory(b.dataset.val)),
    importMode:b=>showPreview(b.dataset.val),applyImport:apply,
    sync:async()=>{
      const st=await store.sync();
      toast(st.unsafe?'尚未保存，请先导出':st.local!=='ok'?'请检查本机存储':st.service==='file'?'已检查浏览器记录':st.remote==='online'&&!st.pending?'同步完成':'尚未完成同步，请检查连接');
    },
    saveStart:()=>{
      const field=$('#startDate');if(!field.reportValidity())return;
      C.change(s=>{s.start=field.value});toast(field.value?'已设置起始日':'已清除起始日');
    },
    clearStart:()=>{C.change(s=>{s.start=''});$('#startDate').value='';toast('已清除起始日')},
    conflicts:versions,compare:b=>compare(b.dataset.val),resolve:b=>resolve(b.dataset.val)
  });
})(window.Studio);
