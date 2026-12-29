(function (global) {
  'use strict';
  // A deliberately small language. All user programs become data, never JavaScript.
  const limits=Object.freeze({source:16000,tokens:5000,input:4096,output:4096,steps:180000,cells:65536,depth:96});
  class Problem extends Error {
    constructor(line,message) {super(message);this.line=line;}
  }
  function fail(t,msg){throw new Problem(t?.line||0,msg);}
  function failure(err) {
    if(err instanceof Problem)return {ok:false,line:err.line,error:err.message,output:''};
    return {ok:false,line:0,error:'表达式或调用层次太深，试着分成几个步骤。',output:''};
  }
  const keywords=new Set('int void if else while do for break continue return switch case default struct union enum char float double bool long short unsigned signed static extern const goto sizeof typedef register volatile auto'.split(' '));
  const builtins=new Set(['scanf','printf','putchar','puts']);
  const assign=new Set(['=','+=','-=','*=','/=','%=']);
  const precedence=new Map(['||','&&','== !=','< > <= >=','+ -','* / %'].flatMap((g,k)=>g.split(' ').map(op=>[op,k+1])));
  const pairs=new Set('++ -- += -= *= /= %= <= >= == != && ||'.split(' '));
  function lex(source){
    if(typeof source!=='string'||source.length>limits.source)fail(null,'一份程序最多 16,000 个字符，请缩短后再试。');
    source=source.replace(/\r\n?/g,'\n');
    const out=[];
    let pos=0,line=1;
    function push(k,v,value){
      if(out.length>=limits.tokens)fail({line},'程序太长，请减少重复的代码。');
      out.push({k,v,value,line});
    }
    const escapes=new Map([['n','\n'],['t','\t'],['r','\r'],["'","'"],['"','"'],['\\','\\']]);
    while(pos<source.length){
      const c=source[pos],two=source.slice(pos,pos+2);
      if(/\s/.test(c)){if(c==='\n')line++;pos++;continue;}
      if(two==='//'){while(pos<source.length&&source[pos]!=='\n')pos++;continue;}
      if(two==='/*'){
        const end=source.indexOf('*/',pos+2);
        if(end<0)fail({line},'这段注释少了结尾的 */。');
        while(pos<end){if(source[pos]==='\n')line++;pos++;}
        pos+=2;continue;
      }
      if(c==='#'){
        const start=pos;
        while(pos<source.length&&source[pos]!=='\n')pos++;
        if(!/^#\s*include\s*<stdio\.h>\s*(?:\/\/.*)?$/.test(source.slice(start,pos)))fail({line},'这里仅支持 #include <stdio.h>，不支持宏或其他头文件。');
        continue;
      }
      if(c==='"'||c==="'"){
        pos++;
        let s='';
        while(pos<source.length&&source[pos]!==c&&source[pos]!=='\n'){
          let ch=source[pos++];
          if(ch==='\\'){
            const code=source[pos++];
            if(!escapes.has(code))fail({line},'转义字符无法识别，换行请写 \\n。');
            ch=escapes.get(code);
          }
          s+=ch;
        }
        if(source[pos]!==c)fail({line},'引号没有闭合。字符串中的换行请写成 \\n。');
        pos++;
        if(c==="'"){
          if(s.length!==1||s.charCodeAt(0)>127)fail({line},'单引号只能包一个 ASCII 字符。字符串请用双引号。');
          push('num','字符',s.charCodeAt(0));
        } else push('str','字符串',s);
        continue;
      }
      if(/[0-9]/.test(c)){
        const start=pos++;
        while(pos<source.length&&/[0-9]/.test(source[pos]))pos++;
        const v=source.slice(start,pos);
        if(v.length>1&&v[0]==='0')fail({line},'请用十进制整数，删掉前面的 0。');
        push('num',v,Number(v));continue;
      }
      if(/[A-Za-z_]/.test(c)){
        const start=pos++;
        while(pos<source.length&&/\w/.test(source[pos]))pos++;
        const v=source.slice(start,pos);push(keywords.has(v)?'kw':'id',v);continue;
      }
      if(pairs.has(two)){push('op',two);pos+=2;continue;}
      if('()[]{},;+-*/%&!=<>?:'.includes(c)){push('op',c);pos++;continue;}
      fail({line},`未识别「${c}」，请检查英文标点。这里仅支持整数运算。`);
    }
    push('end','文件结尾');return out;
  }
  function parse(source){
    const tokens=lex(source),functions=new Map(),calls=[];
    let cur=0,depth=0,loops=0,retType='',scopes=[];
    const peek=()=>tokens[cur],next=()=>tokens[cur++],at=s=>peek().v===s,take=s=>at(s)&&next();
    function expect(s){
      if(at(s))return next();
      if(s===';'&&cur&&peek().line>tokens[cur-1].line)fail(tokens[cur-1],'行尾可能少了分号 ;。');
      fail(peek(),`这里需要 ${s}，实际读到「${peek().v}」。`);
    }
    function name(){if(peek().k!=='id')fail(peek(),'这里需要英文变量名或函数名。');return next();}
    function enter(t){if(++depth>limits.depth)fail(t,'嵌套太深，试着把这部分拆为几个步骤。');}
    function declare(t,array){
      const scope=scopes.at(-1);
      if(scope.has(t.v)||builtins.has(t.v))fail(t,`${t.v} 已有定义，请换个名字。`);
      scope.set(t.v,array);
    }
    function expr(min=0){
      const t=peek();enter(t);
      let x;
      if(take('(')){x=expr();expect(')');}
      else if(t.k==='num'||t.k==='str'){next();x={...t,op:t.k};}
      else if(['!','-','+','++','--','&'].includes(t.v)){
        next();x={...t,op:'prefix',a:expr(7)};
        if(['++','--','&'].includes(t.v))checkTarget(x.a);
      }
      else if(t.k==='id'){
        next();
        const scope=scopes.findLast(s=>s.has(t.v));
        if(take('(')){
          if(scope)fail(t,`${t.v} 是变量，不能当作函数调用。`);
          const args=[];
          if(!at(')'))do{args.push(expr());}while(take(','));
          expect(')');x={...t,op:'call',args};calls.push(x);
        }else{
          if(!scope)fail(t,`还没声明 ${t.v}。检查拼写，或在使用前用 int 声明。`);
          x={...t,op:'ref',array:scope.get(t.v)};
          if(take('[')){
            if(!x.array)fail(t,`${t.v} 没有被声明成数组。`);
            x.index=expr();expect(']');
          }
        }
      }else fail(t,`这里需要数值、变量或函数调用，读到了「${t.v}」。`);
      if(at('++')||at('--')){checkTarget(x);x={...next(),op:'post',a:x};}
      while((precedence.get(peek().v)||0)>=Math.max(1,min)){
        const op=next();
        x={...op,op:'binary',a:x,b:expr(precedence.get(op.v)+1)};
      }
      if(min===0&&take('?')){
        const a=expr();expect(':');x={...t,op:'choose',test:x,a,b:expr()};
      }
      if(min===0&&assign.has(peek().v)){
        checkTarget(x);
        const op=next();x={...op,op:'assign',a:x,b:expr()};
      }
      depth--;return x;
    }
    function checkTarget(x){
      if(x.op!=='ref'||(x.array&&!x.index))fail(x,'需要一个可写的变量或数组元素。判断相等请用 ==。');
    }
    function declaration(){
      expect('int');const decl=[];
      do{
        const t=name(),array=!!take('['),size=array&&!at(']')?expr():null;
        if(array)expect(']');
        declare(t,array);
        const init=[];
        if(take('=')){
          if(array){
            expect('{');
            if(!at('}'))do{init.push(expr());}while(take(',')&&!at('}'));
            expect('}');
          }else init.push(expr());
        }
        if(array&&!size&&!init.length)fail(t,'声明数组时要写长度，或给出一组初始值。');
        decl.push({...t,array,size,init});
      }while(take(','));
      expect(';');return {...decl[0],op:'decl',decl};
    }
    function block(createScope=true){
      const t=expect('{'),body=[];
      if(createScope)scopes.push(new Map());
      while(!at('}')){
        if(peek().k==='end')fail(t,'找不到这个 { 对应的 }。');
        body.push(statement(true));
      }
      next();if(createScope)scopes.pop();
      return {...t,op:'block',createScope,body};
    }
    function parenthesized(){expect('(');const x=expr();expect(')');return x;}
    function expressions(){
      const t=peek(),items=[];
      do{items.push(expr());}while(take(','));
      return {...t,op:'expressions',items};
    }
    function loopBody(){loops++;const body=statement();loops--;return body;}
    function statement(inBlock=false){
      enter(peek());const s=parseStatement(inBlock);depth--;return s;
    }
    function parseStatement(inBlock){
      const t=peek();
      if(at('{'))return block();
      if(at('int')){
        if(!inBlock)fail(t,'请用 { } 包住局部变量声明和使用它的语句。');
        return declaration();
      }
      if(take('if')){
        const test=parenthesized(),yes=statement(),no=take('else')?statement():null;
        return {...t,op:'if',test,yes,no};
      }
      if(take('for')){
        expect('(');scopes.push(new Map());let init=null;
        if(at('int'))init=declaration();
        else {if(!at(';'))init=expressions();expect(';');}
        const test=at(';')?null:expr();expect(';');
        const update=at(')')?null:expressions();expect(')');
        const body=loopBody();scopes.pop();return {...t,op:'loop',init,test,update,body};
      }
      if(take('while'))return {...t,op:'loop',test:parenthesized(),body:loopBody()};
      if(take('do')){
        const body=loopBody();expect('while');const test=parenthesized();expect(';');
        return {...t,op:'loop',post:true,test,body};
      }
      if(take('break')||take('continue')){
        if(!loops)fail(t,`${t.v} 只能用于循环内部。`);
        expect(';');return {...t,op:t.v};
      }
      if(take('return')){
        const value=at(';')?null:expr();expect(';');
        if((retType==='void')!==(!value))fail(t,retType==='void'?'void 函数不能返回数值。':'int 函数要返回一个整数。');
        return {...t,op:'return',value};
      }
      if(take(';'))return {...t,op:'empty'};
      if(t.k==='kw')fail(t,`这里不支持 ${t.v}，可先查阅「支持范围」。`);
      const x=expressions();expect(';');return x;
    }
    while(peek().k!=='end'){
      if(!(at('int')||at('void')))fail(peek(),'请从 int main(void) { … } 开始，当前仅支持 int 或 void 函数。');
      retType=next().v;
      const t=name();scopes=[new Map()];
      if(builtins.has(t.v))fail(t,`${t.v} 是内置函数。`);
      if(!at('('))fail(t,'这里仅支持在函数内声明变量。');
      next();const params=[];
      if(!at(')')&&!take('void')){
        do{
          expect('int');
          const p=peek().k==='id'?next():null,array=!!take('[');
          if(array){if(peek().k==='num')next();expect(']');}
          if(p)declare(p,array);
          params.push({v:p?.v,array});
        }while(take(','));
      }
      expect(')');
      const old=functions.get(t.v);
      if(old&&(old.retType!==retType||old.params.length!==params.length||params.some((p,k)=>old.params[k].array!==p.array)))fail(t,`${t.v} 的函数声明与定义不一致。`);
      if(take(';')){if(!old)functions.set(t.v,{...t,params,retType});continue;}
      if(old?.body)fail(t,`${t.v} 函数已经定义过。`);
      if(params.some(p=>!p.v))fail(t,'函数定义中每个参数都需要名称。');
      const fn={...t,params,retType};functions.set(t.v,fn);fn.body=block(false);
    }
    const main=functions.get('main');
    if(!main?.body||main.retType!=='int'||main.params.length)fail(main,'程序需要一个不带参数的 int main(void) 函数。');
    for(const call of calls){
      if(builtins.has(call.v)){
        if(call.v==='putchar'||call.v==='puts'){
          if(call.args.length!==1)fail(call,`${call.v} 需要一个参数。`);
          if(call.v==='puts'&&call.args[0].k!=='str')fail(call,'puts 需要一个双引号字符串。');
          continue;
        }
        call.format=format(call);
        continue;
      }
      const fn=functions.get(call.v);
      if(!fn?.body)fail(call,`找不到函数 ${call.v}。请检查拼写和函数定义。`);
      if(call.args.length!==fn.params.length)fail(call,`${call.v} 需要 ${fn.params.length} 个参数。`);
      fn.params.forEach((p,k)=>{
        const arg=call.args[k];
        if(p.array!==!!(arg.op==='ref'&&arg.array&&!arg.index))fail(call,`${call.v} 的第 ${k+1} 个参数应为${p.array?'数组名':'整数'}。`);
      });
    }
    return functions;
  }
  function format(call){
    const scan=call.v==='scanf',first=call.args[0];
    if(first?.k!=='str')fail(call,`${call.v} 的第一个参数需要双引号字符串。`);
    const parts=[];let i=0,j=1;const pattern=first.value;
    while(i<pattern.length){
      if(pattern[i]!=='%'){
        const start=i++;
        while(i<pattern.length&&pattern[i]!=='%')i++;
        const literal=pattern.slice(start,i);
        if(scan&&literal.trim())fail(call,'scanf 的格式中仅支持 %d 和空白，输入数字之间用空格分隔。');
        if(!scan)parts.push({literal});
      }else{
        i++;
        if(!scan&&pattern[i]==='%'){i++;parts.push({literal:'%'});continue;}
        const code=pattern[i++],arg=call.args[j++];
        if(scan?code!=='d':!['d','i','c','s'].includes(code))fail(call,scan?'读整数请使用 %d。':'打印请使用 %d、%c、%s 或 %% 。');
        if(!arg)fail(call,`${call.v} 中的 %${code} 缺少对应参数。`);
        if(scan&&!(arg.op==='prefix'&&arg.v==='&'))fail(arg,'读取整数时请在变量前加 &，例如 scanf("%d", &x)。');
        if(!scan&&code==='s'&&arg.k!=='str')fail(arg,'%s 需要一个双引号字符串。');
        parts.push({code,arg});
      }
    }
    if(j!==call.args.length)fail(call,`${call.v} 参数过多。请核对 %d 的数量。`);
    return parts;
  }
  function integer(t,n){
    if(typeof n!=='number')fail(t,'这里需要整数。若使用数组，请写出下标。');
    if(!Number.isInteger(n)||n< -2147483648||n>2147483647)fail(t,'运算结果超过 32 位 int 的范围，请缩小输入或检查循环。');
    return n===0?0:n;
  }
  function calc(t,op,a,b){
    switch(op){
      case '+':return integer(t,a+b);
      case '-':return integer(t,a-b);
      case '*':return integer(t,a*b);
      case '/':case '%':
        if(!b)fail(t,'除数不能是 0。请先判断，再做除法或取余。');
        if(a===-2147483648&&b===-1)fail(t,'商超过 32 位 int 的范围。');
        return integer(t,op==='/'?Math.trunc(a/b):a%b);
      case '==':return +(a===b);
      case '!=':return +(a!==b);
      case '<':return +(a<b);
      case '>':return +(a>b);
      case '<=':return +(a<=b);
      case '>=':return +(a>=b);
      default:fail(t,'暂不支持这个运算。');
    }
  }
  function execute(functions,input){
    if(typeof input!=='string'||input.length>limits.input)fail(null,'单次输入最多 4,096 个字符。');
    let pos=0,steps=0,depth=0,cells=0,output='',scopes=[];
    function step(t,n=1){
      steps+=n;
      if(steps>limits.steps)fail(t,'已达到运行步数上限。检查循环条件和计数器是否在变化。');
    }
    function write(t,s){
      if(s.length+output.length>limits.output)fail(t,'输出超过 4,096 个字符。请检查是否重复打印。');
      output+=s;return s.length;
    }
    function scan(call){
      let count=0;
      for(const {arg} of call.format){
        step(call);
        const slot=ref(arg.a);
        while(pos<input.length&&/\s/.test(input[pos]))pos++;
        if(pos===input.length)return count||-1;
        const start=pos;
        if(input[pos]==='-'||input[pos]==='+')pos++;
        if(pos===input.length||!/[0-9]/.test(input[pos]))fail(call,'输入中有非整数，多个整数请用空格或换行分开。');
        while(pos<input.length&&/[0-9]/.test(input[pos]))pos++;
        slot.data[slot.index]=integer(call,Number(input.slice(start,pos)));count++;
      }
      return count;
    }
    function asChar(t,value){
      if(value<0||value>127)fail(t,'字符输出仅支持 ASCII 范围 0～127。');
      return String.fromCharCode(value);
    }
    function call(t){
      if(t.v==='scanf')return scan(t);
      if(t.v==='puts')return write(t,t.args[0].value+'\n');
      if(t.v==='putchar'){const c=num(t.args[0]);write(t,asChar(t,c));return c;}
      if(t.v==='printf'){
        let count=0;
        // Many empty %s arguments do work even when no characters are emitted.
        step(t,t.format.length);
        // Evaluate calls before the outer printf emits the first character.
        const values=t.format.map(({literal,code,arg})=>literal===undefined&&code!=='s'?num(arg):null);
        for(const [index,{literal,code,arg}] of t.format.entries()){
          if(literal!==undefined){count+=write(t,literal);continue;}
          if(code==='s'){count+=write(t,arg.value);continue;}
          const n=values[index];count+=write(t,code==='c'?asChar(arg,n):String(n));
        }
        return count;
      }
      return invoke(functions.get(t.v),t.args.map(value));
    }
    function invoke(fn,args){
      if(++depth>limits.depth)fail(fn,'函数调用超过 96 层。检查递归停止条件。');
      const parent=scopes,params=new Map();
      fn.params.forEach((p,k)=>params.set(p.v,p.array?args[k]:[integer(fn,args[k])]));
      scopes=[params];
      const signal=statement(fn.body);
      scopes=parent;depth--;
      if(signal?.op==='return')return signal.value;
      if(fn.v==='main')return 0;
      if(fn.retType==='int')fail(fn,`函数 ${fn.v} 走到结尾却没有返回整数。`);
    }
    function lookup(t){
      const cell=scopes.findLast(s=>s.has(t.v))?.get(t.v);
      if(!cell)fail(t,`变量 ${t.v} 不在当前范围内。`);
      return cell;
    }
    function ref(t){
      const data=lookup(t),index=t.index?num(t.index):0;
      if(index<0||index>=data.length)fail(t,`${t.v}[${index}] 越界。这个数组可用的下标是 0 到 ${data.length-1}。`);
      return {data,index,t};
    }
    function read({data,index,t}){
      const n=data[index];
      if(n===undefined)fail(t,`${t.v}${t.index?'['+index+']':''} 还没赋值。请先赋初值，或检查输入数量。`);
      return n;
    }
    function num(t){return integer(t,value(t));}
    function value(t){
      step(t);
      switch(t.op){
        case 'num':return integer(t,t.value);
        case 'str':fail(t,'字符串只能用于 printf、scanf 或 puts。');
        case 'ref':return t.array&&!t.index?lookup(t):read(ref(t));
        case 'call':return call(t);
        case 'prefix':case 'post':{
          if(t.v==='!')return +!num(t.a);
          if(t.v==='-')return integer(t,t.a.op==='num'?-t.a.value:-num(t.a));
          if(t.v==='+')return num(t.a);
          if(t.v==='&')fail(t,'仅在 scanf 中支持 & 取地址。');
          const slot=ref(t.a),old=read(slot),next=integer(t,old+(t.v==='++'?1:-1));
          slot.data[slot.index]=next;return t.op==='post'?old:next;
        }
        case 'assign':{
          const slot=ref(t.a);
          const updated=t.v==='='?num(t.b):calc(t,t.v[0],read(slot),num(t.b));
          slot.data[slot.index]=updated;return updated;
        }
        case 'choose':return num(t.test)?num(t.a):num(t.b);
        case 'binary':{
          const a=num(t.a);
          if(t.v==='&&')return +(!!a&&!!num(t.b));
          if(t.v==='||')return +(!!a||!!num(t.b));
          return calc(t,t.v,a,num(t.b));
        }
        default:fail(t,'无法执行这个表达式。');
      }
    }
    function statement(t){
      step(t);
      switch(t.op){
        case 'block':{
          if(t.createScope)scopes.push(new Map());
          let signal;
          for(const child of t.body){signal=statement(child);if(signal)break;}
          if(t.createScope)scopes.pop();
          return signal;
        }
        case 'decl':
          for(const d of t.decl){
            step(d);
            const n=d.array?(d.size?num(d.size):d.init.length):1;
            if(n<1||n>4096)fail(d,'数组长度必须在 1 到 4,096 之间。空表请用非零容量和长度变量表示。');
            if(d.init.length>n)fail(d,`${d.v} 的初值个数超过数组长度。`);
            if((cells+=n)>limits.cells)fail(d,'累计变量空间超过限制。试着把反复创建的数组移到循环外。');
            const data=new Array(n);
            scopes.at(-1).set(d.v,data);
            for(let i=0;i<d.init.length;i++)data[i]=num(d.init[i]);
            if(d.array&&d.init.length<n&&d.init.length)data.fill(0,d.init.length);
          }
          return;
        case 'expressions':
          for(const x of t.items)value(x);
          return;
        case 'if':{
          const branch=num(t.test)?t.yes:t.no;
          if(branch)return statement(branch);
          return;
        }
        case 'loop':{
          scopes.push(new Map());if(t.init)statement(t.init);
          let first=true,exit;
          while((t.post&&first)||!t.test||num(t.test)){
            step(t);first=false;
            const signal=statement(t.body);
            if(signal?.op==='return'){exit=signal;break;}
            if(signal?.op==='break')break;
            if(t.update)statement(t.update);
          }
          scopes.pop();return exit;
        }
        case 'break':case 'continue':return {op:t.op};
        case 'return':return {op:'return',value:t.value?num(t.value):undefined};
        case 'empty':return;
        default:fail(t,'无法执行这条语句。');
      }
    }
    const exit=invoke(functions.get('main'),[]);
    return {ok:true,output,exit,steps};
  }
  function compile(source){
    try{
      const functions=parse(source);
      return (input='')=>{try{return execute(functions,input);}catch(err){return failure(err);}};
    }catch(err){return ()=>failure(err);}
  }
  global.CS_C=Object.freeze({compile,run:(source,input)=>compile(source)(input),limits});
})(typeof window==='undefined'?globalThis:window);
