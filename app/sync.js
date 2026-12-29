/* CS 自习室 5.0. The browser and the Node service validate the same wire format.
 * An immutable local edit is written before any network request. Concurrent
 * versions of a note remain live until the reader explicitly picks a draft.
 */
(function () {
  'use strict';

  const FORMAT = 'cs-plan-v5';
  // D001–D308 stay fixed. U01–U60 + X01–X84 share the unit namespace above unitBase.
  const DEFAULT_LIMITS = Object.freeze({ unitBase: 1000, unitCount: 60, workshopCount: 84, practiceCount: 150 });
  const positiveInt = key => {
    const s = String(key);
    return /^[1-9]\d*$/.test(s) ? Number(s) : 0;
  };
  const inRange = (key, min, max) => {
    const n = positiveInt(key);
    return n >= min && n <= max;
  };
  function makeBounds(overrides = {}) {
    const unitBase = overrides.unitBase ?? DEFAULT_LIMITS.unitBase;
    const unitCount = overrides.unitCount ?? DEFAULT_LIMITS.unitCount;
    const workshopCount = overrides.workshopCount ?? DEFAULT_LIMITS.workshopCount;
    const practiceCount = overrides.practiceCount ?? DEFAULT_LIMITS.practiceCount;
    const workshopBase = unitBase + unitCount;
    const unitMax = workshopBase + workshopCount;
    const isUnitKey = key => inRange(key, unitBase + 1, unitMax);
    const isPracticeKey = key => inRange(key, 1, practiceCount);
    const formatKey = key => {
      const n = Number(key);
      if (n > workshopBase) return 'X' + String(n - workshopBase).padStart(2, '0');
      if (n > unitBase) return 'U' + String(n - unitBase).padStart(2, '0');
      return 'D' + String(n).padStart(3, '0');
    };
    const parseCode = code => {
      if (typeof code === 'number') return code;
      const m = /^([DUX])(\d+)$/i.exec(String(code).trim());
      if (!m) return 0;
      const kind = m[1].toUpperCase(), n = Number(m[2]);
      return kind === 'D' ? n : kind === 'U' ? unitBase + n : workshopBase + n;
    };
    return Object.freeze({
      unitBase, unitCount, workshopCount, workshopBase, unitMax, practiceCount,
      isUnitKey, isPracticeKey, formatKey, parseCode
    });
  }
  const BOUNDS = makeBounds();
  const unitKey = key => BOUNDS.isUnitKey(key);
  const SETTINGS = {program:'培养路线',n:'主线位置', mode:'学习路线', hideExt:'隐藏拓展', theme:'外观', start:'开始日期'};
  const INTERVALS = ['1', '3', '7', '15'];
  const EPOCH = 'initial';
  const now = () => new Date().toISOString();
  const uid = () => globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const todayStr = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const validDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) && new Date(v+'T00:00:00Z').toISOString().slice(0,10) === v;
  const timestamp = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(v) &&
    Number.isFinite(Date.parse(v));
  const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const token = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v) && !own(Object.prototype,v);
  const clone = v => JSON.parse(JSON.stringify(v));
  function readJSON(input) {
    try {return typeof input==='string' ? JSON.parse(input.replace(/^\uFEFF/,'')) : clone(input);}
    catch {throw Error('文件不是有效的 JSON 备份，原记录未改变。');}
  }
  function readonly(value) {
    if (value && typeof value==='object' && !Object.isFrozen(value)) {
      for (const child of Object.values(value)) readonly(child);
      Object.freeze(value);
    }
    return value;
  }
  const empty = v => !Object.keys(v).length;
  const union = (a,b) => new Set([...Object.keys(a),...Object.keys(b)]);
  const only = (o, keys) => object(o) && Object.keys(o).every(k => keys.includes(k));
  const same = (a,b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' &&
    Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(k => own(b,k) && same(a[k],b[k])));
  const ensure = (test, msg='进度内容异常，为保护原稿已停止写入。') => { if (!test) throw Error(msg); };
  const blank = () => ({
    format:FORMAT, program:'rebuild', n:1, mode:'smooth', hideExt:false, theme:'light', start:'',
    notes:{}, noteTimes:{}, completed:{}, levels:{}, passed:{}
  });

  // Per-field observed-remove registers. A missing head at a known counter is
  // a superseded edit. Keeping that counter prevents stale clients reviving it.
  function joinField(a,b) {
    if (!a || !b || a === b) return a || b;
    const clock={}, live={};
    for (const actor of union(a.clock,b.clock)) {
      const left=a.clock[actor] || 0, right=b.clock[actor] || 0;
      clock[actor]=Math.max(left,right);
      const x=a.live[actor], y=b.live[actor];
      if (left===right && x && y) ensure(same(x,y),'发现版本标识重复，请先导出当前备份。');
      const head = left>right ? x : right>left ? y : x && y;
      if (head) live[actor]=head;
    }
    ensure(!empty(live));
    return {clock,live};
  }
  function join(a,b) {
    const result={...a};
    for (const [path,field] of Object.entries(b)) result[path]=joinField(a[path],field);
    return result;
  }
  function covers(doc,patch) {
    return Object.keys(patch).every(k => doc[k] && same(joinField(doc[k],patch[k]),doc[k]));
  }
  // The counter is logical, never a device's wall clock. Tie-breaking only
  // selects the visible draft. Every other live text is still recoverable.
  function heads(field) {
    if (!field) return [];
    return Object.keys(field.live).sort((a,b) =>
      field.clock[b]-field.clock[a] || (a<b ? -1 : a>b ? 1 : 0)
    ).map(actor => ({actor,seq:field.clock[actor],...field.live[actor]}));
  }
  function write(field,actor,value,date,keep=()=>false) {
    const clock={...field?.clock}, live={};
    for (const [key,head] of Object.entries(field?.live || {})) if (keep(head.value)) live[key]=head;
    if (own(live,actor)) actor=uid();
    let seq=1;
    for (const prev of Object.values(clock)) seq=Math.max(seq,prev+1);
    clock[actor]=seq;
    live[actor]={value,date};
    return {clock,live};
  }
  function label(path, bounds = BOUNDS) {
    const [type,id,round]=path.split('/');
    if (own(SETTINGS,path)) return SETTINGS[path];
    if (type==='legacy') return '旧版附加记录';
    if(type==='passed') return '编程题 '+id+' 通过日期';
    if(type==='levels') return bounds.formatKey(id)+' 学习自评';
    const prefix=bounds.formatKey(id)+' ';
    return prefix+({notes:'笔记',completed:'打卡',reviews:'第 '+round+' 日复习',conflicts:'待对比笔记'}[type] || type);
  }
  function conflicts(doc) {
    const rows=[];
    for (const path of Object.keys(doc).sort()) {
      if (!path.startsWith('notes/')) continue;
      const [a,...rest]=heads(doc[path]), seen=new Set([a.value]);
      for (const b of rest) {
        if (seen.has(b.value)) continue;
        seen.add(b.value);
        rows.push({
          id:[path,a.actor,a.seq,b.actor,b.seq].join(':'),path,label:label(path),
          local:a.value,remote:b.value,date:b.date,localDate:a.date,remoteDate:b.date
        });
      }
    }
    return rows;
  }
  function project(doc) {
    const state=blank();
    for (const [path,field] of Object.entries(doc)) {
      const [kind,id]=path.split('/');
      if (kind==='reviews') continue;
      const {value,date}=heads(field)[0];
      if (kind==='levels'||kind==='passed') {
        if(value!==null) state[kind][id]=value;
      } else if (kind==='notes') {
        if (value!==null) {
          state.notes[id]=value;
          if (date) state.noteTimes[id]=date;
        }
      } else if (kind==='completed') {
        if (!value) continue;
        const reviews={};
        for (const iv of INTERVALS) {
          const entry=heads(doc['reviews/'+id+'/'+iv]).find(h => h.value.cycle===value.cycle);
          if (entry?.value.date) reviews[iv]=entry.value.date;
        }
        state.completed[id]={...value,reviews};
      } else if (kind==='legacy') state.legacy=clone(value);
      else state[path]=value;
    }
    return state;
  }
  function backup(doc) {
    return {...project(doc),conflicts:conflicts(doc)};
  }

  // Completion and review records have different clocks. An offline review
  // can never change a check-in, and only applies to its original cycle.
  function asFields(state) {
    const out={};
    for (const k of Object.keys(SETTINGS)) out[k]=state[k];
    for (const kind of ['levels','passed'])
      for (const [id,item] of Object.entries(state[kind])) out[kind+'/'+id]=item;
    for (const [id,text] of Object.entries(state.notes)) out['notes/'+id]=text;
    for (const [id,c] of Object.entries(state.completed)) {
      out['completed/'+id]={date:c.date,cycle:c.cycle,...(unitKey(id)?{level:c.level}:{})};
      for (const [iv,date] of Object.entries(c.reviews)) out['reviews/'+id+'/'+iv]={cycle:c.cycle,date};
    }
    if (state.legacy) out.legacy=state.legacy;
    return out;
  }
  function diffRecords(doc,before,after,actor,previous={}) {
    const a=asFields(before), b=asFields(after), patch={}, date=now();
    for (const path of union(a,b)) {
      const old=own(previous,path) ? previous[path] : a[path]??null;
      const value=b[path]??null;
      if (same(old,value)) continue;
      if (path.startsWith('reviews/') && !value) {
        // No tombstone is necessary when retiring the whole completion.
        const id=path.split('/')[1];
        if (after.completed[id]?.cycle!==a[path].cycle) continue;
        patch[path]=write(doc[path],actor,{cycle:a[path].cycle,date:''},date);
      } else if (path.startsWith('notes/')) {
        patch[path]=write(doc[path],actor,value,date,v=>v!==old && v!==value);
      } else patch[path]=write(doc[path],actor,value,date);
    }
    return patch;
  }
  function diffView(a,b) {
    function flat(state) {
      const values=asFields(state);
      for (const item of state.conflicts || []) {
        const key='conflicts/'+item.path.slice(6);
        (values[key] ||= []).push(item.remote);
      }
      return values;
    }
    const x=flat(a),y=flat(b),rows=[];
    for (const path of union(x,y)) {
      let before=x[path]??null, after=y[path]??null;
      if (same(before,after)) continue;
      if (path.startsWith('reviews/')) { before=before?.date??null; after=after?.date??null; }
      if (path.startsWith('completed/')) {
        const display=x=>x?.level?x.date+' · '+(x.level===3?'独立完成':'能举一反三'):x?.date??null;
        before=display(before);after=display(after);
      }
      if (same(before,after)) continue;
      const type=before===null ? 'add' : after===null ? 'remove' : 'replace';
      rows.push({path,label:label(path),before,after,type});
    }
    return rows;
  }
  function importedDoc(state,alternatives=[],seed=uid()) {
    const doc={};
    for (const [path,value] of Object.entries(asFields(state))) {
      const when=path.startsWith('notes/') ? state.noteTimes[path.slice(6)]||'' : '';
      doc[path]=write(null,seed,value,when);
    }
    for (const c of alternatives) {
      const active=state.notes[c.path.slice(6)]??null;
      if (active===c.remote || heads(doc[c.path]).some(h=>h.value===c.remote)) continue;
      if (!doc[c.path]) doc[c.path]=write(null,seed,null,c.localDate||'');
      const actor=uid(), field=doc[c.path];
      field.clock[actor]=1;
      field.live[actor]={value:c.remote,date:c.remoteDate||c.date||''};
      field.clock[seed]++;
    }
    return doc;
  }
  function mergeBackup(doc,incoming,otherCycles=[]) {
    const current=project(doc), source=project(incoming), state=clone(current);
    // A blank profile adopts the source preferences. A populated one keeps
    // the reader's current settings, dates and reading position.
    if (empty(doc)) return incoming;
    for(const [id,n] of Object.entries(source.levels)) state.levels[id]=Math.max(n,state.levels[id]||0);
    for(const [id,date] of Object.entries(source.passed)) state.passed[id] ||= date;
    for (const [id,c] of Object.entries(source.completed)) {
      const dest=state.completed[id];
      if (!dest) {state.completed[id]=c;continue;}
      if (unitKey(id)) dest.level=Math.max(c.level,dest.level);
      if (dest.cycle!==c.cycle) {
        // A redo is a new schedule even when both check-ins happened on
        // the same day. Only an undated, unreviewed placeholder is empty.
        if (!dest.date && c.date && empty(dest.reviews)) state.completed[id]=c;
        else if (!empty(c.reviews)) otherCycles.push(+id);
        continue;
      }
      if (!dest.date && c.date) dest.date=c.date;
      for (const [iv,date] of Object.entries(c.reviews))
        if (!dest.reviews[iv] && date>=dest.date) dest.reviews[iv]=date;
    }
    if (source.legacy) {
      const a=current.legacy||{}, b=source.legacy;
      state.legacy={
        learned:[...new Set([...(a.learned||[]),...b.learned])],
        completedDates:{...b.completedDates,...a.completedDates},
        reviewsDone:{...b.reviewsDone,...a.reviewsDone}
      };
    }
    for(const id of Object.keys(state.completed))delete state.levels[id];
    const result={...doc,...diffRecords(doc,current,state,uid())};
    for (const [path,field] of Object.entries(incoming)) {
      if (!path.startsWith('notes/')) continue;
      if (!result[path] || heads(result[path]).every(h=>h.value===null)) {
        const merged=joinField(result[path],field);
        // A manual import can intentionally recover a previously deleted note.
        for (const h of heads(merged)) {
          if (h.value===null && !heads(field).some(x=>x.value===null)) delete merged.live[h.actor];
        }
        result[path]=merged;
      } else {
        // Add the incoming alternatives, keeping the current text in front.
        const current=heads(result[path])[0];
        const copy=clone(result[path]);
        for (const h of heads(field)) {
          if (heads(copy).some(t=>t.value===h.value)) continue;
          const id=uid();
          copy.clock[id]=1;
          copy.live[id]={date:h.date,value:h.value};
        }
        if (!same(copy,result[path])) result[path]=write(copy,uid(),current.value,current.date,v=>v!==current.value);
      }
    }
    return result;
  }

  function codec(data, limits) {
    const bounds=limits ? makeBounds(limits) : BOUNDS;
    const isUnit=bounds.isUnitKey, isPractice=bounds.isPracticeKey;
    const ids=new Set(data.days.map(d=>String(d.id)));
    const books=new Map(data.days.filter(d=>d.main).map(d=>[d.main,String(d.id)]));
    const lesson = id => ids.has(String(id));
    const record = id => lesson(id) || isUnit(id);
    const stamp = (id,c,visible=false) => {
      const unit=isUnit(id);
      return only(c,['cycle','date',...(unit?['level']:[]),...(visible?['reviews']:[])]) && token(c.cycle) &&
        (unit?([3,4].includes(c.level)&&validDate(c.date)):validMonthDay(c.date));
    };
    const validMonthDay = date => date==='' || validDate(date);
    const setting = (key,value) => ({
      program:['quick','rebuild','exam'].includes(value), n:Number.isInteger(value) && lesson(value), mode:value==='smooth'||value==='classic',
      start:validMonthDay(value), theme:value==='light'||value==='dark', hideExt:typeof value==='boolean'
    })[key];
    function checkLegacy(value) {
      ensure(only(value,['learned','completedDates','reviewsDone']) &&
        Array.isArray(value.learned) && value.learned.every(token) &&
        object(value.completedDates) && object(value.reviewsDone),'旧版附加记录格式不完整。');
      for (const [k,v] of Object.entries(value.completedDates)) ensure(lesson(k) && validDate(v));
      for (const [k,v] of Object.entries(value.reviewsDone))
        ensure(/^\d+@(1|3|7|15)$/.test(k) && lesson(k.split('@')[0]) && validDate(v));
    }
    function checkPublic(state) {
      ensure(only(state,['format',...Object.keys(SETTINGS),'notes','noteTimes','completed','legacy','levels','passed']) &&
        state.format===FORMAT && object(state.notes) && object(state.noteTimes) && object(state.completed) && object(state.levels) && object(state.passed),
        '备份缺少必要内容或包含无法识别的字段，已停止导入。');
      for (const k of Object.keys(SETTINGS)) ensure(setting(k,state[k]),'请检查备份中的「'+SETTINGS[k]+'」。');
      for (const [id,v] of Object.entries(state.levels)) ensure(isUnit(id) && [1,2].includes(v),'单元掌握程度无效。');
      for (const [id,v] of Object.entries(state.passed)) ensure(isPractice(id) && validDate(v),'编程练习记录无效。');
      for (const [id,v] of Object.entries(state.notes)) ensure(record(id) && typeof v==='string','笔记的课号或内容无效。');
      for (const [id,v] of Object.entries(state.noteTimes))
        ensure(own(state.notes,id) && timestamp(v),'笔记修改时间无效。');
      for (const [id,c] of Object.entries(state.completed)) {
        ensure(record(id) && stamp(id,c,true) && only(c.reviews,INTERVALS),'请检查第 '+id+' 课的打卡批次和日期。');
        for (const value of Object.values(c.reviews)) ensure(validDate(value),'第 '+id+' 课的复习日期无效。');
      }
      if (own(state,'legacy')) checkLegacy(state.legacy);
      return state;
    }
    function checkDoc(doc) {
      ensure(object(doc));
      for (const [path,field] of Object.entries(doc)) {
        ensure(only(field,['clock','live']) && object(field.clock) && object(field.live) && !empty(field.live));
        const [k,id,iv]=path.split('/');
        const valid=own(SETTINGS,path) || path==='legacy' ||
          (/^levels\/\d+$/.test(path) && isUnit(id)) ||
          (/^passed\/\d+$/.test(path) && isPractice(id)) ||
          (/^(notes|completed)\/\d+$/.test(path) && record(id)) ||
          (/^reviews\/\d+\/\d+$/.test(path) && record(id) && INTERVALS.includes(iv));
        ensure(valid);
        for (const [key,seq] of Object.entries(field.clock))
          ensure(token(key) && Number.isSafeInteger(seq) && seq>0 && seq<Number.MAX_SAFE_INTEGER);
        for (const [key,v] of Object.entries(field.live)) {
          ensure(own(field.clock,key) && only(v,['date','value']) && (v.date==='' || timestamp(v.date)));
          const value=v.value;
          if (k==='notes') ensure(value===null || typeof value==='string');
          else if (k==='levels') ensure(value===null || [1,2].includes(value));
          else if (k==='passed') ensure(value===null || validDate(value));
          else if (k==='completed') ensure(value===null || stamp(id,value));
          else if (k==='reviews') ensure(only(value,['cycle','date']) && token(value.cycle) && validMonthDay(value.date));
          else if (k==='legacy') checkLegacy(value);
          else ensure(setting(k,value));
        }
      }
      return doc;
    }

    // Wire records omit the visible note text, already present in state.notes.
    // Export files stay independent of internal clocks and database generations.
    function encode(doc) {
      const state=project(doc), meta={...doc};
      for (const [path,field] of Object.entries(doc)) {
        if (!path.startsWith('notes/')) continue;
        const head=heads(field)[0];
        if (head.value!==null) {
          meta[path]={clock:field.clock,live:{...field.live,[head.actor]:{date:head.date}}};
        }
      }
      return {...state,_sync:meta};
    }
    function decode(raw) {
      ensure(object(raw?._sync),'缺少同步版本记录，已停止写入。');
      if(raw.format==='cs-plan-v3')raw={...raw,format:'cs-plan-v4',levels:{},passed:{}};
      if(raw.format==='cs-plan-v4')raw={...raw,format:FORMAT,program:'rebuild'};
      const {_sync,...visible}=raw;
      checkPublic(visible);
      const doc=clone(_sync);
      for (const [path,field] of Object.entries(doc)) {
        if (!path.startsWith('notes/') || !object(field?.live)) continue;
        for (const v of Object.values(field.live))
          if (object(v) && !own(v,'value')) v.value=visible.notes[path.slice(6)];
      }
      checkDoc(doc);
      ensure(same(encode(doc),raw),'进度和版本记录不一致，已停止写入。');
      return doc;
    }
    function legacy(raw,seed) {
      const old=raw.format==='cs-plan-v1';
      const input=old ? raw.state : raw;
      const learned=old ? (raw.learned??input?.learned??[]) : input.learned;
      ensure(object(input) && Array.isArray(input.done) && Array.isArray(learned) &&
        Number.isInteger(input.n) && object(input.notes??{}),'旧备份缺少主线位置、打卡或分册记录。');
      const state=blank();
      for (const k of Object.keys(SETTINGS)) if (own(input,k)) state[k]=input[k];
      if (old) state.mode='classic';
      const extra={learned:[],completedDates:{},reviewsDone:{}};
      const makeup=new Set();
      for (const id of input.done) {
        ensure(Number.isInteger(id) && lesson(id),'打卡记录含未知课号 '+String(id)+'，请核对原文件。');
        makeup.add(String(id));
      }
      for (const code of learned) {
        ensure(token(code),'分册编号无效，已停止导入。');
        if (books.has(code)) makeup.add(books.get(code));
        else extra.learned.push(code);
      }
      for (const id of makeup) state.completed[id]={date:'',cycle:seed+'-'+id,reviews:{}};
      for (const [id,v] of Object.entries(input.notes||{})) {
        ensure(lesson(id) && typeof v==='string','旧笔记的课号或内容无效。');
        state.notes[id]=v;
        const t=input.revisions?.['notes/'+id];
        if (Number.isSafeInteger(t) && t>1 && t<=253402300799999) state.noteTimes[id]=new Date(t).toISOString();
      }
      ensure(object(input.completedDates??{}) && object(input.reviewsDone??{}),'旧备份的日期格式无效。');
      for (const [id,v] of Object.entries(input.completedDates||{})) {
        ensure(lesson(id) && validDate(v),'旧版完成日期无效。');
        if (state.completed[id]) state.completed[id].date=v;
        else extra.completedDates[id]=v;
      }
      for (const [key,date] of Object.entries(input.reviewsDone||{})) {
        const [id,iv]=key.split('@'), c=state.completed[id];
        ensure(/^\d+@(1|3|7|15)$/.test(key) && lesson(id) && validDate(date),'旧版复习记录无效。');
        if (c && date>=c.date) c.reviews[iv]=date;
        else extra.reviewsDone[key]=date;
      }
      if (extra.learned.length || !empty(extra.completedDates) || !empty(extra.reviewsDone)) state.legacy=extra;
      return importedDoc(checkPublic(state),[],seed);
    }
    function parse(input,seed=uid()) {
      let raw=readJSON(input);
      if (raw?.format==='cs-plan-v1' || raw?.format==='cs-plan-v2') return legacy(raw,seed);
      if(raw?.format==='cs-plan-v3')raw={...raw,format:'cs-plan-v4',levels:{},passed:{}};
      if(raw?.format==='cs-plan-v4')raw={...raw,format:FORMAT,program:'rebuild'};
      ensure(raw?.format===FORMAT,'请选择自习室 1.0 至 5.0 的 JSON 备份。');
      if (own(raw,'_sync')) raw=backup(decode(raw));
      const {conflicts:others=[],...state}=raw;
      if (!own(state,'noteTimes')) state.noteTimes={};
      checkPublic(state);
      ensure(Array.isArray(others),'待对比笔记的格式无效。');
      for (const c of others) {
        ensure(/^notes\/\d+$/.test(c?.path) && record(c.path.slice(6)) &&
          (state.notes[c.path.slice(6)]??null)===c.local && (typeof c.remote==='string' || c.remote===null) &&
          ['date','localDate','remoteDate'].every(k=>!c[k] || timestamp(c[k])),'待对比笔记缺少原稿，已停止导入。');
      }
      return importedDoc(state,others,seed);
    }
    return {checkPublic,checkDoc,encode,decode,parse,backup,covers};
  }

  function create(data) {
    const model=codec(data), actor=uid();
    const marker=globalThis.document?.documentElement?.dataset?.service;
    const service=marker==='private' || marker==='local' ? marker : 'file';
    const onlineMode=service!=='file';
    const prefix='csStudio5:'+service+':', listeners=new Set(), previews=new WeakMap();
    const watchers=[], emergency=new Map();
    let base={version:0,generation:EPOCH,date:'',doc:{}}, doc={}, view=blank(), loose={};
    let known=[], readError='', writeError='', lastLocal='', lastSync='';
    let remote=onlineMode ? 'syncing' : 'local', remoteError='', running=null, timer, poll, closed=false;
    let recovered=0, busy=false;
    const pending = () => onlineMode && !same(doc,base.doc);
    const unsafe = () => !empty(loose) || emergency.size>0;
    function status() {
      const localError=readError || writeError || (unsafe()?'本机尚有未保存的草稿，请立即导出。':'');
      return {
        service,local:localError?'error':'ok',localError,lastLocal,remote,remoteError,lastSync,
        revision:base.version,generation:base.generation,pending:pending(),unsafe:unsafe(),conflicts:conflicts(doc).length,recovered
      };
    }
    function notify() {
      if (closed) return;
      const s=status();
      for (const fn of listeners) fn(view,s);
    }
    function update(value) {doc=value;view=readonly(project(doc));}
    function keys() {
      const names=[];
      for (let i=0;i<localStorage.length;i++) {
        const k=localStorage.key(i);
        if (k?.startsWith(prefix)) names.push(k.slice(prefix.length));
      }
      return names;
    }
    const read = name => JSON.parse(localStorage.getItem(prefix+name) || 'null');
    function save(name,record) {
      try {
        localStorage.setItem(prefix+name,JSON.stringify(record));
        lastLocal=now();writeError='';
        return true;
      } catch {
        writeError='浏览器存储空间不足或禁止写入，请先导出备份，再释放空间或允许本机存储。';
        return false;
      }
    }
    function remove(name) {
      try {localStorage.removeItem(prefix+name);}
      catch {writeError='本机无法清理已保存的旧版本。';}
    }
    const cacheKey = row => 'C:'+row.version+':'+row.generation;
    // Never write a stale whole-document draft over another tab. Every batch
    // has a fresh key, and only batches causally contained in a successful
    // write or an acknowledged checkpoint can be collected.
    function persist(changes) {
      loose=join(loose,changes);
      if (empty(loose)) return;
      const name='D:'+uid(), item={generation:base.generation,changes:loose,date:now()};
      if (!save(name,item)) return;
      loose={};
      known=known.filter(old=>{
        if (old.generation!==item.generation || !covers(item.changes,old.changes)) return true;
        remove(old.name);
        return false;
      });
      known.push({...item,name});
    }
    function disk() {
      try {
        const caches=[], drafts=[], files=keys();
        for (const name of files) {
          if (!/^[CD]:/.test(name)) continue;
          const item=read(name);
          if (!item) continue; // Compacted concurrently by another tab.
          ensure(token(item.generation) && timestamp(item.date));
          if (name.startsWith('C:')) {
            ensure(Number.isSafeInteger(item.version) && item.version>=0 && name===cacheKey(item));
            model.checkDoc(item.doc);
            caches.push(item);
          } else {
            model.checkDoc(item.changes);
            drafts.push({...item,name});
          }
        }
        readError='';
        recovered=new Set([...files.filter(k=>k.startsWith('H:offline-')),...emergency.keys()]).size;
        return {caches,drafts};
      } catch {
        readError='本机记录无法读取，请检查浏览器权限和存储。原始记录仍保留在浏览器中。';
        return null;
      }
    }
    function snapshot(value,kind,revision,id='local-'+uid()) {
      const entry={id,kind,revision,date:now(),state:backup(value)};
      let key='H:'+id;
      if (kind==='offline') {
        // Two tabs might have observed the same last batch but have distinct
        // in-memory drafts. Never overwrite either recovery file.
        let existing;
        try {existing=read(key);} catch {}
        if (existing && same(existing.state,entry.state)) return true;
        const prior=emergency.get(key);
        if (prior && same(prior.state,entry.state)) return false;
        if (existing || prior) {
          entry.id='offline-'+uid();
          key='H:'+entry.id;
        }
      }
      if (save(key,entry)) return true;
      if (kind==='offline') emergency.set(key,entry);
      return false;
    }
    function retryLocal() {
      if (!empty(loose)) persist({});
      for (const [key,entry] of emergency) if (save(key,entry)) emergency.delete(key);
    }
    function exportFile() {
      const file=backup(doc);
      // If storage was blocked during a generation change the old unsent
      // state is only in RAM. One emergency export must include it as well.
      if (emergency.size) file.offlineCopies=[...emergency.values()];
      return JSON.stringify(file,null,2);
    }
    function refresh(incoming=null,retired=null) {
      const info=disk();
      const caches=info?.caches||[], drafts=info?.drafts||[];
      let next=base;
      for (const candidate of caches) {
        if (candidate.version>next.version || (candidate.version===next.version && candidate.date>next.date))
          next=candidate;
      }
      if (incoming && incoming.version>=next.version) next=incoming;
      const switched=next.generation!==base.generation;
      const orphans=new Map();
      let merged=next.doc, durable=caches.some(c=>cacheKey(c)===cacheKey(next));
      if (!switched) merged=join(merged,doc);
      else if (!retired && !same(doc,base.doc)) orphans.set(base.generation,doc);

      for (const draft of drafts) {
        if (retired?.has(draft.name)) continue;
        if (draft.generation===next.generation) merged=join(merged,draft.changes);
        else {
          const prev=orphans.get(draft.generation) ||
            caches.filter(c=>c.generation===draft.generation).sort((a,b)=>b.version-a.version)[0]?.doc || {};
          orphans.set(draft.generation,join(prev,draft.changes));
        }
        if (draft.date>lastLocal) lastLocal=draft.date;
      }
      // Old editors can upload neither pre-restore fields nor delayed reviews
      // into the replacement. Unsent changes go into a separate local file.
      const quarantined=new Set();
      for (const [generation,old] of orphans) {
        const oldBase=caches.filter(c=>c.generation===generation).sort((a,b)=>b.version-a.version)[0];
        const batch=drafts.filter(d=>d.generation===generation).map(d=>d.name.slice(2)).sort().at(-1);
        const id='offline-'+generation+'-'+(batch||actor);
        if (!same(oldBase?.doc,old)) {
          if (!snapshot(old,'offline',oldBase?.version??base.version,id)) continue;
        }
        quarantined.add(generation);
      }
      if (!durable && (incoming || next.version>0) && info) durable=save(cacheKey(next),next);
      if (switched || covers(next.doc,loose)) loose={};
      known=[];
      if (durable && emergency.size===0) {
        for (const c of caches) if (cacheKey(c)!==cacheKey(next) && c.version<next.version) remove(cacheKey(c));
      }
      for (const draft of drafts) {
        const done=retired?.has(draft.name) || quarantined.has(draft.generation) ||
          (draft.generation===next.generation && covers(next.doc,draft.changes));
        if (done && durable) remove(draft.name);
        else known.push(draft);
      }
      base=next;
      if (orphans.size) {
        try {recovered=new Set([...keys().filter(k=>k.startsWith('H:offline-')),...emergency.keys()]).size;}
        catch {recovered=Math.max(recovered,emergency.size);}
      }
      if (base.date>lastLocal && durable) lastLocal=base.date;
      if (base.date>lastSync && onlineMode) lastSync=base.date;
      update(merged);
    }
    function apply(patch) {
      if (empty(patch)) return view;
      update({...doc,...patch});
      persist(patch);
      notify();
      schedule();
      return view;
    }
    function change(fn,previous={}) {
      const draft=clone(view);
      fn(draft);
      for (const id of Object.keys(draft.noteTimes)) if (!own(draft.notes,id)) delete draft.noteTimes[id];
      model.checkPublic(draft);
      return apply(diffRecords(doc,view,draft,actor,previous));
    }
    function editNote(id,text,previousText,expectedGeneration=base.generation) {
      ensure(expectedGeneration===base.generation,'进度已被替换，已暂停写入旧稿。请切到新进度后再编辑。');
      ensure(typeof text==='string' && (unitKey(id)||data.days.some(d=>String(d.id)===String(id))),'笔记课号无效。');
      const old=typeof previousText==='string' ? {['notes/'+id]:previousText||null} : {};
      return change(draft=>{
        if (text!=='') draft.notes[id]=text;
        else delete draft.notes[id];
      },old);
    }
    function resolve(id,choice) {
      refresh();
      const item=conflicts(doc).find(c=>c.id===id);
      ensure(item,'这条笔记已变化，请重新核对两份原稿。');
      const value=choice==='local'?item.local:choice==='remote'?item.remote:choice?.value;
      ensure(value===null || typeof value==='string','请选择原稿或输入合并后的文本。');
      return apply({[item.path]:write(doc[item.path],actor,value,now(),
        v=>v!==item.local && v!==item.remote && v!==value)});
    }

    const etag = row => '"cs5-'+row.generation+'-'+row.version+'"';
    async function request(path,options={}) {
      let response;
      try {
        response=await fetch(path,{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(12000),...options});
      } catch {
        throw Object.assign(Error('暂时连不上服务，请检查网络并重试。'),{network:true});
      }
      if (response.status===409 || response.status===304) return response;
      if (!response.ok) {
        const reason={
          401:'请重新登录私人服务。',403:'没有访问权限，请检查登录或站点地址。',
          404:'找不到这份备份，请重开历史列表。',413:'备份超过服务器单次写入上限，请先导出原稿。',
          422:'服务器拒绝了不完整的记录，请导出原稿并检查备份版本。'
        }[response.status];
        throw Error(reason || '服务读写失败（HTTP '+response.status+'），请稍后重试。');
      }
      return response;
    }
    async function latest() {
      const cached=base;
      const headers=cached.date ? {'If-None-Match':etag(cached)} : {};
      const res=await request('/api/progress',{headers});
      if (res.status===304) return cached;
      const row=await res.json();
      ensure(Number.isSafeInteger(row?.version) && row.version>=0 && token(row.generation) &&
        (row.version===0 ? row.state===null : !!row.state),'服务器进度无法识别，已停止写入。');
      ensure(row.version>=cached.version,'服务器版本早于本机已确认的记录，已停止写入。请先导出备份。');
      return {version:row.version,generation:row.generation,date:now(),doc:row.state?model.decode(row.state):{}};
    }
    async function submit(action,value,source) {
      const {version,generation}=source;
      const res=await request('/api/progress',{
        method:'PUT',headers:{'Content-Type':'application/json','If-Match':etag(source)},
        body:JSON.stringify({version,generation,action,state:model.encode(value)})
      });
      if (res.status===409) return null;
      const row=await res.json();
      ensure(Number.isSafeInteger(row?.version) && row.version>=version && token(row.generation) &&
        (action==='restore' ? row.generation!==generation : row.generation===generation),
        '未收到有效的保存确认，请重新同步。');
      return {version:row.version,generation:row.generation,date:now(),doc:value};
    }
    function failure(error) {
      remote=error.network ? 'offline' : 'error';
      remoteError=error.message || '同步失败，请先导出原稿。';
    }
    function schedule() {
      if (!onlineMode || closed || !globalThis.setTimeout) return;
      clearTimeout(timer);
      timer=setTimeout(()=>sync(),600);
    }
    async function run() {
      retryLocal();
      refresh();
      if (!onlineMode) return;
      remote='syncing';remoteError='';notify();
      for (let attempt=0;attempt<5;attempt++) {
        refresh(await latest());
        if (pending()) {
          const ack=await submit('sync',doc,base);
          if (!ack) continue;
          refresh(ack);
          if (pending()) continue;
        }
        remote='online';lastSync=now();
        return;
      }
      schedule();
      throw Error('其他设备也在写入，已保留本页修改，稍后再次同步。');
    }
    function sync() {
      if (running) return running;
      if (closed || busy) return Promise.resolve(status());
      if (timer) clearTimeout(timer);
      running=Promise.resolve().then(run).catch(error=>{
        if (onlineMode) failure(error);
        else readError=error.message;
      }).then(()=>{
        running=null;
        notify();
        return status();
      });
      return running;
    }
    async function preview(raw) {
      const source=readJSON(raw),copies=[];
      if ([FORMAT,'cs-plan-v3','cs-plan-v4'].includes(source?.format) && own(source,'offlineCopies')) {
        ensure(Array.isArray(source.offlineCopies),'离线稿备份格式异常。');
        for (const entry of source.offlineCopies) {
          ensure(entry?.kind==='offline' && Number.isSafeInteger(entry.revision) && entry.revision>=0,'离线稿版本异常。');
          copies.push({doc:model.parse(entry.state),revision:entry.revision});
        }
        delete source.offlineCopies;
      }
      const selected=model.parse(source);
      await sync();
      const otherCycles=[];
      const before=backup(doc), state=backup(selected), merged=mergeBackup(doc,selected,otherCycles);
      const online=!onlineMode || (remote==='online' && !pending());
      const warnings=[];
      const undated=Object.keys(state.completed).filter(id=>!state.completed[id].date).map(Number);
      const longNotes=Object.keys(state.notes).filter(id=>state.notes[id].length>6000).map(Number);
      for (const c of state.conflicts) if (c.remote?.length>6000 && !longNotes.includes(+c.path.slice(6)))
        longNotes.push(+c.path.slice(6));
      if (!online) warnings.push('服务尚未连通或仍有待提交的修改。暂时只能预览，请联网同步后重新核对。');
      if (undated.length) warnings.push(undated.length+' 课缺少完成日期，保留打卡，补记后再排复习。课号 '+undated.join('、')+'。');
      if (longNotes.length) warnings.push('第 '+longNotes.join('、')+' 课的笔记超过 6,000 字，将完整保留。');
      if (state.legacy) warnings.push('非正文分册或未对应当前打卡的日期保存在旧版附加记录中，不计入复习。');
      if (state.conflicts.length) warnings.push('备份中有 '+state.conflicts.length+' 份待对比笔记，将一并保留。');
      if (copies.length) warnings.push('备份另含 '+copies.length+' 份未能写入的离线稿，确认后将单独保存在本机历史中。');
      if (before.conflicts.length) warnings.push('当前还有待对比笔记，完整替换后可在恢复前快照查阅原稿。');
      const result={
        state,before,online,revision:base.version,warnings,missingDates:undated.length,undated,longNotes,
        changes:diffView(before,state),mergeChanges:diffView(before,backup(merged)),
        mergeConflicts:conflicts(merged).length,otherCycles
      };
      previews.set(result,{selected,merged,copies,before:doc,version:base.version,generation:base.generation,online});
      return result;
    }
    async function execute(previewResult,action) {
      const plan=previews.get(previewResult);
      ensure(plan,'请先预览备份，再确认操作。');
      ensure(plan.online,'当前仅能预览，请联网后重新核对差异。');
      if (running) await running;
      ensure(!busy,'正在提交，请稍等。');
      refresh();
      const stale='预览后进度已有变化，请重新预览并核对差异。';
      ensure(plan.version===base.version && plan.generation===base.generation && same(plan.before,doc),stale);
      const target=action==='restore'?plan.selected:plan.merged;
      busy=true;
      try {
        for (const copy of plan.copies)
          ensure(snapshot(copy.doc,'offline',copy.revision,'offline-'+uid()),'空间不足，离线稿副本未存入历史。请先保留原文件，尚未改动当前进度。');
        if (onlineMode) {
          remote='syncing';remoteError='';notify();
          const ack=await submit(action,target,base);
          if (!ack) {
            previews.delete(previewResult);
            throw Error(stale);
          }
          refresh(ack);
          remote='online';lastSync=now();
        } else {
          ensure(!readError,'本机记录无法完整读取，已停止替换。');
          ensure(snapshot(doc,'before-'+action,base.version),'恢复前快照未能保存，原记录保持不变。');
          const next={doc:target,version:base.version+1,generation:uid(),date:now()};
          ensure(save(cacheKey(next),next),'本机存储空间不足，原记录保持不变。请先导出备份。');
          refresh(next,new Set(known.map(row=>row.name)));
        }
        previews.delete(previewResult);
        return view;
      } catch (error) {
        if (onlineMode) failure(error);
        throw error;
      } finally {
        busy=false;
        notify();
        if (pending()) schedule();
      }
    }

    function localHistory() {
      const rows=new Map(emergency);
      try {
        for (const key of keys()) if (key.startsWith('H:')) {
          const entry=read(key);
          if (entry) rows.set(key,entry);
        }
      } catch {readError='本机历史暂时无法读取。';}
      return [...rows.values()];
    }
    async function history() {
      let list=localHistory().map(({state,...meta})=>meta);
      if (onlineMode) {
        try {
          const rows=await (await request('/api/history')).json();
          ensure(Array.isArray(rows),'无法识别服务器历史列表。');
          list=list.concat(rows);
        } catch(error) {
          failure(error);notify();
          if (!list.length) throw error;
        }
      }
      return list.sort((a,b)=>b.date.localeCompare(a.date) || b.revision-a.revision);
    }
    async function downloadHistory(id) {
      const key=String(id);
      if (/^(local|offline)-/.test(key)) {
        const entry=localHistory().find(e=>e.id===key);
        ensure(entry,'本机快照不存在。');
        return JSON.stringify(entry.state,null,2);
      }
      ensure(onlineMode && /^(?:(?:daily|before-restore|before-merge)-)?\d+$/.test(key),'备份编号无效。');
      const response=await request('/api/history/'+key);
      return response.text();
    }
    function observe(target,name,handler) {
      if (!target?.addEventListener) return;
      target.addEventListener(name,handler);
      watchers.push(()=>target.removeEventListener?.(name,handler));
    }
    function close() {
      closed=true;listeners.clear();
      for (const dispose of watchers) dispose();
      if (timer) clearTimeout(timer);
      if (poll) clearInterval(poll);
    }
    const api={
      get:()=>view, status, change, editNote, sync, close, preview, history, downloadHistory,
      export:exportFile,
      conflicts:()=>conflicts(doc),resolve,
      subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
      previewHistory:async id=>preview(await downloadHistory(id)),
      restore:plan=>execute(plan,'restore'), merge:plan=>execute(plan,'merge')
    };

    refresh();
    // Legacy storage is read once in file mode. There is no credential store
    // and no mirror an older application can write back into this generation.
    if (!onlineMode && !base.version && empty(doc) && !readError) {
      try {
        const state=JSON.parse(localStorage.getItem('csStudio2State')||'null');
        const calendar=state ? null : JSON.parse(localStorage.getItem('csStudyCalendar2')||'null');
        const learned=state ? null : JSON.parse(localStorage.getItem('csStudy01')||'null');
        if (state || calendar || learned) {
          const old=state || {format:'cs-plan-v1',state:{n:1,done:[],notes:{},...calendar},learned:learned||[]};
          apply(model.parse(old,'legacy'));
        }
      } catch {readError='旧版记录无法自动读取，已保留原文件，请手动导入 JSON。';}
    }
    observe(globalThis.window,'storage',e=>{
      if (e.key && !e.key.startsWith(prefix)) return;
      refresh();notify();
      if (pending()) schedule();
    });
    observe(globalThis.window,'beforeunload',e=>{
      if (unsafe()) {e.preventDefault();e.returnValue='';}
    });
    observe(globalThis.window,'focus',sync);
    observe(globalThis.window,'pageshow',sync);
    observe(globalThis.document,'visibilitychange',()=>{if (!document.hidden) sync();});
    if (onlineMode) {
      // A short, conditional write can outlive a tab closed during the 600ms note debounce.
      // The local draft stays pending until a normal sync actually observes its version.
      observe(globalThis.window,'pagehide',()=>{
        if(closed||!pending()||!base.date)return;
        try {
          const body=JSON.stringify({version:base.version,generation:base.generation,action:'sync',state:model.encode(doc)});
          if(new Blob([body]).size>60000)return;
          void request('/api/progress',{method:'PUT',keepalive:true,body,
            headers:{'Content-Type':'application/json','If-Match':etag(base)}}).catch(()=>{});
        }catch{ /* Large or offline drafts resume from the local log on next visit. */ }
      });
      observe(globalThis.window,'online',sync);
      observe(globalThis.window,'offline',()=>{remote='offline';remoteError='已离线，联网后自动重试。';notify();});
      if (globalThis.setInterval) poll=setInterval(()=>{if(!globalThis.document?.hidden) sync();},15000);
      sync();
    }
    return api;
  }

  if (typeof window!=='undefined') window.CS_SYNC=Object.freeze({create,todayStr,validDate,bounds:BOUNDS,makeBounds});
  if (typeof module!=='undefined' && module.exports) module.exports={codec,bounds:BOUNDS,makeBounds};
})();
