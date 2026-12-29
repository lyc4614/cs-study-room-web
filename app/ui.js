(function (window) {
  'use strict';
  const data=window.CS_DATA, store=window.CS_SYNC.create(data);
  const books=Object.fromEntries(data.books.map(b=>[b.code,b]));
  const days=Object.fromEntries(data.days.map(d=>[d.id,d]));
  const lessons=Object.fromEntries(data.days.filter(d=>d.main).map(d=>[d.main,d.id]));
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bounds=window.CS_SYNC?.bounds||{
    unitBase:1000,unitCount:60,workshopCount:84,workshopBase:1060,unitMax:1144,practiceCount:150,
    isUnitKey:n=>+n>=1001&&+n<=1144,
    formatKey:n=>+n>1060?'X'+String(+n-1060).padStart(2,'0'):+n>1000?'U'+String(+n-1000).padStart(2,'0'):'D'+String(n).padStart(3,'0'),
    parseCode:s=>typeof s==='number'?s:(s[0]==='X'?1060:s[0]==='U'?1000:0)+Number(s.slice(1))
  };
  const D=n=>bounds.formatKey(n);
  const unitKey=id=>bounds.unitBase+Number(id);
  const isUnit=key=>bounds.isUnitKey(key);
  const parseCode=code=>bounds.parseCode(code);
  const paths={
    code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',math:'M4 7h16M9 7v6q0 5-4 6m11-12v9q0 4 4 2',calendar:'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h1M12 14h1M16 14h1M8 17h1M12 17h1',
    target:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l5-5m0 0V4l3-2v3h3l-3 2z',
    branch:'M5 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4M19 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4M12 22a2 2 0 1 0 0-4 2 2 0 1 0 0 4M5 6q0 6 7 6t7-6M12 12v6',
    layers:'m2 7 10-5 10 5-10 5L2 7zm0 5 10 5 10-5M2 17l10 5 10-5',
    video:'M3 4h18v16H3zM10 9l5 3-5 3z',
    book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
    arrow:'M4 12H20M13 5L20 12L13 19',back:'M20 12H4M11 5L4 12L11 19',up:'M5 19L19 5M6 5H19V18',
    clock:'M21 12A9 9 0 1 1 3 12A9 9 0 0 1 21 12M12 7V12L15.5 14',
    moon:'M20.8 14A9 9 0 0 1 10 3.2 9.1 9.1 0 1 0 20.8 14Z',
    sun:'M17 12A5 5 0 1 1 7 12A5 5 0 0 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.4 6.4M17.6 17.6L19 19M5 19L6.4 17.6M17.6 6.4L19 5',
    cloud:'M6 19H18A4.5 4.5 0 0 0 18 10A6.3 6.3 0 0 0 6 9A5 5 0 0 0 6 19Z',
    search:'M17 10A7 7 0 1 1 3 10A7 7 0 0 1 17 10M15 15L21 21',tick:'M4 12L9 17L20 6',
    cross:'M6 6L18 18M18 6L6 18',down:'M6 9L12 15L18 9',right:'M9 6L15 12L9 18',
    undo:'M3 9H14A5 5 0 0 1 14 19H10M8 4L3 9L8 14',
    copy:'M9 9H20V21H9ZM5 16H3V3H14V5',flask:'M9 3H15M10 3V9L4 18Q2 21 6 21H18Q22 21 20 18L14 9V3M7 14H17',
    alert:'M12 3L22 20H2ZM12 9V13M12 16V16.3',
    save:'M12 3V15M7 10L12 15L17 10M4 15V20H20V15',plus:'M12 5V19M5 12H19',
    refresh:'M4 11A8 8 0 0 1 18 6L20 9M20 4V9H15M20 13A8 8 0 0 1 6 18L4 15M4 20V15H9',
    list:'M4 6H4.5M9 6H20M4 12H4.5M9 12H20M4 18H4.5M9 18H20',
    note:'M17 3L21 7L8 20L3 21L4 16ZM14 6L18 10',
    bookmark:'M6 3H18V21L12 17L6 21Z',play:'M6 4L19 12L6 20Z',pause:'M8 5V19M16 5V19',
    folder:'M3 5H10L12 8H21V19H3ZM3 10H21',more:'M4 12H5M11 12H12M18 12H19',
    menu:'M3 7H21M3 12H21M3 17H21',archive:'M3 4H21V8H3ZM5 8V20H19V8M10 12H14'
  };
  const i=(name,size=18)=>`<svg aria-hidden="true" class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||''}"/></svg>`;
  const btn=(act,label,cls='btn',value='',attrs='')=>`<button type="button" class="${cls}" data-do="${act}" data-val="${e(value)}" ${attrs}>${label}</button>`;
  const pad=n=>String(n).padStart(2,'0');
  const today=(date=new Date())=>`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
  const diff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
  const plus=(date,amount)=>new Date(Date.parse(date+'T00:00:00Z')+amount*86400000).toISOString().slice(0,10);
  const fmt=iso=>{const d=new Date(iso);return !iso||isNaN(d)?'—':`${today(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
  const steps=[1,3,7,15];
  // A missed review moves subsequent rounds forward by the same amount.
  function nextReview(record) {
    if(!record?.date)return null;
    let base=record.date,last=0;
    for(const step of steps){
      const planned=plus(base,step-last);
      const actual=record.reviews?.[step];
      if(!actual||actual<record.date)return {step,planned};
      base=actual>planned?actual:planned;
      last=step;
    }
    return null;
  }
  const active=(d,s=store.get())=>!s.hideExt || (d.core===undefined?!d.ext:d.core!==null);
  const day=(id,s=store.get())=>{
    const d=days[id];
    return C.role!=='lesson'&&s.hideExt&&d?.core&&typeof d.core==='object'?{...d,...d.core}:d;
  };
  function sequence(s=store.get()) {
    const order=s.mode==='classic'?data.days.map(d=>d.id):data.smoothOrder;
    return s.hideExt?order.filter(id=>active(days[id],s)):order.slice();
  }
  function nearest(s=store.get()){
    if(days[s.n]&&active(days[s.n],s))return s.n;
    const all=sequence({...s,hideExt:false}),at=all.indexOf(s.n);
    return all.slice(Math.max(0,at)).find(id=>active(days[id],s))||sequence(s).at(-1);
  }
  function stats(s=store.get(),date=today()){
    const seq=sequence(s),n=nearest(s),index=seq.indexOf(n),rec=s.completed;
    const done=seq.filter(id=>rec[id]),missing=seq.slice(0,index).filter(id=>!rec[id]);
    const upcoming=done.map(id=>({id,...nextReview(rec[id])})).filter(r=>r.planned).sort((a,b)=>a.planned.localeCompare(b.planned)||a.id-b.id);
    const due=upcoming.filter(r=>r.planned<=date);
    const undated=done.filter(id=>!rec[id].date);
    const activity=new Set(Object.values(rec).flatMap(r=>[r.date,...Object.values(r.reviews||{})]).filter(Boolean));
    let streak=0,from=activity.has(date)?date:plus(date,-1);
    while(activity.has(plus(from,-streak)))streak++;
    return {seq,n,index,done,missing,upcoming,due,undated,streak,date};
  }
  function completion(date=today()){
    return {date,cycle:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),reviews:{}};
  }
  const courseMode=(s=store.get())=>(s.mode==='classic'?'原版 44 周':'循序学习')+(s.hideExt?' · 核心':' · 完整');
  const subject=d=>[...new Set(d.ids.map(k=>books[k]?.book).filter(Boolean))].join('、')||'综合练习';
  const progress=(count,total)=>`<progress value="${count}" max="${total||1}" aria-label="完成 ${count} 节，共 ${total} 节"></progress>`;
  let toastTimer;
  function toast(text){
    const el=$('#toast');el.textContent=text;el.hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3400);
  }
  function modal(title,body,actions='',size=''){
    const el=$('#modal');
    el.className=size;
    el.innerHTML=`<div class="modal-head"><h2 id="modalTitle">${e(title)}</h2>${btn('close',i('cross',22),'icon-btn','','aria-label="关闭窗口"')}</div><div class="modal-body">${body}</div>${actions?`<div class="modal-foot">${actions}</div>`:''}`;
    if(!el.open)el.showModal();
    el.scrollTop=0;
    const initial=$('[autofocus]',el)||$('.modal-head button',el);
    initial.focus({preventScroll:true});
  }
  const close=()=>$('#modal').close();
  const error=err=>modal('暂时无法完成',`<p role="alert">${e(err?.message||err)}</p>`,btn('close','知道了','btn primary'));
  function download(name,text,type='application/json'){
    const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
    const a=document.createElement('a');a.download=name;a.href=url;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
  }
  async function copy(value,label='已复制'){
    try {
      await navigator.clipboard.writeText(value);
      if($('#modal').open){
        let el=$('#copyResult');
        if(!el){el=document.createElement('span');el.id='copyResult';el.className='fine success';el.role='status';($('.modal-foot')||$('.modal-body')).prepend(el)}
        el.textContent=label;
      }else toast(label);
    }catch{
      modal('请手动复制',`<p>浏览器暂时无法写入剪贴板。已选中全文，可长按复制或按 Ctrl + C。</p><textarea readonly id="copyText" rows="8" autofocus>${e(value)}</textarea>`,btn('close','完成','btn primary'));
      $('#copyText').select();
    }
  }
  function options(items,value){
    return items.map(([id,label])=>`<option value="${e(id)}" ${String(id)===String(value)?'selected':''}>${e(label)}</option>`).join('');
  }
  const C=window.Studio={data,store,books,days,lessons,bounds,unitKey,isUnit,parseCode,$,$$,e,D,i,btn,pad,today,diff,plus,fmt,steps,nextReview,active,day,sequence,nearest,stats,completion,courseMode,subject,progress,toast,modal,close,error,download,copy,options,
    actions:{close},views:{},inputs:{},changes:{},keyHandlers:{},get state(){return store.get()},view:'today',role:'main',target:0,
    get id(){return C.role==='main'?nearest():C.target},get current(){return day(C.id)}
  };
})(window);
