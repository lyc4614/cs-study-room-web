(function(C){
  'use strict';
  const {e,i,btn,D,unitKey,$,$$,pad,today,nextReview,toast,modal,close}=C;
  const {units,branches}=window.CS_PATHS;
  const topics=window.CS_VIDEOS||{},practice=window.CS_PRACTICE;
  const levels=['未开始','看过','能解释','独立完成','能举一反三'];
  const byID=new Map([...units,...window.CS_WORKSHOPS].map(u=>[u.id,u]));
  const key=u=>unitKey(u.id);
  const stars=u=>C.state.completed[key(u)]?.level||C.state.levels[key(u)]||0;
  const done=u=>stars(u)>=3;
  const nextPractice=()=>{
    const id=practice.order.find(id=>!C.state.passed[id])||practice.order.at(-1);
    return practice.list.find(p=>p.id===id);
  };
  const route=(page,n,label,cls='link',attrs='')=>btn('jump4',label,cls,page+(n?'/'+n:''),attrs);
  const videos=u=>u.exam?(window.CS_LESSON_VIDEOS?.[u.questions[0]]||[]):topics[u.sourceTopic||u.topic]||[];
  const summary=()=>`双线课程已独立完成 ${units.filter(done).length}/${units.length} 个单元，编程通过 ${Object.keys(C.state.passed).length}/${practice.list.length} 题。\n\n`+
    units.filter(u=>stars(u)).map(u=>`- ${D(key(u))} ${u.title} · ${levels[stars(u)]}`).join('\n')+
    '\n\n'+practice.list.filter(p=>C.state.passed[p.id]).map(p=>`- ${C.state.passed[p.id]} 通过 ${p.title}`).join('\n');
  Object.assign(C,{academyUnit:id=>byID.get(id),nextPractice,academySummary:summary});
  function legacyTabs(){
    return `<nav aria-label="学习资料" class="a-tabs">${Object.entries({videos:'视频导学',library:'分册目录',plan:'专题课表',today:'专题学习'}).map(([p,label])=>route(p,0,label,'',p===C.view?'aria-current="page"':'')).join('')}</nav>`;
  }
  C.frameExtras=()=>{
    if(C.role==='lesson')return;
    if(['library','plan','today'].includes(C.view))$('#main').insertAdjacentHTML('afterbegin',legacyTabs());
    const origin=history.state?.academyOrigin;
    if(byID.has(origin)&&['labs','today','library','videos','plan'].includes(C.view)){
      const back=route('unit',origin,i('back',16)+' 返回单元 · '+e(byID.get(origin).title),'link a-return');
      if(C.view==='labs')$('.page-head button').outerHTML=back;
      else $('#main').insertAdjacentHTML('afterbegin',back);
    }
  };
  function branchesView(){
    return `<div class="a-branches">${branches.map((b,z)=>`<article class="a-panel"><small>方向 ${pad(z+1)}</small><h2>${e(b.title)}</h2><p>${e(b.goal)}</p>
       <ol>${b.steps.map(step=>`<li>${e(step)}</li>`).join('')}</ol><div class="a-deliver"><b>检验成果</b><p>${e(b.project)}</p></div>
       ${z===0?route('plan',0,'查看专题课表 '+i('arrow')):''}</article>`).join('')}</div>`;
  }
  function videoCard(v){
    const url=/^https:\/\//.test(v.url)?v.url:'';
    return `<article class="a-video">
      <div class="a-source">${i('video',17)} ${e(v.source)}</div>
      <h3>${e(v.title)}</h3><b class="a-clip">${e(v.segment)}</b>
      <p>${e(v.focus)}</p><small>${e(v.verified)} · ${e(v.access)}</small>
      <div class="a-video-foot">${url?`<a class="btn small" href="${e(url)}" target="_blank" rel="noopener noreferrer">去选看 ${i('up',15)}</a>`:''}
</div></article>`;
  }
  function guide(u){
    const choices=videos(u);
    const [primary,...more]=choices;
    if(!primary)return '<p class="fine">本课可按示例离线完成。</p>';
    return videoCard(primary)+(more.length?`<details id="alternatives${u.id}" class="a-more"><summary>其他讲解 · ${more.length} 个</summary>${more.map(v=>videoCard(v)).join('')}</details>`:'');
  }
  const diagnostic=[
    ['1/2 + 1/3',['2/5','5/6','1/6'],1,'通分','先把两项变成 3/6 和 2/6，分母保持不变。'],
    ['−3 × (−4)',['12','−12','−7'],0,'符号','两个负数相乘为正，绝对值相乘得到 12。'],
    ['(−2)² 和 −2² 依次等于',['4 和 4','−4 和 4','4 和 −4'],2,'括号和乘方','第一项的底数是 −2，第二项先求 2²，再取相反数。'],
    ['2x − 3 = 5，求 x',['1','4','8'],1,'解方程','两边加 3 得 2x = 8，再同除以 2。把 4 代回去验证。'],
    ['f(x) = x² − 2x，求 f(−1)',['3','−1','1'],0,'函数代入','两处 x 都换成 (−1)，得到 1 − (−2) = 3。'],
    ['化简 (x² − 1)/(x − 1) 并保留限制',['x + 1，无限制','x − 1，x ≠ −1','x + 1，x ≠ 1'],2,'因式分解与定义域','分子是 (x + 1)(x − 1)。约分前分母不能为零，约分后仍须保留这个限制。'],
    ['√(x − 1) 在实数中有意义的条件',['x > 1','x ≥ 1','x ≥ 0'],1,'根式定义域','被开方数 x − 1 必须非负，等于 0 也可以。'],
    ['2ˣ = 8，求 x',['3','4','6'],0,'指数','2 × 2 × 2 = 8，指数表示乘了几个 2。']
  ];
  const responses=new Map();
  let diagnosis=false;
  function checkup(){
    const gaps=diagnostic.filter((d,j)=>responses.get(j)!==d[2]);
    return `<section id="diagnostic"><p>先写下解法，再选择答案。不会的题可以留空，核对结果不计入进度。</p>`+
      diagnostic.map(([q,opts,correct,skill,tip],j)=>{
        const chosen=responses.get(j),pass=chosen===correct;
        return `<fieldset><legend>${j+1}. ${e(q)}</legend><div>${opts.map((opt,k)=>
          `<label><input type="radio" name="math${j}" data-bind="diagnose" value="${j}-${k}" ${chosen===k?'checked':''}>${e(opt)}</label>`).join('')}</div>
          ${diagnosis?`<small class="${pass?'success':'bad'}">${pass?'答对了':chosen===undefined?'暂未作答':'再想一步'} · ${e(skill)}　${e(tip)}</small>`:''}</fieldset>`;
      }).join('')+
      `<div class="button-row">${btn('diagnoseNow',diagnosis?'重新核对':'核对 8 道题','btn primary')}${btn('clearTest','重新练习','link')}</div>
       ${diagnosis?`<div class="a-example" tabindex="-1" id="result4"><h3>答对 ${8-gaps.length} / 8 题</h3><p>${e(diagnosticAdvice())}</p>
         ${gaps.length?remedial()+C.mathLinks5(gaps.map(d=>diagnostic.indexOf(d))):''}
         ${btn('noteResult',i('note',16)+' 记入本节笔记','link')}</div>`:''}</section>`;
  }
  function remedial(){
    const practicePairs=[['1/3 + 1/4','7/12'],['−2 × (−7)','14'],['−5² 与 (−5)²','−25 和 25'],['4x − 3 = 9','x = 3'],['f(x) = 2x² + x，算 f(−2)','6'],['化简 (x² − 4)/(x − 2)，保留限制','x + 2，且 x ≠ 2'],['√(3 − x) 允许哪些实数输入？','x ≤ 3'],['2 的几次方等于 64？','6']];
    return '<h3>换一道再试</h3>'+practicePairs.map(([task,result],j)=>responses.get(j)===diagnostic[j][2]?'':'<details><summary>'+e(task)+'</summary><p>'+e(result)+'</p></details>').join('');
  }
  function diagnosticAdvice(){
    const missed=diagnostic.flatMap((d,j)=>responses.get(j)===d[2]?[]:[j]);
    if(!missed.length)return '八题都正确。合上资料再做一道变式，然后进入「函数允许哪些输入」。';
    const first=missed[0];
    const advice=first<4?'先把前四题中的错题换一组数做，再用逆运算核对。':first<7?'建议接着做U04「函数允许哪些输入」，重点检查定义域和函数代入。':'建议看U08「为什么每次减半会这么快」，把反复相乘写成指数。';
    return '先补'+missed.map(j=>`第 ${j+1} 题的${diagnostic[j][3]}`).join('、')+'。'+advice;
  }
  C.changes.diagnose=el=>{
    const [j,k]=el.value.split('-').map(Number);responses.set(j,k);
    if(diagnosis){
      diagnosis=false;$('#diagnostic').outerHTML=checkup();
      $(`#diagnostic input[value="${j}-${k}"]`)?.focus({preventScroll:true});
    }
  };
  C.actions.diagnoseNow=()=>{diagnosis=true;$('#diagnostic').outerHTML=checkup();$('#result4').focus()};
  C.actions.clearTest=()=>{responses.clear();diagnosis=false;$('#diagnostic').outerHTML=checkup();$('#diagnostic input').focus()};
  C.actions.noteResult=()=>{
    const field=$('#note'),memo=`${today()} · 数学起点检查\n${diagnosticAdvice()}`;
    if(!field.value.includes(memo)){field.value+=(field.value?'\n\n':'')+memo;C.inputs.note(field)}
    toast('已记入数学笔记');field.focus();
  };
  C.actions.watch4=()=>{$('.a-guide')?.scrollIntoView({block:'start'});$('.a-guide a')?.focus({preventScroll:true})};
  C.actions.return4=()=>{$('.a-task')?.scrollIntoView({block:'start'});$('.a-task')?.focus({preventScroll:true})};
  const linkedLab={cs02:1,cs11:8,cs14:12,cs15:45,cs18:11,cs19:[9,10],cs24:[69,1],cs25:69,math04:18,math06:26,math08:179,math09:68,math10:30,math11:30,math19:179,math20:179};
  function labButton(u){
    return [linkedLab[u.topic]].flat().filter(Boolean).map(id=>{
      const lab=window.CS_LABS.forDay(id);
      return route('labs',id,i('flask',16)+e(u.topic==='cs24'&&id===1?'8 位加法演示':lab.label),'btn');
    }).join('');
  }
  function sampleCard(u){
    const sample=window.CS_SAMPLES[u.topic];
    if(!sample)return '';
    return `<details id="sample4" class="a-sample"><summary>做完再对照 · 完整参考程序</summary><p>先保留自己的版本。逐行对照程序，检查输入、边界和输出。${u.topic==='cs37'?'把示例保存为 log.html，单独打开验证。':'可复制到自由编程，选择对应项目样例验证。'}</p>
      <pre>${e(sample.source)}</pre><div class="button-row">${btn('copySample',i('copy',17)+' 复制程序','btn small')}${btn('getSample',i('save',17)+' 下载 '+sample.name,'btn small')}</div></details>`;
  }
  C.actions.copySample=()=>C.copy(window.CS_SAMPLES[byID.get(C.target).topic].source,'参考程序已复制');
  C.actions.getSample=()=>{
    const {name,source}=window.CS_SAMPLES[byID.get(C.target).topic];
    C.download(name,source,'text/plain');
  };
  const freePracticeTopics=new Set(['cs23','cs30']);
  function actionFor(u){
    if(typeof u.practiceEntry==='number')return route('practice',u.practiceEntry,i('code')+' '+(u.practiceLabel||'打开编程练习'),'btn primary');
    if(u.practiceEntry==='free'||freePracticeTopics.has(u.topic))return route('practice','free',i('code')+' 自由编程','btn primary');
    if(u.practice)return route('practice',u.practice,i('code')+(C.state.passed[u.practice]?'已通过 · 再练一次':'打开编程练习')+i('arrow',16),'btn primary');
    return '';
  }
  function unitReview(u){
    const c=C.state.completed[key(u)],r=nextReview(c);
    if(!c)return '';
    if(!r)return `<p class="a-pass">${i('tick')} 已完成四轮复习</p>`;
    if(r.planned>today())return `<p class="a-pass">${i('tick')} 本单元已完成，下次复习 ${r.planned}</p>`;
    return `<div class="a-recall" role="region" aria-label="到期复习"><h2>${i('refresh')} 第 ${C.steps.indexOf(r.step)+1} 轮复习</h2>
      <p>${e(({1:u.transfer,3:u.check,7:'给任务换一组输入或条件，先写出预测，再验证差异。\n'+u.task,15:'不看笔记，把这个目标讲给初学者听，再举一个容易做错的反例。\n'+u.goal})[r.step])}</p>
      ${r.step===1&&u.topic==='math01'?'<details><summary>核对这道变式</summary><p>11/12、3、8。</p></details>':''}
      ${btn('didRecall','已独立回想 '+i('tick'),'btn primary',u.id,`data-review="${e(c.cycle)}-${r.step}"`)}</div>`;
  }
  function refs(u){
    return C.links5(key(u));
  }
  const jumpNext=(u,direction)=>C.next5(key(u),direction);
  function assessment(u){
    const v=stars(u);
    return `<section class="a-panel a-self"><div class="a-section"><h2>掌握到哪一步了？</h2>${v?btn('rate4','重置','link',0):''}</div>
      <p>按实际表现自评。独立完成后计入进度，明天开始复习。</p>
      <div class="a-options">${levels.slice(1).map((label,n)=>btn('rate4',`<span>${n+1}</span>${label}`,'',n+1,`aria-pressed="${v===n+1}"`)).join('')}</div>
      <details id="transfer"><summary>隔天再试一道变式</summary><p>${e(u.transfer)}</p>${u.topic==='math01'?'<details><summary>核对这道变式</summary><p>11/12、3、8。</p></details>':''}</details>
      <div class="a-bottom">${jumpNext(u,-1)}${jumpNext(u,1)}</div></section>`;
  }
  C.views.unit=root=>{
    const u=byID.get(C.target),text=C.state.notes[key(u)]||'',r=nextReview(C.state.completed[key(u)]),recall=r?.planned<=today();
    const action=actionFor(u),lab=labButton(u);
    root.innerHTML=`${C.crumb5(key(u))}
      <div class="a-lesson"><div class="a-body">
        <article class="a-panel a-article a-${u.track}">
          <h1>${e(u.title)}</h1><p class="a-lede">${e(u.goal)}</p>
          ${btn('watch4',i('video',16)+' 查看配套视频 '+i('down',14),'link a-mobile-only')}
          ${unitReview(u)}
          <details id="read4" ${recall?'':'open'} class="a-explanation"><summary>${u.exam?'验收规则':'读懂原理'}</summary>
            <p>${e(u.explain)}</p><div class="a-example"><h3>${u.exam?'通过标准':'看一个例子'}</h3><p>${e(u.example)}</p></div>
          </details>
          <div class="a-task" tabindex="-1"><h2>${u.exam?'闭卷自测':u.project?'交付阶段项目':u.topic==='math01'?'八题起点检查':'动手做一遍'}</h2>${u.topic==='math01'?checkup():'<p>'+e(u.task)+'</p>'}
            ${u.exam?C.exam5(u):''}
            ${[10,18].includes(u.id)?'<details id="checkpoint"><summary>交付前做三项检查</summary><ol><li>独立写出最小样例和预期结果。</li><li>换一组边界数据，逐步核对。</li><li>不用原文解释为什么结果正确，把过程留在笔记里。</li></ol></details>':''}
            ${action||lab?`<div class="button-row">${action}${lab}</div>`:''}
            ${sampleCard(u)}
            ${u.practice&&C.state.passed[u.practice]?`<small class="a-ok">${i('tick',14)} ${C.state.passed[u.practice]} 已通过配套题测试</small>`:''}
          </div>
          <section class="a-answer"><h2>合上资料想一想</h2><p>${e(u.check)}</p>
            <div class="a-section"><label for="note">我的解法与笔记</label><small id="noteStatus"></small></div>
            <textarea id="note" data-id="${key(u)}" rows="4" placeholder="写下你的推理、测试结果，或暂时卡住的那一步…" spellcheck="false"></textarea>
            <details id="compare"><summary>核对答案与思路</summary><p>${e(u.answer)}</p>${u.exam?C.score5(u):''}</details>
          </section>
        </article>${assessment(u)}
      </div><aside class="a-side">
        <section class="a-panel a-guide"><div class="a-section"><h2>视频导学</h2><small>按需选看</small></div>${u.exam?'<details id="examGuide"><summary>作答后再看讲解</summary>'+guide(u)+'</details>':guide(u)}${btn('return4',i('back',16)+' 回到练习','link a-mobile-only')}</section>
        ${C.tools5(key(u))}${refs(u)}
        ${u.practice?route('practice','free',i('code')+' 自由编程','btn'):''}
      </aside></div>`;
    const field=$('#note');field.value=text;field._previous=text;
  };
  function rate(u,n){
    const id=key(u),c=C.state.completed[id];
    C.change(s=>{
      if(n>=3){
        s.completed[id]={...(c||C.completion()),level:n};
        delete s.levels[id];
      }else{
        delete s.completed[id];
        if(n)s.levels[id]=n;else delete s.levels[id];
      }
    });
    C.render({restore:true});
    toast(n===0?'已重置自评，笔记保留':`已记录「${levels[n]}」`+(n>=3&&!c?'，明天开始复习':''));
  }
  function didRecall(b){
    const u=byID.get(+b.dataset.val),id=key(u),rec=C.state.completed[id],r=nextReview(rec);
    if(!r||r.planned>today()||b.dataset.review!==rec.cycle+'-'+r.step){
      C.render({restore:true});toast('复习安排已变化，请重新核对');return;
    }
    C.change(s=>{s.completed[id].reviews[r.step]=today()});
    C.render({restore:true});toast('已完成这轮复习');
  }
  C.views.practice=root=>{
    const id=C.target,origin=history.state?.academyOrigin,source=practice.list.find(p=>p.id===id);
    const from=origin||(source?.day?-source.day:source?.unit);
    const generation=C.generation;
    C.refreshPractice=practice.render(root,id,{
      onSelect:n=>C.go('practice',n||'free',{origin:origin||(!n?from:undefined)}),
      onBack:()=>from?C.go(from<0?'lesson':'unit',Math.abs(from)):C.go('home'),
      backLabel:from?('返回 '+D(from<0?-from:unitKey(from))):'今日学习',passed:Object.keys(C.state.passed).map(Number),
      onPass:n=>{
        if(!n||n!==id||generation!==C.store.status().generation)throw Error('当前记录已更换，请重新打开这道题。');
        if(!C.state.passed[n])C.change(s=>{s.passed[n]=today()});
      }
    });
  };
  Object.assign(C.actions,{
    jump4:b=>{
      const [page,n]=b.dataset.val.split('/');
      const origin=C.view==='unit'&&page!=='unit'?C.target:C.role==='lesson'&&page==='practice'?-C.target:undefined;

      C.go(page,n==='free'?'free':+n||0,{origin});
    },
    rate4:b=>{
      const u=byID.get(C.target),v=+b.dataset.val,c=C.state.completed[key(u)];
      if(c&&v<3){
        modal('调整掌握程度？','<p>这会撤销本单元的完成记录和复习日期，保留笔记与编程测试结果。</p>',
          btn('close','取消')+btn('confirmRate','确认调整','btn primary',v,`data-cycle="${e(c.cycle)}"`));return;
      }
      rate(u,v);
    },
    confirmRate:b=>{
      close();const u=byID.get(C.target);
      if(C.state.completed[key(u)]?.cycle!==b.dataset.cycle){C.render({restore:true});toast('进度已变，请重新确认');return}
      rate(u,+b.dataset.val);
    },
    didRecall
  });


  // Original vector illustrations. No font, image or video hosts are contacted when opening the app.
  Object.assign(C,{drawCode:computer,drawMath:geometry,videoCard,branchesView,legacyTabs});
  function computer(){
    const keys=Array.from({length:4},(_,r)=>Array.from({length:r===3?4:11},(_,c)=>{
      const x=r===3?[3,15,82,94][c]:3+9.3*c;
      return `<rect x="${x}" y="${r*7.5+3}" width="${r===3&&c===1?64:7.1}" height="5" rx="1.5"/>`;
    }).join('')).join('');
    return `<svg viewBox="0 0 294 235" xmlns="http://www.w3.org/2000/svg" fill="none">
      <g stroke="#92dec0" stroke-width="1.3" opacity=".55" stroke-linecap="round"><path d="M35 95h15m-7-7v14m188-61h14m-7-7v14M30 157h7m-3-4v8M254 91h8m-4-4v8"/>
      <circle cx="71" cy="44" r="2"/><circle cx="190" cy="11" r="2"/><circle cx="265" cy="151" r="2"/></g>
      <path d="M19 171l123-45 123 41L138 227z" fill="#0b372f" opacity=".48"/>
      <g stroke="#143e39" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M171 155C240 150 227 200 255 180S223 132 211 155" stroke="#c6e9ce" stroke-width="2.8"/>
      <path d="M81 145v13l79 23 49-20v-16" fill="#8cb6a8"/>
      <path d="M81 145v13l79 23v-14" fill="#e2dcc1"/>
      <path d="M78 42l52-20q6-2 13 0l70 18q8 2 8 9v93q0 5-8 9l-46 18z" fill="#9fc9b4"/>
      <path d="M78 42l52-20q6-2 13 0l70 18q8 2 4 5l-52 20z" fill="#fffae1"/>
      <path d="M180 68l35-13v83l-35 13z" stroke="#648f80" stroke-width="1.4"/>
      <path d="M186 112v29m5-31v29m5-31v29m5-31v29m5-31v29m5-31v29" stroke="#416d61" stroke-width="2.4"/>
      <path d="M74 50q0-10 9-8l79 19q10 2 10 13v86q0 12-11 9l-80-22q-7-2-7-10z" fill="#f3efd4"/>
      <path d="M82 60q0-8 7-6l67 16q8 2 8 11v49q0 8-8 6l-67-17q-7-2-7-10z" fill="#9ebea9"/>
      <path d="M88 68q0-8 7-6l57 13q6 2 6 8v40q0 7-6 5l-57-14q-7-2-7-10z" fill="#153e36"/>
      <path d="M92 104V70q0-5 6-4l52 13" stroke="#2f6957" stroke-width="2.4"/>
      <path d="M106 81l11 11-11 7m16 4 13 3" stroke="#b3f6b6" stroke-width="3.7"/>
      <path d="M131 142l28 7" stroke-width="3.5"/>
      <path d="M85 126l8 2v8l-8-2z" fill="#ffbb5c"/>
      <path d="M26 175v7l108 33 32-17v-7" fill="#8fb6a1"/>
      <path d="M26 175l31-17 109 33-32 17z" fill="#fff6d6"/>
      <g transform="matrix(.97 .29 -.77 .41 58 161)" stroke="none" fill="#669482">${keys}</g>
      <path d="M185 197q-7-6 3-13l11-5q11-4 18 2 8 8-6 14l-10 4q-11 4-16-2z" fill="#eae6c7"/>
      <path d="M194 182l16 10m-8-4 10-6" stroke="#759884" stroke-width="1.3"/>
      </g></svg>`;
  }
  function geometry(){
    return `<svg viewBox="0 0 294 235" xmlns="http://www.w3.org/2000/svg" fill="none">
      <defs><pattern id="square4" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 15V0H15" stroke="#a39062" stroke-opacity=".48" stroke-width=".9"/></pattern></defs>
      <g transform="translate(44 25) rotate(-8 104 95)">
      <path d="M10 14h184v170H10z" fill="#bb9c5b" opacity=".22"/>
      <rect x="5" y="6" width="184" height="170" rx="6" fill="#fffae9" stroke="#926e36" stroke-width="1.7"/>
      <rect x="5" y="6" width="184" height="170" rx="6" fill="url(#square4)"/>
      <g stroke="#74542e" stroke-width="1.6" stroke-linecap="round"><path d="M22 128h148m-6-5 6 5-6 5M74 160V24m-5 6 5-6 5 6"/>
      <path d="M43 125v6m61-6v6m31-6v6M71 99h6m-6-31h6m-6-30h6"/></g>
      <path d="M35 41Q96 252 156 41" stroke="#cc7732" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M136 99l-1 29M75 98h61" stroke="#97754d" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="136" cy="98" r="4" fill="#f5c04e" stroke="#94451f" stroke-width="2"/>
      <g fill="#795023" font-family="Georgia,serif" font-style="italic" font-size="18"><text x="166" y="148">x</text><text x="57" y="30">y</text><text x="92" y="42">f(x)</text></g>
      </g>
      <g transform="translate(232 68) rotate(24)" stroke="#79532d" stroke-width="1.8" stroke-linejoin="round">
      <path d="M0 0q0-6 6-6h6q6 0 6 6v125l-9 23-9-23z" fill="#ffcf68"/>
      <path d="M0 0q0-6 6-6h6q6 0 6 6v10H0z" fill="#ee937c"/>
      <path d="M0 8h18v8H0z" fill="#dbdbc0"/>
      <path d="M6 17v106m6-106v106" stroke="#cf8737"/>
      <path d="M0 124l5-3 4 3 4-3 5 3-9 24z" fill="#ffedc2"/><path d="M6 141h6l-3 7z" fill="#593e24"/></g></svg>`;
  }
})(window.Studio);
