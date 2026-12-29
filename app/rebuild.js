(function(C,W){
'use strict';
  const {e,i,D,bounds,unitKey,isUnit,parseCode,btn,$,pad,progress,days,options,today,modal}=C;
  const tracks={cs:'计算机',math:'数学'}, stages=['','入门与代数','算法与证明','系统与微积分','网络、统计与应用'];
  const programs={rebuild:['系统重修','按先修顺序走完 60 个单元、308 节专题和 84 个补充环节。适合从零开始。'],
    quick:['快速入门','只学 60 个核心单元和其中的 8 个项目，适合先跑通一遍。'],
    exam:['备考强化','精读 308 节专题，穿插 20 次闭卷验收。需要自行补充真题和整卷模考。']};
  const key=s=>parseCode(s);
  const extra=W.CS_WORKSHOPS;
  const chapters=W.CS_CURRICULUM.map(c=>({...c,keys:c.steps.flatMap(s=>[key(s),...extra.filter(x=>x.anchor===s).map(x=>unitKey(x.id))])}));
  const all=chapters.flatMap(c=>c.keys), info=new Map();
  for(const ch of chapters)for(const id of ch.keys){
    const unit=isUnit(id);
    const item=unit?C.academyUnit(id-bounds.unitBase):days[id];
    const source=!unit?'day':item.exam?'exam':id>bounds.workshopBase?'workshop':'unit';
    const kind=item.exam?'验收':item.project?'项目':source==='workshop'?'加练':unit?'单元':'专题';
    info.set(id,{id,ch,item,source,kind,title:item.title,minutes:item.minutes||item.min});
  }
  const lists={
    rebuild:all,
    quick:all.filter(n=>info.get(n).source==='unit'),
    exam:all.filter(n=>info.get(n).source==='day'||info.get(n).source==='exam')
  };
  const sequence=()=>lists[C.state.program]||all;
  const done=n=>!!C.state.completed[n],count=a=>a.filter(done).length;
  const crossPrereqs=Object.fromEntries([
    ['U32',['D44','U34']],['U60',['U58']],['U21',['U08']],['U18',['U10']]
  ].map(([target,deps])=>[parseCode(target),deps.map(parseCode)]));
  const unmet=id=>{
    const {item,source}=info.get(id);
    const deps=source==='day'?item.prereqs||[]:item.exam?item.scope:item.anchor?[parseCode(item.anchor)]:crossPrereqs[id]||[];
    return deps.filter(n=>!done(n));
  };
  const next=(a=sequence())=>a.find(n=>!done(n));
  const minutes=a=>a.reduce((sum,n)=>sum+info.get(n).minutes,0);
  const title=n=>e(info.get(n).title);
  const tag=k=>i(k==='cs'?'code':'math')+' '+tracks[k];
  const enter=(n,label,cls='link',attrs='')=>btn('learn5',label,cls,n,attrs);
  const jump=(page,n,label,cls='link')=>btn('jump4',label,cls,page+(n?'/'+n:''));
  const reviewList=()=>all.map(id=>({id,...C.nextReview(C.state.completed[id])})).filter(r=>r.planned)
    .sort((a,b)=>a.planned.localeCompare(b.planned)||a.id-b.id);
  C.reviewList5=reviewList;
  C.due5=()=>reviewList().filter(r=>r.planned<=today());
  C.program5=()=>programs[C.state.program][0];
  C.sequence5=sequence;
  C.system5=()=>all;
  const chapterGoal=ch=>{
    if(C.state.program==='rebuild')return ch.goal;
    const part=ch.keys.filter(n=>sequence().includes(n));
    if(C.state.program==='quick')return part.map(n=>info.get(n).item.goal).join(' ');
    return '闭卷检查以下专题。'+part.filter(n=>!isUnit(n)).map(n=>info.get(n).title).join('、')+'。';
  };
  const summary4=C.academySummary;
  C.academySummary=()=>`${C.program5()} ${count(sequence())}/${sequence().length}。系统重修 ${count(all)}/${all.length}。\n\n`+summary4()+
    '\n\n'+extra.filter(u=>done(unitKey(u.id))||C.state.levels[unitKey(u.id)]).map(u=>`- ${D(unitKey(u.id))} ${u.title} · ${done(unitKey(u.id))?'已完成':'学习中'}`).join('\n');
  const choice=()=>btn('choose5',i('layers',16)+C.program5()+i('down',15),'btn r-choice');
  const section=(name,more='')=>`<div class="a-section"><h2>${name}</h2>${more}</div>`;
  function small(n,txt=''){
    return enter(n,`<span><small>${D(n)}${txt?' · '+txt:''}</small><b>${title(n)}</b></span>${i(done(n)?'tick':'right',16)}`,'r-mini');
  }
  const diagnosticRemedial=['X01','X02','X02','X03','X06','X05','U04','X11'].map(parseCode);
  C.mathLinks5=indices=>'<h3>按错题补练</h3>'+[...new Set(indices.map(j=>diagnosticRemedial[j]))].map(n=>small(n)).join('');
  const itemLabel=(kind,n)=>title(n).startsWith(kind)?title(n):kind+' '+title(n);
  function row(n,current=0){
    const {ch,kind,minutes}=info.get(n),complete=done(n),partial=!complete&&C.state.levels[n];
    return enter(n,`<span class="r-dot">${complete?i('tick',15):n===current?i('play',12):''}</span>
      <span class="r-number">${D(n)}</span><span class="r-kind">${kind}</span>
      <span class="r-caption">${title(n)}${partial?`<small> · ${partial===1?'看过':'能解释'}</small>`:''}</span>
      <span class="r-duration">${minutes} 分钟</span>${i('right',15)}`,
      `r-row r-${ch.track} ${complete?'r-done':current===n?'r-now':''}`,`aria-label="${D(n)} ${itemLabel(kind,n)}，${minutes} 分钟${complete?'，已完成':current===n?'，下一步':''}"`);
  }
  C.toPath5=n=>btn('locate5','查看所在章节 '+i('arrow',16),'link',n);
  const label5=n=>`<span>${D(n)} · ${e(C.subject(days[n]))}</span>`;
  C.crumb5=n=>{
    const {ch,minutes,kind}=info.get(n),a=sequence(),idx=a.indexOf(n);
    const needs=unmet(n).filter(n=>a.includes(n)||idx<0);
    const from=history.state?.returnKey;
    return `<div class="a-crumb">${from!==n&&info.has(from)?enter(from,i('back',14)+' 返回 '+D(from),'link', 'data-return="yes"'):''}${btn('locate5',i('back',15)+' 第 '+pad(ch.id)+' 章','link',n)}
      <span>${e(ch.title)}</span>${i('right',13)}${isUnit(n)?`<span>${D(n)} · ${kind}</span>`:label5(n)}<small>${idx<0?'路线外选读':`${C.program5()} ${idx+1} / ${a.length}`}　${i('clock',14)} ${minutes} 分钟</small></div>
      ${needs.length?`<div class="r-gaps">${i('branch',16)} 建议先学 ${needs.slice(0,3).map(n=>enter(n,D(n)+' '+title(n))).join(' ')}${needs.length>3?`等 ${needs.length} 节`:''}</div>`:''}`;
  };
  C.next5=(n,direction)=>{
    const a=sequence(),idx=a.indexOf(n);
    if(idx===-1)return direction<0?'':next(a)?enter(next(a),'回到'+C.program5()+i('arrow',16),'btn') :jump('path',0,'查看路线');
    const dest=direction>0?a.slice(idx+1).find(k=>!done(k))||a.find(k=>!done(k)&&k!==n):a[idx-1];
    if(!dest)return direction>0?jump('path',0,'查看全程 '+i('arrow',16),'btn'):'';
    return enter(dest,direction>0?'下一步 '+D(dest)+i('arrow',16):i('back',16)+' 上一步 '+D(dest),
      direction>0?'btn '+(done(n)?'primary':''):'link',`title="${title(dest)}"`);
  };
  C.exam5=u=>`<ol class="r-exam">${u.questions.map(n=>`<li>${e(days[n].quiz.q)}</li>`).join('')}</ol>
    ${btn('timer',i('clock',16)+' 专注计时','btn small')}`;
  C.score5=u=>`<fieldset class="r-score"><legend>勾选能独立答对并解释的题</legend>
    <div>${u.questions.map((n,j)=>`<label><input type="checkbox" data-bind="score5" value="${n}"> 第 ${j+1} 题</label>`).join('')}</div>
    <div><output id="points5">0 / 5</output>${btn('record5',i('note',15)+' 得分与错题记入笔记','btn small')}</div>
    <div id="revisit5"></div></fieldset>`;
  const missed5=()=>C.$$('.r-score input:not(:checked)').map(el=>+el.value);
  C.changes.score5=()=>{$('#points5').value=(5-missed5().length)+' / 5';$('#revisit5').innerHTML=''};
  C.actions.record5=()=>{
    const missing=missed5(),field=$('#note'),score=5-missing.length;
    const memo=today()+' · 闭卷回测 '+score+'/5'+(missing.length?' · 待重做 '+missing.map(D).join('、'):' · 全部独立完成');
    if(!field.value.split('\n').includes(memo)){
      field.value+=(field.value?'\n\n':'')+memo;C.inputs.note(field);
    }
    $('#revisit5').innerHTML=missing.length?'<h3>回到错题对应的专题</h3>'+missing.map(n=>small(n)).join(''):'<p>五题均通过。试着给其中一题换一组条件。</p>';
    C.toast('已写入笔记，完成进度仍由你自评');
  };
  C.links5=n=>{
    const {ch,item}=info.get(n),unit=isUnit(n),ids=unit?item.days:ch.units.map(u=>unitKey(u));
    const linked=[...new Set(ids)].filter(id=>id!==n&&info.has(id));
    const content=`${section(unit?(item.exam?'按题号回看':'对应专题'):'配套单元')}
      ${linked.map((k,j)=>small(k,item.exam?'第 '+(j+1)+' 题':'')).join('')||'<p class="fine">按本章目标完成练习。</p>'}
      ${C.toPath5(n)}`;
    return unit?`<section class="a-panel a-refs">${content}</section>`:content;
  };
  const guide=n=>{
    const [v,...more]=W.CS_LESSON_VIDEOS?.[n]||[];
    return !v?'':C.videoCard(v)+(more.length?`<details id="alt-d${n}" class="a-more"><summary>其他讲解 · ${more.length} 个</summary>${more.map(x=>C.videoCard(x)).join('')}</details>`:'');
  };
  const practiceMeta=Object.fromEntries([
    ['U06',{note:'先学 D004 和 U07 的判断语句，再来做这组题。'}],
    ['U39',{note:'先学 D124 的定积分与矩形和，再回来练习。'}],
    ['U35',{title:'算法拓展 · 选做',note:'这些动态规划练习可选做，不计入通讯录项目验收。'}]
  ].map(([code,meta])=>[parseCode(code),meta]));
  C.tools5=n=>{
    const {item,source}=info.get(n),meta=practiceMeta[n];
    const ps=W.CS_PRACTICE.list.filter(p=>source==='day'?p.day===n:p.unit===n-bounds.unitBase);
    const video=source==='day'?guide(n):'';
    const exercises=ps.map(p=>jump('practice',p.id,`<span><small>P${String(p.id).padStart(2,'0')} · ${['','基础','进阶','挑战'][p.difficulty]||'练习'}</small><b>${e(p.title)}</b></span>${i(C.state.passed[p.id]?'tick':'right',16)}`,'r-mini'));
    return (video?`<section id="reel" class="a-panel a-guide">${section('视频导学','<small>按需选看</small>')}${video}</section>`:'')+
      (exercises.length?`<section class="a-panel a-refs">${section(meta?.title||'配套编程',`<small>${ps.filter(p=>C.state.passed[p.id]).length} / ${ps.length}</small>`)}${meta?.note?`<p class="fine">${e(meta.note)}</p>`:''}${exercises.slice(0,3).join('')}${exercises.length>3?`<details id="ps${n}"><summary>再练 ${ps.length-3} 题</summary>${exercises.slice(3).join('')}</details>`:''}</section>`:'')+
      (item.anchor&&!item.exam?`<section class="a-panel a-refs">${section('回看原课')}${small(key(item.anchor))}</section>`:'');
  };
  function review(){
    const list=reviewList(),due=C.due5();
    const link=r=>small(r.id,r.planned+' · 第 '+(C.steps.indexOf(r.step)+1)+' 轮');
    const missed=all.filter(id=>done(id)&&!C.state.completed[id].date);
    modal('复习安排',`<p class="fine">三条路线共用。已完成的课会在第 1、3、7、15 天提醒回想。</p><h3>今天到期 · ${due.length}</h3>
      ${due.map(link).join('')||'<p class="fine">没有待复习的内容。</p>'}
      ${list.length>due.length?'<h3>接下来</h3>'+list.slice(due.length,due.length+10).map(link).join(''):''}
      ${missed.length?`<details><summary>${missed.length} 节缺少原打卡日期，点开补记</summary>${missed.map(n=>small(n)).join('')}</details>`:''}`,btn('close','完成','btn primary'));
  }
  function choose(){
    modal('选择学习路线',`<p>切换后保留所有笔记、打卡和复习日期。同一课号只记一次。</p>
      ${Object.entries(programs).map(([name,[label,hint]])=>btn('program5',`<b>${label} · ${lists[name].length} 步</b><span>${e(hint)}</span>${i(name===C.state.program?'tick':'right')}`,'r-select',name,`aria-pressed="${name===C.state.program}"`)).join('')}`,
      btn('close','关闭'));
  }


  const stageOf=n=>info.get(n).ch.stage;
  const filter={q:'',stage:'',track:'',scope:''};
  const reset=()=>Object.assign(filter,{q:'',stage:'',track:'',scope:''});
  let focusKey=0,agenda='cs',videoMode='',query='',vTrack='',visible=10;
  const meter=(name,list)=>{
    const value=count(list);
    return `<div class="r-meter"><div><span>${name}</span><b>${value} / ${list.length}</b></div>${progress(value,list.length)}</div>`;
  };
  function calendar(){
    const a=sequence(),todo=a.filter(n=>!done(n));
    const due=C.due5(),remainder=minutes(todo);
    const calc=h=>Math.ceil(remainder/(60*h));
    const projection=h=>{
      const base=calc(h),low=Math.ceil(base*1.5),high=Math.ceil(base*2);
      return `仅按标注主线约需 ${base} 周；若计入看视频、做题调试与四轮复习，实际通常约 ${low}～${high} 周。`;
    };
    modal('安排学习时间',`<p>${C.program5()}共 ${a.length} 步。按每课标注时长相加约 ${Math.round(minutes(a)/60)} 小时，尚余约 ${Math.ceil(remainder/60)} 小时。每天学 2 小时大约对应每周 10～14 小时。</p>
      <label class="r-pace">每周投入总计 <output id="paceLabel">10</output> 小时<input type="range" min="2" max="30" step="1" value="10" id="pace5"></label>
      <p id="projection5" aria-live="polite">${projection(10)}</p>
      <h3>第一周可以这样学</h3><p>先做两门课各自的第一步。一次只解决一个问题，完成练习后再打卡。遇到不熟的内容就回看原课，每周留一天重做错题。</p>
      <p>到期复习 ${due.length} 项。计时只帮助安排节奏，验收以能独立完成为准。</p>`,btn('close','知道了','btn primary'));
    C.inputs.pace5=f=>{$('#paceLabel').value=f.value;$('#projection5').textContent=projection(+f.value)};
  }
  function hero(k){
    const a=sequence().filter(n=>info.get(n).ch.track===k),first=next(a),n=first||a.at(-1);
    const {kind,ch,minutes,item}=info.get(n),resume=C.state.notes[n]||C.state.levels[n]||C.state.passed[item.practice];
    return `<section class="a-hero a-${k} r-hero">
      <div class="a-art" aria-hidden="true">${k==='cs'?C.drawCode():C.drawMath()}</div>
      <div class="a-content"><div class="a-eyebrow"><span>${tag(k)}</span><b>${D(n)} · ${kind}</b></div>
      <h2>${first?title(n):tracks[k]+'已全部完成'}</h2>
      <div class="a-meta">${i('clock',16)} ${minutes} 分钟 <span>·</span> 第 ${pad(ch.id)} 章</div>
      ${enter(n,(first?resume||count(a)?'继续学习':'开始学习':'回顾末课')+i('arrow',18),'btn a-start',`aria-label="${tracks[k]}，${title(n)}"`)}
      </div>
      <div class="a-bar"><span>${count(a)} / ${a.length} 步</span>${progress(count(a),a.length)}</div>
    </section>`;
  }
  function agendaBody(){
    const a=sequence(),sub=a.filter(n=>info.get(n).ch.track===agenda);
    const cur=next(sub)||sub.at(-1),ch=info.get(cur).ch;
    const part=ch.keys.filter(n=>a.includes(n));
    return `<div class="r-bar"><h2>本章安排</h2><div class="r-toggle">${Object.entries(tracks).map(([k,v])=>btn('agenda5',v,'',k,`aria-pressed="${agenda===k}"`)).join('')}</div></div>
      <div class="r-objective"><div><b>第 ${pad(ch.id)} 章</b> ${e(ch.title)}</div><p>${e(chapterGoal(ch))}</p></div>
      <div class="r-rows">${part.map(n=>row(n,cur)).join('')}</div>
      <div class="r-bar r-tail"><small>${count(part)} / ${part.length} 步完成</small>${C.toPath5(cur)}</div>`;
  }
  function toolBtn(a,name,icon,val,tail){
    return btn(a,`<span>${i(icon,18)} ${name}</span><small>${tail||''}${i('right',15)}</small>`,'r-tool',val);
  }
  function summary(){
    const a=sequence(),cur=next(a)||a.at(-1),total=count(a),stage=stageOf(cur),due=C.due5();
    const passing=Object.keys(C.state.passed).length;
    return `<div class="r-side">
      <section class="a-panel r-stats">
        ${section('学习进度',btn('pace5',i('calendar',15)+' 时间规划','link'))}
        <div class="r-tally"><strong>${total}<span> / ${a.length} 步</span></strong><b>${Math.floor(100*total/a.length)}%</b></div>
        ${progress(total,a.length)}
        <p>第 ${stage} 阶段 · ${stages[stage]}</p>
        <div class="r-pips">${stages.slice(1).map((s,z)=>{const part=a.filter(n=>stageOf(n)===z+1);return btn('phase5',`<b>${pad(z+1)}</b><span>${count(part)} / ${part.length}</span>`,'',z+1,`title="${s}" ${stage===z+1?'aria-current="step"':''}`)}).join('')}</div>
        ${btn('locate5','查看完整路线 '+i('arrow',16),'link',cur)}
      </section>
      <section class="a-panel r-short">
        ${toolBtn('reviews5','到期复习','refresh','',due.length+' 项')}
        ${toolBtn('go','编程题库','code','practice',passing+' / '+W.CS_PRACTICE.list.length)}
        ${toolBtn('openNotes','我的笔记','note','',Object.values(C.state.notes).filter(Boolean).length+' 篇')}
        ${toolBtn('work5','项目与验收','target','',count(a.filter(n=>info.get(n).item.project||info.get(n).item.exam))+' 项完成')}
      </section></div>`;
  }
  C.views.home=root=>{
    const a=sequence(),n=next(a),streak=C.stats().streak;
    agenda=info.get(n||a.at(-1)).ch.track;
    const date=new Date();
    root.innerHTML=`<div class="a-head r-head"><div><h1>今日学习</h1><span>${date.getMonth()+1} 月 ${date.getDate()} 日　星期${'日一二三四五六'[date.getDay()]}${streak?' · 连续 '+streak+' 天':''}</span></div>
      <div class="a-tools">${btn('openNotes',i('note',16)+' 我的笔记','link')}${choice()}</div></div>
      <div class="a-pair">${hero('cs')}${hero('math')}</div>
      <div class="r-grid"><section class="a-panel r-agenda" id="agenda5">${agendaBody()}</section>${summary()}</div>`;
  };
  function match(text,q){return q.trim().toLowerCase().split(/\s+/).every(term=>text.toLowerCase().includes(term))}
  const search=(id,q,hint)=>`<label class="search">${i('search',17)}<input id="${id}" value="${e(q)}" type="search" aria-label="${hint}" placeholder="${hint}"></label>`;
  const select=(id,items,value,label)=>`<select class="field" id="${id}" aria-label="${label}">${options([['',label],...items],value)}</select>`;
  function outline(){
    const a=sequence(),cur=next(a),due=new Set(C.due5().map(r=>r.id));
    const picked=filter.q.trim()||filter.scope;
    const list=[];
    let num=0;
    for(const ch of chapters){
      if(filter.stage&&Number(filter.stage)!==ch.stage||filter.track&&ch.track!==filter.track)continue;
      const branch=ch.keys.filter(n=>a.includes(n));
      const keys=branch.filter(n=>{
        const {kind,item,title}=info.get(n);
        return (!filter.scope||(filter.scope==='未完成'?!done(n):filter.scope==='已完成'?done(n):filter.scope==='待复习'?due.has(n):filter.scope==='项目与验收'?item.exam||item.project:filter.scope===kind))
          &&match([D(n),kind,title,ch.title,tracks[ch.track],...(item.ids||[]),item.nb||''].join(' '),filter.q);
      });
      if(!keys.length)continue;
      num+=keys.length;
      list.push(`<details id="chapter${ch.id}" class="r-chapter r-${ch.track}" ${picked||keys.includes(focusKey||cur)?'open':''}>
        <summary><span class="r-index">${pad(ch.id)}</span><div><small>${tracks[ch.track]} · 第 ${ch.stage} 阶段${branch.includes(cur)?' · 正在学习':''}</small><h3>${e(ch.title)}</h3></div>
        <span class="r-total">${count(branch)} / ${branch.length}</span>${i('down',16)}</summary>
        <p>${e(chapterGoal(ch))}</p><div class="r-rows">${keys.map(n=>row(n,cur)).join('')}</div></details>`);
    }
    return `<div class="r-bar r-count" aria-live="polite"><small>${list.length} 章 · ${num} 步${picked?' · 章进度按整章统计':''}</small>
      ${btn('reset5','清除筛选','link')}</div>${list.join('')||'<p class="a-panel">当前路线下没有匹配项。试试清除筛选或切换到系统重修。</p>'}`;
  }
  const phaseOptions=stages.slice(1).map((s,j)=>[j+1,'0'+(j+1)+' '+s]);
  function roadmap(){
    const a=sequence(),n=next(a);
    const target=focusKey||n;
    return `<div class="r-route">
      <div class="r-filter">${search('pathQuery5',filter.q,'搜课号、课名或分册')}${select('track5',Object.entries(tracks),filter.track,'全部学科')}
      ${select('scope5',['未完成','已完成','待复习','单元','专题','加练','项目','验收','项目与验收'].map(x=>[x,x]),filter.scope,'全部环节')}</div>
      <div id="outline5">${outline()}</div></div>
      <aside class="r-side">
       <section class="a-panel r-slices">${section('阶段导航',btn('phase5','全部阶段','link',''))}
        ${phaseOptions.map(([j,s])=>{const part=a.filter(n=>stageOf(n)===j);return btn('phase5',meter(s,part),'',j,`aria-pressed="${+filter.stage===j}"`)}).join('')}</section>
       <section class="a-panel r-stats">${section(C.program5(),'<small>'+count(a)+' / '+a.length+' 步</small>')}${progress(count(a),a.length)}
        <p>${programs[C.state.program][1]}</p>
        ${n?enter(n,'继续 '+D(n)+' '+i('arrow',16),'btn primary'):btn('choose5','本路线已学完 · 切换路线','btn')}
        ${target?btn('locate5','定位章节','link',target):''}</section>
       <section class="a-panel r-short">${toolBtn('work5','项目与验收','target','','')}${toolBtn('pace5','时间规划','calendar','','')}${toolBtn('reviews5','复习安排','refresh','',C.due5().length+' 项')}</section>
      </aside>`;
  }
  C.views.path=root=>{
    root.innerHTML=`<div class="a-head r-head"><div><h1>学习路线</h1><span>${count(sequence())} / ${sequence().length} 步完成</span></div>${choice()}</div>
      <div class="r-grid r-path">${roadmap()}</div><details class="r-end"><summary>完成后可以往哪些方向走？</summary>${C.branchesView()}</details>`;
  };
  function showPath(){
    if(C.view==='path')C.render({top:true});else C.go('path');
  }
  Object.assign(C.actions,{
    learn5:b=>{const n=+b.dataset.val;const here=C.role==='lesson'?C.target:C.view==='unit'?unitKey(C.target):0;C.go(isUnit(n)?'unit':'lesson',isUnit(n)?n-bounds.unitBase:n,{returnKey:here&&(b.classList.contains('r-mini')||b.closest('.r-gaps'))?here:undefined})},
    choose5:choose,reviews5:review,pace5:calendar,
    program5:b=>{
      const p=b.dataset.val;
      C.close();reset();focusKey=0;
      C.change(s=>{s.program=p});C.render({top:true});C.toast('已切换到'+C.program5()+'，记录已保留');
    },
    agenda5:b=>{agenda=b.dataset.val;$('#agenda5').innerHTML=agendaBody();$('#agenda5 [aria-pressed="true"]').focus({preventScroll:true})},
    phase5:b=>{reset();filter.stage=b.dataset.val;focusKey=0;showPath()},
    reset5:()=>{reset();focusKey=0;showPath()},
    work5:()=>{reset();focusKey=0;filter.scope='项目与验收';showPath()},
    locate5:b=>{
      reset();const n=+b.dataset.val;
      focusKey=sequence().includes(n)?n:next();
      showPath();
      const el=focusKey&&$('#chapter'+info.get(focusKey).ch.id);
      if(el){el.open=true;el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'start'})}
      if(n!==focusKey)C.toast('当前路线未收录此课，已定位到当前进度');
    }
  });
  for(const [id,k] of [['pathQuery5','q'],['track5','track'],['scope5','scope']]){
    (k==='q'?C.inputs:C.changes)[id]=f=>{filter[k]=f.value;focusKey=0;$('#outline5').innerHTML=outline()};
  }


  C.actions.reel5=()=>{$('#reel')?.scrollIntoView({block:'start'});$('#reel a')?.focus({preventScroll:true})};
  const providers=['全部','CS50','CS61A','Nand2Tetris','翁恺','宋浩','王道','离散数学'];
  function videosFor(card){
    if(card.source==='day')return W.CS_LESSON_VIDEOS?.[card.id]||[];
    if(card.item.exam)return W.CS_LESSON_VIDEOS?.[card.item.questions[0]]||[];
    return W.CS_VIDEOS[card.item.sourceTopic||card.item.topic]||[];
  }
  function videoHits(q=query,mode=videoMode,track=vTrack){
    const hits=[],wantX=mode==='x'||(!mode&&/\bx\d+\b/i.test(q));
    for(const n of all){
      const card=info.get(n);
      const isExtra=card.source==='workshop'||card.source==='exam';
      if(mode==='d'&&card.source!=='day')continue;
      if(mode==='u'&&card.source!=='unit')continue;
      if(mode==='x'&&!isExtra)continue;
      if(!mode&&isExtra&&!wantX)continue;
      if(track&&track!==card.ch.track)continue;
      const list=videosFor(card);
      const source=[D(n),card.kind,card.title,card.ch.title,tracks[card.ch.track],card.item.topic||'',card.item.anchor||''].join(' ');
      const selected=list.filter(v=>match([source,v.source,v.title,v.segment,v.focus].join(' '),q));
      if(selected.length)hits.push([n,selected]);
    }
    return hits;
  }
  C.videoHits5=videoHits;
  function videoResults(){
    const hits=videoHits();
    return `<p class="a-count">${hits.length} 个课程入口 · 选看时长另计，外部链接会在新标签打开</p><div class="a-video-list">${hits.slice(0,visible).map(([n,[v,...more]])=>
      `<section class="a-panel a-${info.get(n).ch.track}"><div class="r-bar"><span class="a-source">${tag(info.get(n).ch.track)} · ${D(n)}</span>${enter(n,'进入课程 '+i('arrow',15))}</div>
      <h2>${title(n)}</h2>${C.videoCard(v)}${more.length?`<details class="a-more" id="v${n}"><summary>其他讲解 · ${more.length} 个</summary>${more.map(v=>C.videoCard(v)).join('')}</details>`:''}</section>`).join('')||'<p>未找到对应的视频，试试课名或课号。</p>'}</div>
      ${hits.length>visible?btn('more5','再显示 '+Math.min(10,hits.length-visible)+' 个','btn r-more'):''}`;
  }
  C.views.videos=root=>{
    root.innerHTML=`${C.legacyTabs()}<div class="a-head"><h1>视频导学</h1><div class="a-tools r-video-tools">
      ${search('videoQ5',query,'搜课号、老师或主题')}${select('videoKind5',[['u','单元'],['d','专题'],['x','加练 / 项目 / 验收']],videoMode,'全部课程')}${select('videoTrack5',Object.entries(tracks),vTrack,'全部学科')}</div></div>
      <div class="a-providers">${providers.map(q=>btn('provider5',q,'',q,`aria-pressed="${q===(query||'全部')}"`)).join('')}</div><div id="videoList">${videoResults()}</div>`;
  };
  function redraw(){
    visible=10;$('#videoList').innerHTML=videoResults();
    for(const b of C.$$('.a-providers button'))b.setAttribute('aria-pressed',String(b.dataset.val===(query||'全部')));
  }
  C.inputs.videoQ5=f=>{query=f.value;redraw()};
  C.changes.videoKind5=f=>{videoMode=f.value;redraw()};
  C.changes.videoTrack5=f=>{vTrack=f.value;redraw()};
  C.actions.provider5=b=>{
    query=b.dataset.val==='全部'?'':b.dataset.val;
    $('#videoQ5').value=query;
    $('#videoKind5').value=videoMode='';$('#videoTrack5').value=vTrack='';redraw();
  };
  C.actions.more5=()=>{
    const prev=visible;visible+=10;$('#videoList').innerHTML=videoResults();
    C.$$('.a-video-list section .r-bar button')[prev]?.focus({preventScroll:true});
  };
})(window.Studio,window);
