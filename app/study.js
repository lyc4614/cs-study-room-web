(function (C) {
  'use strict';
  const {data,store,books,days,lessons,$,$$,e,i,D,btn,today,fmt,stats,courseMode,day,completion,steps,nextReview,progress,modal,close,toast,copy}=C;
  const quizState=new Map();
  const quizKey=d=>[d.id,d.quiz?.q,C.role==='review'?'review':'lesson',C.state.completed[d.id]?.cycle,today()].join('|');
  function getQuiz(d){
    const key=quizKey(d);
    if(!quizState.has(key))quizState.set(key,{open:false,answer:'',shown:false,choice:'',self:''});
    return quizState.get(key);
  }
  const firstAnswers=['存储器','运算器','输出设备'];
  function drawing(v){
    const solved=v.choice==='运算器';
    const arrow=`<svg class="flow-arrow" viewBox="0 0 64 16" aria-hidden="true" preserveAspectRatio="none"><path d="M1 8H61M54 1L61 8L54 15" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
    return `<div class="drawing paper-grid"><div class="drawing-caption"><b>${i('note',16)} 动手画一画</b><span>输入 · 处理 · 输出</span></div>
      <div class="diagram" role="img" aria-label="输入 2 和 3，经过${solved?'运算器相加':'未知部件处理'}，输出 5">
        <div><strong>2, 3</strong>输入</div>${arrow}<div><strong class="${solved?'solved':'unknown'}">${solved?'2 + 3':'?'}</strong>${solved?'运算器':'谁来计算'}</div>${arrow}<div><strong class="output">5</strong>输出</div>
      </div></div>`;
  }
  function quiz(d){
    const v=getQuiz(d),one=d.id===1;
    const q=d.quiz||{q:d.task,a:d.check};
    const question=one?'哪个部件负责把 2 和 3 相加？':q.q;
    const firstCorrect=v.choice==='运算器';
    const choiceResult=v.choice?`<div class="feedback ${firstCorrect?'':'retry'}" role="status"><b>${firstCorrect?'答对了，运算器做加法。':v.choice==='存储器'?'存储器保管数据。再想想谁做加法？':'输出设备负责呈现结果。再试一次？'}</b>
      ${firstCorrect?`<p>存储器保存数据和指令，控制器发出指令信号，运算器把 2 和 3 相加。算出的 5 可以先存起来，再交给输出设备显示。</p><details><summary>换两个数再试一题</summary><p>${e(q.q)}</p><details><summary>核对答案</summary><p>${e(q.a)}</p></details></details>${btn('quizReset','再试一次','link')}`:''}</div>`:'';
    const freeResponse=`<label class="fine" for="quickInput">先口述，或在这里写下答案</label>
      <textarea rows="2" id="quickInput" placeholder="草稿仅在本页暂存，可加入下方笔记。">${e(v.answer)}</textarea>
      <div class="button-row">${btn('appendAnswer',i('note',16)+'加入笔记','link','','id="appendAnswer" '+(!v.answer.trim()?'disabled':''))}${btn('reveal',v.shown?'收起参考思路':'核对答案','btn primary','','id="reveal" aria-expanded="'+v.shown+'"')}</div>
      ${v.shown?`<div class="feedback" id="solution" tabindex="-1"><b>参考思路</b><p>${e(q.a)}</p>
        <div class="button-row"><span class="fine">对照后自评</span>${[['again','还要再练'],['ok','能解释了']].map(([k,t])=>btn('assess',(v.self===k?i('tick',16):'')+t,'btn small'+(v.self===k?' tint':''),k,`aria-pressed="${v.self===k}"`)).join('')}</div>
        ${v.self?`<p role="status" class="fine">${v.self==='ok'?'试着换个例子再讲一遍。':'带着问题重读本节参考，再关掉答案重做。'} 自评仅供本次练习。</p>`:''}</div>`:''}`;
    return `<section class="quiz${one?' first-quiz':''}" aria-label="本节自测">
      ${one?drawing(v):`<div class="quiz-label">${i('note',17)} ${C.role==='review'?'合上书，先回想':'合上资料，试一题'}</div>`}
      <div class="quiz-row"><h2>${e(question)}</h2>${btn('try',v.open?'收起练习 '+i('down'):'试着回答 '+i('arrow'),v.open?'btn':'btn primary','','id="tryQuiz" aria-expanded="'+v.open+'"')}</div>
      ${v.open?`<div class="quiz-inside">${one?`<div class="answers">${firstAnswers.map(x=>btn('pickAnswer',x,'btn'+(x===v.choice?' tint':''),x,`aria-pressed="${v.choice===x}"`)).join('')}</div>${choiceResult}`:freeResponse}</div>`:''}</section>`;
  }
  function updateQuiz(fn,focus=''){
    const d=day(+$('#quiz').dataset.id),v=getQuiz(d);
    fn(v);$('#quiz').innerHTML=quiz(d);
    if(focus)$(focus)?.focus({preventScroll:true});
  }
  function roleStrip(s,d){
    if(C.role==='lesson')return C.crumb5(d.id);
    if(C.role==='main')return '';
    const label={review:'到期复习',gap:'补学',preview:'预览'}[C.role];
    return `<section class="role-strip"><div><b>${label} ${D(d.id)}</b><span class="fine">主线停在 ${D(s.n)}</span></div>
      <div class="button-row">${C.role!=='review'&&s.n!==d.id?btn('setPrimary','从这节开始','btn small',d.id):''}${btn('go',i('back',17)+'回主线 '+D(s.n),'btn tint','today')}</div></section>`;
  }
  function introduced(code,d){
    const seq=C.role==='lesson'?(C.sequence5().includes(d.id)?C.sequence5():C.system5()):C.sequence(),t=seq.indexOf(lessons[code]);
    return t>=0&&t<seq.indexOf(d.id);
  }
  function refs(d){
    const ids=d.id===1?['CO01','CO00']:d.ids;
    return `<div class="ref-list">${ids.map(code=>{
      const b=books[code];
      if(!b)return '';
      const label=`<span class="ref-name"><span class="mono">${e(code)}</span> ${e(b.title)}<small>${d.preview?.includes(code)?(introduced(code,d)?'回看 · ':'预读 · '):''}${b.kind==='正文'?'':e(b.kind)+' · '}原 PDF 第 ${b.start}–${b.end} 页</small></span>`;
      return C.bookLink(b,label,'ref');
    }).join('')}</div>`;
  }
  function reviewButton(d){
    const r=C.state.completed[d.id],next=nextReview(r);
    if(!r)return '';
    if(!r.date)return `<div class="flow-note">没有原打卡日期，暂未安排复习。${btn('redate','补记日期','link',d.id)}</div>`;
    if(!next)return `<div class="flow-note">${i('tick')} 已完成四轮复习</div>`;
    if(next.planned>today())return `<div class="flow-note">下次复习　${next.planned}</div>`;
    return `<div class="review-ready"><span>第 ${steps.indexOf(next.step)+1} 轮复习 · 闭卷讲一遍，再对照答案。</span>
      ${btn('reviewDone',i('tick')+'已回想','btn primary',d.id,`data-cycle="${e(r.cycle)}" data-step="${next.step}"`)}</div>`;
  }
  function reviewQueue(s){
    if(!s.due.length&&!s.undated.length)return '';
    const short=s.due.slice(0,4),more=s.due.slice(4);
    const list=rows=>rows.map(({id,step})=>btn('review',`<span><small class="mono">${D(id)}</small> ${e(day(id).title)}</span><small>第 ${steps.indexOf(step)+1} 轮 ${i('right',15)}</small>`,'review-link',id)).join('');
    return `<details class="due-panel" id="dueList"><summary>${i('refresh',17)} ${s.due.length?`${s.due.length} 项到期${more.length?'，先做 4 项':'复习'}`:`${s.undated.length} 节待补日期`}${i('down')}</summary>
      <p class="fine">完成后的第 1、3、7、15 天各回想一次。若有推迟，下一轮从本次实际复习日顺延。</p>
      ${list(short)}${more.length?`<details id="allDue"><summary>其余 ${more.length} 项</summary>${list(more)}</details>`:''}
      ${s.undated.length?`<p class="fine">${s.undated.length} 节没有打卡日期。${btn('undated','安排复习','link')}</p>`:''}</details>`;
  }
  function position(s){
    const {seq,n,index,done,missing,date}=s;
    let pace='';
    if(C.state.start){
      const daysFrom=C.diff(date,C.state.start)+1;
      const expected=Math.min(seq.length,Math.max(0,daysFrom));
      pace=daysFrom<=0?`${C.state.start} 开始`: `若每天 1 节，今天应完成 ${expected} 节，${expected===done.length?'进度相符':expected>done.length?'相差 '+(expected-done.length)+' 节':'已多学 '+(done.length-expected)+' 节'}。`;
    }
    return `<div class="section-title"><h2>主线位置</h2><span class="mono">${D(n)}</span></div>
      ${progress(done.length,seq.length)}<p class="fine">完成 ${done.length} / ${seq.length} 节 · ${courseMode()}</p>
      ${pace?`<p class="fine">${pace}</p>`:''}
      ${missing.length?btn('gap',`补学 ${D(missing[0])} · 共缺 ${missing.length} 节 ${i('arrow',17)}`,'link spread',missing[0]):''}
      ${btn('go','查找其他课节 '+i('arrow',17),'link spread','plan')}`;
  }

  function completionPanel(d,s){
    const id=d.id,rec=C.state.completed[id],at=s.seq.indexOf(id),main=C.role==='main';
    if(C.role==='lesson')return `<div id="reviewAction">${reviewButton(d)}</div><div class="finish-box">
      ${rec?`<div><strong class="success">${i('tick',17)} 已完成 ${D(id)}</strong>${btn('undoLesson','撤销打卡','link subtle',id)}</div>`:btn('complete',i('tick')+'完成本节','btn primary',id)}
      ${C.next5(id,1)}</div><div class="lesson-nav">${C.next5(id,-1)}${C.toPath5(id)}</div>`;
    const next=s.seq[at+1],prev=s.seq[at-1];
    const nextDue=s.due.find(x=>x.id!==id);
    const gap=s.missing.find(x=>x!==id);
    const following=C.role==='gap'&&gap?btn('gap',`下一漏课 ${D(gap)} ${i('arrow')}`,'btn primary',gap)
      :C.role==='review'&&nextDue?btn('review',`下一项 ${D(nextDue.id)} ${i('arrow')}`,'btn primary',nextDue.id)
      :!main?btn('go',`回主线 ${D(s.n)} ${i('arrow')}`,'btn primary','today')
      :next?btn('next',`下一节 ${i('arrow')}`,'btn primary',next)
      :s.missing.length?btn('gap',`补学 ${D(s.missing[0])} ${i('arrow')}`,'btn primary',s.missing[0])
      :btn('go','查看学习路线','btn','plan');
    return `<div id="reviewAction">${reviewButton(d)}</div><div class="finish-box">
      ${rec?`<div><strong class="success">${i('tick',17)} 已完成 ${D(id)}</strong>${btn('undoLesson','撤销打卡','link subtle',id)}</div>${following}`
        :`<span class="fine">能达到过关标准后，再打卡。</span>${btn('complete',i('tick')+(d.main?'完成本节并标为已学':'完成本节'),'btn primary',id)}`}
      </div>${main?`<div class="lesson-nav">${prev?btn('preview',i('back',16)+' 上一节','link subtle',prev):'<span></span>'}
      ${next&&!rec?btn('preview','预览下一节 '+i('arrow',16),'link subtle',next):''}</div>`:''}`;
  }
  function helper(d){
    const tools=['讲这节课','检查理解','一起动手','出题自测'];
    const related=(d.preview||[]).filter(code=>introduced(code,d)).map(code=>lessons[code]);
    const prereqs=[...new Set([...(d.prereqs||[]),...related])].filter(id=>C.role==='lesson'||C.active(days[id]));
    return `<div class="section-title"><h2>学习辅助</h2></div>
      ${prereqs.length?`<details id="preLessons"><summary>回看前置课</summary>${prereqs.map(id=>btn('preview',`${D(id)}　${e(day(id).title)}`,'link',id)).join('')}</details>`:''}
      <details id="nbTools"><summary>用 NotebookLM 带学</summary><p class="fine">选好 ${d.ids.map(e).join('、')}，复制一条提问。不会自动发送你的笔记。</p>
      <div class="prompt-grid">${tools.map((x,k)=>btn('prompt',i('copy',15)+x,'btn small',k)).join('')}</div>${btn('help','如何准备教材？','link')}</details>
      ${btn('openNotes',i('note',16)+' 查看我的笔记','link subtle')}`;
  }
  C.views.today=root=>{
    const s=stats(),d=C.current,id=d.id,record=C.state.completed[id];
    const lab=window.CS_LABS.forDay(id);
    const first=id===1,step=s.seq.indexOf(id)+1;
    const title=first?'计算机怎样完成 2 + 3？':d.title;
    const task=first?'拿一张纸，画出 2 和 3 如何进入计算机、在哪里相加，最后怎样显示出 5。':d.task;
    const check=first?'指着你的图，讲清数据放在哪里、谁做运算、结果又去了哪里。':d.check;
    const short=d.ids.length===1?`从 ${d.ids[0]} 开始`:first?'先看 CO01 中的组成框图':'查看本节分册和页码';
    const subject=C.subject(d);
    const note=C.state.notes[id]||'';
    const explanations={12:'对照顺序查找的 C 代码',205:'查看 ACK 的含义和窗口公式',209:'查看期望的定义和递推式'};
    const material=d.extra&&!first?`<p>${e(d.extra[0])}</p>${d.extra[1]?`<pre>${e(d.extra[1])}</pre>`:''}`:'';
    const extra=!material?'':explanations[id]?
      `<details class="primer reference-fold" id="material${id}" ${matchMedia('(min-width: 861px)').matches?'open':''}><summary>${explanations[id]}</summary>${material}</details>`:
      `<div class="primer">${material}</div>`;
    const tip=d.tip&&!/新建|一次拖入/.test(d.tip)?`<details id="hint"><summary>学习提示</summary><p>${e(d.tip)}</p></details>`:'';
    root.innerHTML=`${roleStrip(s,d)}
      <div class="study-grid">
      <article class="lesson" data-lesson="${id}">
      ${C.role==='lesson'?(record?'<b class="complete-mark">已完成</b>':''):`<div class="meta"><b>第 ${step} 节 / ${s.seq.length}</b><span>${e(subject)}</span><span>${i('clock',15)} ${d.min} 分钟</span>${record?'<b class="complete-mark">已完成</b>':''}</div>`}
      <h1>${e(title)}</h1><p class="task">${e(task)}</p>
      <div class="lesson-aids">${C.role==='lesson'?btn('reel5',i('video',16)+' 视频导学','link mobile-ref'):''}${btn('references',i('book',16)+` ${e(short)}`,'link mobile-ref',id)}
      ${lab?btn('openLab',i('flask',17)+` 打开 ${e(lab.label)} ${i('arrow',15)}`,'link lab-link',id):''}</div>
      <div id="queue">${C.role==='lesson'?'':reviewQueue(s)}</div>
      ${extra}<div id="quiz" data-id="${id}">${quiz(d)}</div>
      <div class="check"><h3>${first?'画完后，合上教材讲一遍':'过关标准'}</h3><p>${e(check)}</p>${tip}</div>
      <section class="notes"><div class="section-title"><h2><label for="note">用自己的话记下来</label></h2><span class="fine" id="noteStatus"></span></div>
        <textarea id="note" data-id="${id}" rows="4" placeholder="我能讲清的是……还有一个问题……" spellcheck="false"></textarea></section>
      <div id="finish">${completionPanel(d,s)}</div>
      </article>
      <aside class="study-rail">${C.role==='lesson'?C.tools5(id):''}
        <section class="panel reference-panel"><div class="section-title"><h2>本节参考</h2>${i('book')}</div>${first?'<p class="fine">先看 CO01 中的组成框图。</p>':''}${refs(d)}</section>
        <section class="panel" id="position">${C.role==='lesson'?C.links5(id):position(s)}</section>
        <section class="panel aids">${helper(d)}</section>
      </aside>
      </div>`;
    const field=$('#note');field.value=note;field._previous=note;
  };
  C.refreshDate=()=>{
    if(C.view!=='today')return;
    const s=stats(),opened=$('#dueList')?.open;
    if(C.role!=='lesson')$('#queue').innerHTML=reviewQueue(s);
    if(opened&&$('#dueList'))$('#dueList').open=true;
    if(C.role!=='lesson')$('#position').innerHTML=position(s);
    $('#finish').innerHTML=completionPanel(day(+$('.lesson').dataset.lesson),s);
  };
  function noteInput(field){
    if(field.readOnly||C.generation!==store.status().generation){C.status();return}
    C.write(()=>store.editNote(+field.dataset.id,field.value,field._previous,C.generation));
    field._previous=field.value;
  }
  function promptText(d,mode){
    const modes=[
      '请从一个具体例子讲起，每一步先提一个问题，等我回答再继续。遇到术语，先用日常语言解释。',
      '先请我复述，再指出一处不精准的表述，给一个能区分两者的反例。等我重新解释后再评价。',
      '帮我把任务拆成可在纸上完成的小步骤。一次只提示一步，先让我预测，再核对结果，最后补一个边界情况。',
      '请围绕本节任务和过关标准出三道不同的题，包含一个边界或反例。逐题提问，回答之前不要给答案。每题点评并在最后汇总得分和错因。'
    ];
    const context=d.extra?.filter(Boolean).join('\n');
    return `我在学习 ${D(d.id)}「${d.title}」。请只依据当前所选的 ${d.ids.map(c=>c+'《'+books[c].title+'》').join('、')} 作答，指出相关来源，证据不足请说明。\n任务：${d.task}${context?'\n题目条件和材料：\n'+context:''}\n过关标准：${d.check}\n自测主题：${d.quiz?.q||d.task}\n${modes[mode]}`;
  }
  C.promptText=promptText;
  Object.assign(C.inputs,{note:noteInput,quickInput:field=>{
    const v=getQuiz(day(+$('#quiz').dataset.id));v.answer=field.value;$('#appendAnswer').disabled=!v.answer.trim();
  }});
  function mark(id){
    if(C.state.completed[id])return;
    C.change(s=>s.completed[id]=completion());
    C.render({restore:true});
    $('#finish .finish-box>.btn')?.focus({preventScroll:true});
    toast(`已完成 ${D(id)}，明天安排首次复习`);
  }
  let undoId=0;
  function undoLesson(id){
    const rec=C.state.completed[id];if(!rec)return;
    undoId=id;
    modal(`撤销 ${D(id)} 打卡？`,`<p>${e(day(id).title)}</p><p>将移除本次打卡日期和 ${Object.keys(rec.reviews||{}).length} 条复习记录。${days[id].main?`${days[id].main} 会同时改为未学。`:''}保留笔记。</p>`,
      btn('close','取消','btn','','autofocus')+btn('confirmUndo','撤销打卡','btn danger',id,`data-cycle="${e(rec.cycle)}"`));
  }
  C.undoLesson=undoLesson;
  function confirmUndo(b){
    const id=+b.dataset.val,rec=C.state.completed[id];
    if(id!==undoId||!rec||rec.cycle!==b.dataset.cycle){close();C.render({restore:true});toast('打卡记录有变动，请重新查看');return}
    C.change(s=>{delete s.completed[id]});close();C.render({restore:true});
    C.offerUndo?.(id,rec);
  }

  function redate(id){
    modal(`补记 ${D(id)} 的完成日`,`<p>${e(day(id).title)}</p><label for="dateCompleted">原打卡日，或从今天开始安排复习</label>
      <input class="field" id="dateCompleted" type="date" value="${today()}" min="2000-01-01" max="${today()}">`,
      btn('close','取消')+btn('confirmDate','保存并安排复习','btn primary',id));
  }
  function undated(){
    const rows=stats().undated;
    modal('未排复习的课程',`<p>旧记录缺少完成日期，打卡仍计入进度。可以逐节补记日期，或把今天当作复习起点。</p>${rows.map(id=>btn('redate',`<span>${D(id)} ${e(day(id).title)}</span>${i('right')}`,'review-link',id)).join('')}`,btn('close','暂时跳过'));
  }
  function primary(id){
    if(!days[id]||!C.active(days[id]))return;
    C.change(s=>{s.n=id});C.go('today');
  }
  Object.assign(C.actions,{
    try:()=>updateQuiz(v=>{v.open=!v.open},'#tryQuiz'),
    pickAnswer:b=>updateQuiz(v=>{v.choice=b.dataset.val},`.answers [data-val="${b.dataset.val}"]`),
    quizReset:()=>updateQuiz(v=>{v.choice=''},'.answers button'),
    reveal:()=>updateQuiz(v=>{v.shown=!v.shown},'#reveal'),
    assess:b=>updateQuiz(v=>{v.self=b.dataset.val},`[data-do="assess"][data-val="${b.dataset.val}"]`),
    appendAnswer:()=>{
      const d=day(+$('#quiz').dataset.id),v=getQuiz(d),f=$('#note');
      f.value+=(f.value?'\n\n':'')+`自测 · ${d.quiz?.q||d.task}\n${v.answer.trim()}`;
      noteInput(f);toast('已加入本节笔记');f.focus();
    },
    references:b=>{const d=day(+b.dataset.val);modal('本节参考',refs(d)+`<div class="aids">${helper(d)}</div>`)},
    prompt:b=>copy(promptText(day(+$('.lesson').dataset.lesson),+b.dataset.val),'提问已复制'),
    complete:b=>mark(+b.dataset.val),undoLesson:b=>undoLesson(+b.dataset.val),confirmUndo,
    redate:b=>redate(+b.dataset.val),undated,
    confirmDate:b=>{
      const id=+b.dataset.val,date=$('#dateCompleted');
      if(!date.value||!date.reportValidity())return;
      if(C.state.completed[id]?.date==='')C.change(s=>{s.completed[id].date=date.value});
      close();C.render({restore:true});
    },
    reviewDone:b=>{
      const id=+b.dataset.val,rec=C.state.completed[id],next=nextReview(rec);
      if(!next||next.planned>today()||rec.cycle!==b.dataset.cycle||next.step!==+b.dataset.step){
        C.render({restore:true});toast('复习记录有更新，请重新核对');return;
      }
      C.change(s=>{s.completed[id].reviews[next.step]=today()});
      const scheduled=nextReview(C.state.completed[id]);C.render({restore:true});
      $('#finish .finish-box>.btn')?.focus({preventScroll:true});
      toast(scheduled?'已回想 · 下次 '+scheduled.planned:'本节四轮复习完成');
    },
    next:b=>primary(+b.dataset.val),setPrimary:b=>primary(+b.dataset.val),
    preview:b=>C.go(C.role==='lesson'?'lesson':'preview',+b.dataset.val),gap:b=>C.go('gap',+b.dataset.val),review:b=>C.go('review',+b.dataset.val)
  });

  // Use the wall clock so a sleeping tab never receives free focus time.
  const timerKey='csStudyRoom5.focus';
  let timer={seconds:1500,end:0,total:1500};
  function loadTimer(){
    try{
      const t=JSON.parse(localStorage.getItem(timerKey));
      if(t&&Number.isFinite(t.end)&&Number.isInteger(t.total)&&t.total>0&&t.total<=86400&&Number.isInteger(t.seconds)&&t.seconds>=0&&t.seconds<=t.total)timer=t;
    }catch{}
  }
  function saveTimer(){
    try{localStorage.setItem(timerKey,JSON.stringify(timer))}catch{}
  }
  loadTimer();
  window.addEventListener('storage',ev=>{if(ev.key===timerKey){loadTimer();C.tickTimer()}});
  const remaining=()=>timer.end?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.seconds;
  const asClock=sec=>C.pad(Math.floor(sec/60))+':'+C.pad(sec%60);
  C.tickTimer=()=>{
    const sec=remaining(),chip=$('#timerChip');
    if(!chip)return;
    if(timer.end&&sec<=0){timer.end=0;timer.seconds=0;saveTimer();toast('本轮专注完成，休息一下吧。')}
    const active=timer.end||timer.seconds!==timer.total;
    const time=sec?asClock(sec):'已结束';
    const label=active?time:'专注';
    if(chip.textContent!==label)chip.textContent=label;
    $('#timerButton').setAttribute('aria-label','专注计时器'+(active?' '+time:''));
    const clock=$('#focusClock');
    if(clock){
      clock.textContent=time;
      const b=$('[data-do="toggleTimer"]');
      const action=timer.end?'暂停':sec===timer.total?'开始':sec?'继续':'再来一轮';
      if(b.textContent!==action)b.textContent=action;
    }
  };
  function activeTimerContext(){
    if(C.view==='unit'){
      const u=C.academyUnit?.(C.target);
      if(u?.minutes)return {minutes:u.minutes,label:D(C.unitKey(u.id))+' 建议时长'};
    }
    if(C.view==='today'){
      const d=C.current;
      if(d?.min)return {minutes:d.min,label:D(d.id)+' 建议时长'};
    }
    if(C.view==='practice'&&C.target){
      const p=window.CS_PRACTICE?.list?.find(item=>item.id===C.target);
      if(p?.minutes)return {minutes:p.minutes,label:'P'+C.pad(p.id)+' 建议时长'};
    }
    return {minutes:0,label:''};
  }
  C.activeTimerContext=activeTimerContext;
  function showTimer(){
    const ctx=activeTimerContext();
    const times=Array.from(new Set(ctx.minutes?[25,45,ctx.minutes]:[25,45]));
    modal('专注计时',`<div class="timer-sheet"><output id="focusClock" class="mono" role="timer"></output>
      ${ctx.minutes?`<p class="fine">${e(ctx.label)}：${ctx.minutes} 分钟</p>`:''}
      <div class="button-row">${times.map(n=>btn('setTime',`${n} 分钟`,'btn small'+(timer.total===n*60?' tint':''),n,`aria-pressed="${timer.total===n*60}"`)).join('')}</div>
      <p class="fine">切换时长会重置本轮。关闭面板后计时继续，完成时在页面提示。</p></div>`,
      btn('resetTimer','重置')+btn('toggleTimer','开始','btn primary'));
    C.tickTimer();
  }
  Object.assign(C.actions,{
    timer:showTimer,
    setTime:b=>{const seconds=+b.dataset.val*60;timer={seconds,total:seconds,end:0};saveTimer();showTimer()},
    toggleTimer:()=>{
      if(timer.end){timer.seconds=remaining();timer.end=0}
      else {if(!timer.seconds)timer.seconds=timer.total;timer.end=Date.now()+timer.seconds*1000}
      saveTimer();C.tickTimer();
    },
    resetTimer:()=>{timer.end=0;timer.seconds=timer.total;saveTimer();C.tickTimer()}
  });
})(window.Studio);
