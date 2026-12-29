/* CS 自习室 · 离线实验室。实验状态属于当前浏览器，不参与课程打卡。 */
(function () {
  'use strict';

  const STORE = 'csStudyRoom5.labs.v1';
  const LABS = {
    binary: ['二进制', '二进制与补码'],
    trace: ['内存', '内存步进'],
    search: ['查找', '查找实验'],
    math: ['数学', '数学热身'],
  };
  const DEMOS = { pointer: '地址与指针', list: '单链表插入', sum: '递归调用栈', twice: '函数调用' };
  const ROUTES = {
    1:  ['binary', 'add', '2 + 3 加法演示', { width: 8, a: 2, b: 3 }],
    2:  ['binary', 'bits', '8 位二进制开关', { width: 8, word: 22 }],
    8:  ['trace', 'twice', '函数调用与返回'],
    9:  ['trace', 'pointer', '地址与指针'],
    10: ['trace', 'list', '单链表插入'],
    11: ['trace', 'sum', '递归调用栈'],
    12: ['search', 'linear', '逐项查找与边界测试'],
    13: ['trace', 'list', '单链表插入', { step: 2 }],
    14: ['trace', 'pointer', '指针、链表与调用栈'],
    17: ['trace', 'list', '单链表插入', { step: 2 }],
    18: ['math', 'log', '指数与对数'],
    19: ['math', 'slope', '函数、极限与斜率'],
    26: ['math', 'slope', '极限与无穷小', { question: 1 }],
    30: ['math', 'matrix', '矩阵与内积'],
    33: ['math', 'trig', '三角函数与向量'],
    45: ['search', 'binary', '折半查找'],
    66: ['binary', 'bits', '8 位补码', { width: 8, word: -13 }],
    67: ['binary', 'bits', '算术右移与逻辑右移', { width: 8, word: -12, compareShifts:true }],
    68: ['math', 'slope', '函数、极限与斜率', { question: 2 }],
    69: ['binary', 'add', '4 位补码计算器', { width: 4, a: 5, b: 3 }],
    70: ['binary', 'bits', '二进制读数实验', { width: 8, word: -1 }],
    179:['math', 'probability', '排列组合与概率'],
    194:['math', 'trig', '空间向量', { question: 2 }],
  };
  function forDay(id) {
    const day = Number(id);
    const route = ROUTES[day];
    if (!route) return null;
    const [kind, topic, label, options] = route;
    return { day, kind, topic, label, ...options };
  }

  const esc = v => String(v).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const parts = (items, fn) => items.map(fn).join('');
  const num = v => String(v).replace(/^-/, '−');
  const bounded = (v, min, max, fallback = min) => Number.isInteger(v) && v >= min && v <= max ? v : fallback;
  const oneOf = (v, list) => list.includes(v) ? v : list[0];
  const widthOf = w => w === 4 ? 4 : 8;
  const ico = name => `<svg aria-hidden="true" class="lab-icon" viewBox="0 0 24 24"><path d="${{
    binary: 'M5 5h3v14M5 19h6 M15 5h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
    trace: 'M4 6h16v12H4z M8 3v3m4-3v3m4-3v3M8 18v3m4-3v3m4-3v3M8 10v4m4-4v4m4-4v4',
    search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.5 15.5 21 21',
    math: 'M3 12h3l3 7 5-15h7M15 13h6m-3-3v6',
    back: 'M20 12H4m7-7-7 7 7 7',
    next: 'M4 12h16m-7-7 7 7-7 7',
    reset: 'M4 10a8 8 0 1 1 1.6 7M4 4v6h6',
    play: 'M6 4v16l13-8z',
    check: 'M5 12l5 5L20 6',
    wrong: 'M6 6l12 12M6 18 18 6',
    cycle: 'M5 12a7 7 0 1 0 7-7H4m4-4L4 5l4 4',
  }[name]}"/></svg>`;

  function button(action, label, cls = '', attrs = '') {
    return `<button type="button" class="lab-btn ${cls}" data-lab="${action}" ${attrs}>${label}</button>`;
  }
  const inactive = off => off ? 'aria-disabled="true"' : '';
  const toggle = (key, title, active, extra = '') =>
    button(key, title, 'lab-choice', `aria-pressed="${active}" ${extra}`);
  function choices(label, key, values, selected, cls = '') {
    return `<div class="lab-choices ${cls}" role="group" aria-label="${label}">${
      parts(Object.entries(values), ([id, name]) => toggle(`${key}:${id}`, name, String(selected) === id))
    }</div>`;
  }
  const heading = (title, instruction, controls = '') => `
    <div class="lab-heading">
      <div><h2>${title}</h2><p class="lab-muted">${instruction}</p></div>
      ${controls}
    </div>`;
  const note = (headline, text, tone = '') =>
    `<div class="lab-note ${tone}"><strong>${headline}</strong><p>${text}</p></div>`;
  const detail = (label, content) => `<details class="lab-detail"><summary>${label}</summary>${content}</details>`;
  const progress = (n, total) =>
    `<span class="lab-count">第 ${n} / ${total} 步</span>`;
  function stepControls(step, last, run = false) {
    return `<div class="lab-controls" role="group" aria-label="步进控制">
      ${button('reset', `${ico('reset')}重置`, 'lab-ghost', inactive(!step))}
      ${button('prev', `${ico('back')}上一步`, '', inactive(!step))}
      ${button('next', `下一步${ico('next')}`, 'lab-main', inactive(step === last))}
      ${run ? button('run', `${ico('play')}运行到底`, '', inactive(step === last)) : ''}
    </div>`;
  }
  function codeBlock(lines, current, title = 'C 代码') {
    return `<div class="lab-code"><div class="lab-between"><strong>${title}</strong><span class="lab-sub">${
      current >= 0 ? `第 ${current + 1} 行` : '准备执行'
    }</span></div>
    <ol>${parts(lines, (line, i) =>
      `<li ${i === current ? 'aria-current="step"' : ''}><span aria-hidden="true">${i + 1}</span><code>${esc(line)}</code></li>`)}</ol></div>`;
  }

  // 掩码只用于固定宽度的运算。位串始终保留前导零。
  const wordOf = (v, width) => v & ((1 << width) - 1);
  const signed = (value, width) => value >= 2 ** (width - 1) ? value - 2 ** width : value;
  const bits = (v, width) => wordOf(v, width).toString(2).padStart(width, '0');
  const binaryWord = (v, width) => bits(v, width).replace(/^(.{4})(.{4})$/, '$1 $2');

  function calculate(a, b, minus, width) {
    // A - B = A + ~B + 1。保留每列的进位，区分无符号进位与有符号溢出。
    const rhs = minus ? ~b : b;
    let carry = Number(minus), word = 0;
    const cols = [];
    for (let i = 0; i < width; i++) {
      const left = (a >> i) & 1, right = (rhs >> i) & 1;
      const sum = left + right + carry;
      cols.unshift({ i, left, right, in: carry, bit: sum % 2, out: sum >> 1 });
      word += (sum % 2) << i;
      carry = sum >> 1;
    }
    const exact = minus ? a - b : a + b;
    const result = signed(word, width);
    return { cols, word, exact, result, carry, overflow: exact !== result };
  }

  function bitReading(state) {
    const { width: w, word } = state;
    const value = signed(word, w), limit = 2 ** (w - 1);
    const places = [...bits(word, w)].map((bit, i) => ({ i: w - 1 - i, bit: +bit, weight: 2 ** (w - 1 - i) }));
    const weights = places.filter(p => p.bit).map(p => p.weight);
    const terms = weights.map(v => num(v === limit ? -v : v));
    const hex = word.toString(16).toUpperCase().padStart(w / 4, '0');
    const samples = w === 8 ? [5, 13, 20, 22, -13, -12, -1, 127, -128, 0] : [5, 7, -8, -3, -1, 0];
    const logical = word >> 1, arithmetic = wordOf(value >> 1, w);
    const shape = value < 0 && value > -limit ?
      `<div class="lab-convert"><span>原码 <b>${binaryWord(limit + Math.abs(value), w)}</b></span>
       <span>反码 <b>${binaryWord(word - 1, w)}</b></span><span>补码 <b>${binaryWord(word, w)}</b></span></div>
       <p class="lab-sub">负数的原码保留符号位，其余位取反得到反码，再加 1 得到补码。</p>` :
      `<p>${value === -limit ? `${num(value)} 超出 ${w} 位原码和反码的表示范围。` :
        `${num(value)} 的原码、反码和补码相同，均为 <code>${binaryWord(word, w)}</code>。`}</p>`;
    return `<div class="lab-split">
      <div class="lab-card">
        <div class="lab-board lab-bit-board">
          <div class="lab-between"><strong>点按 0 或 1 翻转</strong><span class="lab-sub">虚线标出符号位</span></div>
          <div role="group" aria-label="${w} 位开关" class="lab-bits lab-w${w}">
            ${parts(places, ({i, bit, weight}) => {
              const sign = weight === limit;
              return button(`bit:${i}`,
                `<span>b${i}</span><b>${bit}</b><span>${sign ? '±' : ''}${weight}</span>`,
                `lab-bit${sign ? ' lab-sign' : ''}`,
                `data-bit="${i}" aria-pressed="${!!bit}" aria-label="b${i}${sign ? ' 符号位' : ''}，当前值 ${bit}，无符号权重 ${weight}，补码权重 ${sign ? '负' : ''}${weight}"`);
            })}
          </div>
          <div class="lab-between lab-bit-string"><code>${binaryWord(word, w)}</code><code>0x${hex}</code></div>
        </div>
        <div class="lab-readouts">
          <div><h3>无符号数</h3><b data-lab-unsigned>${word}</b><span>0 至 ${2 * limit - 1}</span></div>
          <div><h3>${w} 位补码</h3><b data-lab-signed>${num(value)}</b><span>−${limit} 至 ${limit - 1}</span></div>
        </div>
        <div class="lab-pad lab-stack">
          <div class="lab-samples" role="group" aria-label="快速填入">
            ${parts(samples, v => toggle(`sample:${v}`, v ? num(v) : '清零', v === value))}
          </div>
          ${state.shift ? `<p class="lab-shift-result">上次${state.shift.arithmetic ? '算术' : '逻辑'}右移一位
            <code>${binaryWord(state.shift.from,w)} → ${binaryWord(word,w)}</code></p>` : ''}
        </div>
      </div>
      <div class="lab-side ${state.compareShifts ? 'lab-shift-first' : ''}">
        <div class="lab-card lab-pad lab-stack">
          <h3>同一串比特，两种读法</h3>
          <div><p class="lab-sub">把为 1 的位权相加</p>
          <code class="lab-formula">${weights.join(' + ') || '0'} = ${word}</code></div>
          <div><p class="lab-sub">读补码时，b${w - 1} 的位权是 −${limit}</p>
          <code class="lab-formula">${terms.join(' + ') || '0'} = ${num(value)}</code></div>
          <p>${value < 0 ? `最高位为 1，补码值比无符号值小 ${2 ** w}。` : '最高位为 0，两种读法的结果相同。试试翻转最高位。'}</p>
          ${detail('对照原码、反码和补码', shape)}
        </div>
        <div class="lab-card lab-pad lab-stack">
          <h3>右移一位</h3>
          <p class="lab-sub">从同一个输入出发，比较左端补符号位和补 0 的结果。点按即可采用。</p>
          <div class="lab-shifts">${parts([arithmetic, logical], (out, i) =>
            button(`shift:${i}`, `<span>${i ? '逻辑' : '算术'}右移</span><code>${binaryWord(out, w)}</code><b>${num(signed(out, w))}</b>`, 'lab-shift')
          )}</div>
        </div>
      </div>
    </div>`;
  }
  function additionView(state) {
    const { width: w, a, b, minus } = state;
    const calc = calculate(a, b, minus, w);
    const { cols, word, exact, result, overflow, carry } = calc;
    const col = cols[w - 1 - state.column];
    const limit = 2 ** (w - 1);
    const fmt = x => x < 0 ? `(${num(x)})` : String(x);
    const op = minus ? '−' : '+';
    const expr = `${num(a)} ${op} ${fmt(b)}`;
    const examples = [[5, 3, false], [5, 3, true], [limit - 1, 1, false], [-limit, 1, true], [-1, 1, false], [2, 3, false]];
    const field = (id, v) => `<input name="${id}" data-lab-input="${id}" aria-label="${id === 'a' ? '第一个数 A' : '第二个数 B'}" required value="${v}" maxlength="5" inputmode="text" autocomplete="off">`;
    return `<div class="lab-split">
      <div class="lab-card">
        <form class="lab-pad lab-operand-form" data-lab-form="add" novalidate>
          <div class="lab-between"><strong>输入十进制整数</strong><span class="lab-sub">范围 −${limit} 至 ${limit - 1}</span></div>
          <div class="lab-operands">${field('a', a)}
            <select aria-label="运算" data-lab-input="operation" name="operation">
              <option value="add" ${minus ? '' : 'selected'}>＋</option>
              <option value="minus" ${minus ? 'selected' : ''}>−</option>
            </select>${field('b', b)}
            <button type="submit" data-lab-submit class="lab-btn lab-main">计算</button>
          </div>
          <p class="lab-validation" role="alert"></p>
          <div class="lab-samples" role="group" aria-label="计算示例">
            ${parts(examples, ([x,y,sub], i) => toggle(`example:${x},${y},${Number(sub)}`, `${num(x)} ${sub ? '−' : '+'} ${num(y)}`, x === a && y === b && sub === minus, `data-example="${i}"`))}
          </div>
        </form>
        <div class="lab-sum-preview ${overflow ? 'lab-overflow' : ''}">
          <span>${expr} = ${num(exact)}</span><strong>${overflow ? '溢出' : '未溢出'} · ${w} 位读作 ${num(result)}</strong>
        </div>
        <div class="lab-board lab-sum-board">
          <div class="lab-between"><strong>逐列相加</strong><span class="lab-sub">点按一列看进位</span></div>
          <div class="lab-columns lab-w${w}" role="group" aria-label="二进制竖式">
            <div class="lab-col-key"><span>位</span><span>进位</span><b>A</b><b>${minus ? '~B' : 'B'}</b><b>结果</b></div>
            ${parts(cols, c => button(`column:${c.i}`,
              `<span>b${c.i}</span><span>${c.in}</span><b>${c.left}</b><b>${c.right}</b><b>${c.bit}</b>`,
              'lab-column', `aria-pressed="${c.i === col.i}" aria-label="b${c.i}，${c.left} 加 ${c.right} 加进位 ${c.in}，写 ${c.bit}，向左进 ${c.out}"`))}
          </div>
          <p class="lab-column-info"><b>b${col.i}</b>　${col.left} + ${col.right} + ${col.in} = ${col.left + col.right + col.in}，写 ${col.bit}，向左进 ${col.out}。</p>
        </div>
        <div class="lab-readouts">
          <div><h3>数学结果</h3><b>${num(exact)}</b><span>${expr}</span></div>
          <div><h3>保留 ${w} 位</h3><b data-lab-signed>${num(result)}</b><span><code>${binaryWord(word, w)}</code></span></div>
        </div>
      </div>
      <div class="lab-side">
        ${note(overflow ? '发生有符号溢出' : '有符号结果未溢出',
          `${expr} = ${num(exact)}，${overflow ? '超出' : '落在'} ${w} 位补码的范围（−${limit} 至 ${limit - 1}）${overflow ? `。只保留低 ${w} 位后，${bits(word,w)} 按补码读作 ${num(result)}。` : '。'}`,
          overflow ? 'lab-warn' : '')}
        <div class="lab-card lab-pad lab-stack">
          <h3>进位和溢出怎么判断？</h3>
          <div class="lab-flags"><span>向外进位 <b>C = ${carry}</b></span><span>有符号溢出 <b>V = ${Number(overflow)}</b></span></div>
          <p>${minus ? `用 A + ~B + 1 做减法。先把 B 逐位取反，再在最右列补 1。按无符号减法看，C = ${carry} 表示${carry ? '没有' : '发生'}借位。` :
            `看最高位向左送出的进位。把两个位串按无符号数相加，${wordOf(a,w)} + ${wordOf(b,w)} ${carry ? '超过' : '没有超过'} ${2 * limit - 1}。`}</p>
          <p>看符号位的进位和出位。这里分别是 ${cols[0].in} 和 ${carry}，两者${overflow ? '不同，发生溢出' : '相同，没有溢出'}。</p>
          <p class="lab-sub">试算 −1 + 1，再试 ${limit - 1} + 1。哪一次只有进位，哪一次只有溢出？</p>
        </div>
      </div>
    </div>`;
  }
  function binaryView(state) {
    return `${heading(state.mode === 'bits' ? (state.compareShifts ? '算术右移与逻辑右移' : '二进制与补码') : `${state.width} 位补码加减法`,
      state.mode === 'bits' ? (state.compareShifts ? '比较左端补符号位和补 0 后的结果。' : '拨动每一位，观察同一串数字的两种解释。') : '先估算结果，再看位宽能否容下这个数。',
      `<div class="lab-tools">${choices('二进制实验', 'mode', {bits:'读位串', add:'加减法'}, state.mode)}
        ${choices('位宽', 'width', {4:'4 位', 8:'8 位'}, state.width)}</div>`)}
      <p class="lab-message" role="alert"></p>
      ${state.mode === 'bits' ? bitReading(state) : additionView(state)}`;
  }

  // 步进器只模拟面板上的确定性语句。每一步都有独立的内存快照。
  function pointerProgram() {
    const lines = ['int x = 6;', 'int *p = &x;', '*p = *p + 2;'];
    let x, p;
    const states = [];
    const save = (line, description, note) => states.push({ line, description, note, x, p });
    x = 6;
    save(0, '把整数 6 写到 x。', '这里假定 x 的地址是 1000。变量名、存放地址和格子里的数是三件事。');
    p = 1000;
    save(1, '把 x 的地址存进指针 p。', 'p 和 &x 的值都是 1000。读 *p 就是到地址 1000 读出 6。');
    x += 2;
    save(2, '沿着 p 读出 6，加 2，再写回 x。', '最终 x = 8，*p = 8，p 仍保存 1000。如果再执行 x = 20，读 *p 就会得到 20。');
    return { title: '地址与指针', lead: '用 *p 改写 x 时，指针里保存的地址也会变吗？', lines, states };
  }
  function pointerDiagram(s) {
    const pointer = s.p !== undefined;
    return `<div class="lab-pointer">
      <div class="lab-var ${pointer ? '' : 'lab-placeholder'} ${s.line === 1 ? 'lab-fresh' : ''}">
        <span>指针 p</span><b>${pointer ? s.p : '—'}</b><span>${pointer ? '地址 1008' : '尚未声明'}</span>
      </div>
      <div class="lab-ptr-wire">${pointer ? `<code>*p</code>${ico('next')}` : ''}</div>
      <div class="lab-var ${s.line !== 1 ? 'lab-fresh' : ''}">
        <span>整数 x</span><b>${s.x}</b><span>地址 1000</span>
      </div>
    </div><p class="lab-legend"><code>${pointer ? `p = &amp;x = ${s.p}　 *p = x = ${s.x}` : `&amp;x = 1000　 x = ${s.x}`}</code></p>`;
  }

  const NODES = {
    a:{ value:3, addr:2000 }, b:{ value:5, addr:2016 },
    c:{ value:9, addr:2032 }, n:{ value:8, addr:2048 },
  };
  function listProgram(reverse) {
    const lines = ['struct Node c = {9, NULL};', 'b.next = &c;', 'struct Node n = {8, NULL};'];
    const links = { a:'b', b:null }, states = [];
    const save = (key, description, note) =>
      states.push({ line:states.length - 1, description, note, key, links:{...links} });
    save('a', '从 a 沿 next 读出 3、5。', 'a.next 指向 b，所以 a.next->data 是 5。b.next 为 NULL，已到链尾，不能再解引用。');
    links.c = null;
    save('c', '新建 c，存入 9，next 为空。', '创建结点不会自动改变链表。此时从 a 出发仍只能读到 3、5。');
    links.b = 'c';
    save('b', '让 b.next 指向 c，得到 3 → 5 → 9。', '接下来把 8 插在 5 与 9 之间。先想想 b.next 里原有的地址该留在哪里。');
    links.n = null;
    save('n', '为 8 新建结点 n。', 'n 还没接上。如果先覆盖 b.next，从 a 沿 next 就找不到 c。其他引用仍可能指向 c。');
    const actions = reverse ? ['b','n'] : ['n','b'];
    for (const key of actions) {
      if (key === 'n') {
        lines.push('n.next = b.next;');
        links.n = links.b;
        save(key, reverse ? 'n.next 指向了 n 自己，形成自环。' : '把 b.next 中的地址 2032 复制给 n.next。',
          reverse ? 'b.next 此时已经是 &n，继续沿 next 走会反复回到 n。c 仍在内存里，可以通过 &c 找到。' :
            '现在 b 和 n 都指向 c。从 a 出发的路径还没变，可以安全地改 b.next。');
      } else {
        lines.push('b.next = &n;');
        links.b = 'n';
        save(key, reverse ? '先接入 n，从 a 沿 next 找不到 c 了。' : '把 b.next 改成 &n，插入完成。',
          reverse ? 'b.next 中原来的 2032 被覆盖了。结点 c 仍存在，其他引用也可能保留它。' :
            '从 a 依次读出 3、5、8、9。已知插入位置后只改了两个 next，结点 c 的地址没有变。');
      }
    }
    return {
      title: '单链表插入', lead: '从两个结点出发，接上 9，再把 8 插到 5 后面。', lines, states,
      setup: '#include <stddef.h>\nstruct Node {\n  int data;\n  struct Node *next;\n};\nstruct Node b = {5, NULL};\nstruct Node a = {3, &b};',
    };
  }
  function listDiagram(s) {
    const links = s.links, sequence = [];
    let cursor = 'a';
    while (cursor && !sequence.includes(cursor)) {
      sequence.push(cursor);
      cursor = links[cursor];
    }
    const path = sequence.map(k => NODES[k].value).join(' → ') +
      (cursor ? ` → ${NODES[cursor].value}（自环）` : ' → NULL');
    const node = key => {
      const exists = Object.hasOwn(links, key);
      const { value, addr } = NODES[key], next = links[key];
      return `<div class="lab-node lab-node-${key} ${!exists ? 'lab-placeholder' : ''} ${s.key === key ? 'lab-fresh' : ''}">
        <div class="lab-between"><b>${key} ${exists ? `· ${value}` : ''}</b><span>${exists ? addr : ''}</span></div>
        ${exists ? `<code>next ${next ? `→ ${next}${next === key ? ico('cycle') : ''}` : '= NULL'}</code>` : '<span>尚未创建</span>'}
      </div>`;
    };
    return `<div class="lab-graph">
      ${parts(Object.keys(NODES), node)}
      <i class="lab-edge lab-ab" aria-hidden="true"></i>
      ${links.b === 'c' ? '<i class="lab-edge lab-bc" aria-hidden="true"></i>' : ''}
      ${links.b === 'n' ? '<i class="lab-edge lab-bn" aria-hidden="true"></i>' : ''}
      ${links.n === 'c' ? '<i class="lab-edge lab-nc" aria-hidden="true"></i>' : ''}
    </div>
    <p class="lab-legend"><span>从 a 出发</span> <code>${path}</code></p>`;
  }
  function stackProgram(topic, depth) {
    const recursive = topic === 'sum';
    const lines = recursive ?
      ['int sum(int n) {', '  if (n == 0) return 0;', '  return n + sum(n - 1);', '}', 'int main(void) {', `  int y = sum(${depth});`, '  return 0;', '}'] :
      ['int twice(int x) {', '  return 2 * x;', '}', 'int main(void) {', '  int y = twice(twice(3));', '  return 0;', '}'];
    const states = [], frames = [];
    function save(line, description, note, output) {
      states.push({ line, description, note, output, frames:frames.map(f => ({...f})) });
    }
    function sum(n) {
      const name = `sum(${n})`;
      frames.unshift({name, value:n ? `${n} + ?` : '返回 0'});
      save(n ? 2 : 1, n ? `进入 ${name}，等待 sum(${n - 1}) 的结果。` : '进入 sum(0)，命中递归出口。',
        n ? '本次调用独享参数 n。调用下一层时，当前的 n 会留在原来的栈帧里。' :
          'n 等于 0，直接返回 0。若没有终止条件，递归调用会不断消耗栈空间。');
      const result = n ? n + sum(n - 1) : 0;
      frames.shift();
      if (frames.length) {
        frames[0].value = `${n + 1} + ${result}`;
        save(n ? 2 : 1, `${name} 返回 ${result}，移除这一层。`, `栈顶回到 sum(${n + 1})。刚收到的 ${result} 要加到这一层保存的 ${n + 1} 上。`);
      } else {
        save(5, `调用结束，y 得到 ${result}。`, depth ? `最先调用的 sum(${depth}) 最后返回。栈中同时最多有 ${depth + 1} 个 sum 栈帧。` :
          '只调用了 sum(0)。它直接返回 0，不需要再调用自己。', result);
      }
      return result;
    }
    function twice(x) {
      frames.unshift({name:`twice(${x})`, value:`2 × ${x}`});
      save(1, `${x === 3 ? '内' : '外'}层调用收到参数 ${x}。`, '函数接收的是参数的值。调用者会暂停，等待函数交回结果。');
      frames.shift();
      save(4, `twice(${x}) 返回 ${x * 2}。`, x === 3 ?
        '内层调用已经返回，外层才会收到 6。这两次调用不会同时占用两个 twice 栈帧。' :
        '先把输入 3 变成 6，再把 6 变成 12。最终 y = 12。', x === 3 ? undefined : x * 2);
      return x * 2;
    }
    if (recursive) sum(depth);
    else twice(twice(3));
    return { title: DEMOS[topic], lead: recursive ? '跟随每次调用入栈，再看结果怎样一层层返回。' : '两个 twice 嵌套时，哪一次调用先拿到参数？', lines, states };
  }
  function stackDiagram(s, topic, depth) {
    const frameCount = topic === 'sum' ? depth + 1 : 1;
    return `<div class="lab-frames">
      ${parts(Array(frameCount - s.frames.length).fill(0), () => '<div class="lab-frame lab-empty" aria-hidden="true"></div>')}
      ${parts(s.frames, (f, i) => `<div class="lab-frame ${i === 0 ? 'lab-fresh' : ''}">
        <span>${!i ? '栈顶' : '等待'}</span><b>${f.name}</b><code>${f.value}</code></div>`)}
      <div class="lab-frame lab-caller"><span>调用处</span><code>${
        s.output !== undefined ? `y = ${s.output}` : topic === 'twice' && !s.frames.length ? '准备调用 twice(6)' : '等待返回'
      }</code></div>
    </div><p class="lab-legend">当前有 <b>${s.frames.length}</b> 个 ${topic} 栈帧</p>`;
  }
  function programOf(state) {
    switch (state.topic) {
      case 'list': return listProgram(state.reverse);
      case 'pointer': return pointerProgram();
      default: return stackProgram(state.topic, state.depth);
    }
  }
  function traceView(state) {
    const { topic, depth } = state, demo = programOf(state);
    const index = state.steps[topic], s = demo.states[index];
    const card = topic === 'pointer' ? pointerDiagram(s) : topic === 'list' ? listDiagram(s) : stackDiagram(s, topic, depth);
    const stack = topic === 'sum' || topic === 'twice';
    let settings = '';
    if (topic === 'list') {
      settings = choices('插入顺序', 'order', {safe:'先连 n.next', reverse:'先改 b.next'}, state.reverse ? 'reverse' : 'safe');
    } else if (topic === 'sum') {
      settings = `<label class="lab-depth">参数 n
        <select data-lab-change="depth" aria-label="递归参数 n">${parts([0,1,2,3,4,5],
          n => `<option ${n === depth ? 'selected' : ''}>${n}</option>`)}</select></label>`;
    }
    return `${heading(demo.title, demo.lead, choices('内存实验', 'demo', DEMOS, topic, 'lab-demo-options'))}
      <div class="lab-card">
        <div class="lab-exec-head lab-between">${progress(index+1, demo.states.length)}${settings}</div>
        <div class="lab-exec">
          <div class="lab-program">
            ${codeBlock(demo.lines, s.line)}
            ${demo.setup ? detail('查看初始链表的 C 代码', `<pre><code>${esc(demo.setup)}</code></pre>`) : ''}
          </div>
          <div class="lab-scene lab-board">
            <div class="lab-between"><strong>${stack ? '调用栈' : '内存示意'}</strong>
              <span class="lab-sub">${stack ? '仅画本例调用' : '地址为示例值'}</span></div>
            ${card}
          </div>
          <div class="lab-current">
            <strong>${esc(s.description)}</strong>
            ${stepControls(index, demo.states.length - 1)}
          </div>
        </div>
        <p class="lab-footnote">${esc(s.note)}</p>
      </div>`;
  }

  const LINEAR_CASES = [
    { name:'首位 · 3', list:[3,5,9], target:3 },
    { name:'末位 · 9', list:[3,5,9], target:9 },
    { name:'表外 · 8', list:[3,5,9], target:8 },
    { name:'空表 · 8', list:[], target:8 },
  ];
  const BINARY_CASES = [
    { name:'首位 · 1', length:16, target:1 },
    { name:'末位 · 16', length:16, target:16 },
    { name:'表外 · 17', length:16, target:17 },
    { name:'末位 · 1024', length:1024, target:1024 },
  ];
  const SEARCH_CODE = {
    linear: ['int find(int a[], int n, int x) {', '  for (int i = 0; i < n; i++) {',
      '    if (a[i] == x) return i;', '  }', '  return -1;', '}'],
    binary: ['int find(int a[], int n, int x) {', '  int l = 0, r = n - 1;', '  while (l <= r) {',
      '    int m = l + (r - l) / 2;', '    if (a[m] == x) return m;', '    if (a[m] < x) l = m + 1;', '    else r = m - 1;', '  }', '  return -1;', '}'],
  };
  // 每项只在读取 a[i] 时记录。折半查找按访问的中点数计，避免把两条 C 条件混为一次判断。
  function searchTrace(state) {
    const linear = state.topic === 'linear', input = state[state.topic];
    const { target, list } = input;
    const length = linear ? list.length : input.length;
    const visits = [];
    let lo = 0, hi = length - 1, result = -1;
    while (lo <= hi) {
      const index = linear ? lo : lo + Math.floor((hi - lo) / 2);
      const value = linear ? list[index] : index + 1;
      const entry = { lo, hi, index, value, comparison:value === target ? '=' : value > target ? '>' : '<' };
      visits.push(entry);
      if (value === target) {
        result = index;
        break;
      }
      if (linear || value < target) lo = index + 1;
      else hi = index - 1;
      entry.next = lo > hi ? '停止' : linear ? `i = ${lo}` : `[${lo}, ${hi}]`;
    }
    const last = Math.max(visits.length, 1);
    const step = Math.min(input.step, last);
    const history = visits.slice(0, step), now = history.at(-1);
    const done = step === last, count = history.length;
    let explain = linear ? `先检查 i < ${length}，成立时才访问 a[i]。` : `从闭区间 [0, ${length - 1}] 开始，中点下取整。`;
    let line = linear ? 1 : 2;
    if (now) {
      const relation = now.comparison === '=' ? '=' : linear ? '≠' : now.comparison;
      explain = `a[${now.index}] = ${now.value} ${relation === '=' ? '，命中目标' : relation + ' ' + target}`;
      explain += done ? `，返回 ${num(result)}。` : `，下一轮 ${now.next}。`;
      line = linear ? 2 : relation === '=' ? 4 : relation === '<' ? 5 : 6;
    }
    if (done && result === -1) {
      line = linear ? 4 : 8;
      if (!length) explain = '0 < 0 不成立。没有访问 a[0]，直接返回 −1。';
      else explain = `a[${now.index}] = ${now.value}，未命中。${linear ? `i 增至 ${length}，循环结束` : `新区间 [${lo}, ${hi}] 为空`}，返回 −1。`;
    }
    return { length, target, count, visits, history, now, step, last, result, done, explain, line };
  }
  function arrayDiagram(state, trace) {
    const input = state[state.topic], { length, now, history, done, result } = trace;
    if (!length) return '<div class="lab-empty-list"><b>[ ]</b>空表，长度为 0</div>';
    const linear = state.topic === 'linear';
    const sparse = length > 16;
    const indices = sparse ?
      [...new Set([now?.lo ?? 0, now?.index, now?.hi ?? length - 1].filter(Number.isInteger))] :
      Array.from({length}, (_, i) => i);
    const range = now || {lo:0, hi:length - 1};
    const seen = new Set(history.map(e => e.index));
    return `<div role="list" aria-label="数组元素与下标" class="lab-array ${linear ? 'lab-linear' : sparse ? 'lab-sparse' : 'lab-sorted'}">
      ${parts(indices, i => {
        const value = linear ? input.list[i] : i + 1;
        const current = i === now?.index;
        const visited = seen.has(i);
        const gone = !linear && (i < range.lo || i > range.hi);
        const tag = current ? (done && result >= 0 ? '命中' : '当前') :
          visited ? '已查' : gone ? '排除' : sparse ? (i === range.lo ? '左端' : '右端') : '未查';
        return `<div role="listitem" class="lab-array-item ${current ? 'lab-here' : (visited || gone ? 'lab-visited' : '')}">
          <span>[${i}]</span><b>${num(value)}</b><span>${tag}</span></div>`;
      })}
    </div>`;
  }
  function searchLog(trace, linear) {
    if (!trace.history.length) return `<p class="lab-sub">${trace.done ? '没有读取任何元素。' : '运行后可在这里核对访问顺序。'}</p>`;
    return `<ol class="lab-log">${parts(trace.history, (e, i) =>
      `<li><span>${i+1}</span>
        ${linear ? '' : `<code>[${e.lo}, ${e.hi}]</code>`}
        <code>a[${e.index}] = ${num(e.value)}</code>
        <span>${e.next || '命中'}</span></li>`)}</ol>`;
  }
  function allCases(state) {
    const linear = state.topic === 'linear';
    const cases = linear ? LINEAR_CASES : BINARY_CASES;
    return `<div class="lab-card lab-pad lab-stack">
      <div class="lab-between"><h3>课内四组测试</h3>
        ${button('batch', state[state.topic].batch ? '收起结果' : '运行四组', '', `aria-expanded="${state[state.topic].batch}"`)}</div>
      ${!state[state.topic].batch ?
        `<p class="lab-sub">先预测每组的返回值和${linear ? '比较' : '中点访问'}次数，再运行核对。</p>` :
        `<table class="lab-table"><thead><tr><th>输入</th><th>目标</th><th>返回值</th><th>${linear ? '比较' : '访问'}次数</th></tr></thead>
        <tbody>${parts(cases, input => {
          const t = searchTrace({topic:state.topic, [state.topic]:{...input, step:999}});
          return `<tr><td>${linear ? `[${input.list.join(',')}]` : `1…${input.length}`}</td><td>${t.target}</td><td>${num(t.result)}</td><td>${t.count}</td></tr>`;
        })}</tbody></table>`}
    </div>`;
  }
  function searchView(state) {
    const { topic } = state, linear = topic === 'linear';
    const input = state[topic], trace = searchTrace(state);
    const { target, length, step, now, result, count, last, done } = trace;
    const countName = linear ? '比较次数' : '中点访问次数';
    const cases = linear ? LINEAR_CASES : BINARY_CASES;
    return `${heading(linear ? '逐项查找与边界测试' : '折半查找',
      linear ? '从下标 0 起，找到第一个相等的数就返回它的下标。' : '在递增数组中查找。每轮取闭区间的中点，下标向下取整。',
      choices('查找方式', 'search', {linear:'逐项查找', binary:'折半查找'}, topic))}
      <div class="lab-split lab-search-layout">
        <div class="lab-side">
          <div class="lab-card">
            <form class="lab-pad lab-stack lab-search-form" data-lab-form="search" novalidate>
              <div class="lab-samples" role="group" aria-label="测试用例">${parts(cases, (item, i) =>
                toggle(`case:${i}`, item.name, target === item.target && (linear ?
                  input.list.join() === item.list.join() : input.length === item.length)))}</div>
              <div class="lab-search-fields">
                <label>${linear ? '数组 a' : '有序数组 a'}
                  ${linear ? `<input name="list" data-lab-input="list" autocomplete="off" maxlength="55" aria-describedby="labSearchHint" placeholder="空表" value="${input.list.join(', ')}">` :
                    `<select name="length" data-lab-input="length">${parts([16,1024], n => `<option value="${n}" ${length === n ? 'selected' : ''}>1 至 ${n}</option>`)}</select>`}
                </label>
                <label>目标 x<input name="target" data-lab-input="target" value="${target}" maxlength="6" autocomplete="off"></label>
                <button type="submit" class="lab-btn lab-main" data-lab-submit>${ico('play')}运行</button>
              </div>
              <p class="lab-sub" id="labSearchHint">${linear ? '用逗号分隔，最多 8 个整数。留空可试空表。' : '“中点访问次数”按每轮取出的一个中点计。'}</p>
              <p class="lab-validation" role="alert"></p>
            </form>
            <div class="lab-board lab-search-board">
              <div class="lab-between"><strong>${linear ? `长度 n = ${length}` : `区间 [${now?.lo ?? 0}, ${now?.hi ?? length-1}]`}</strong><span>查找 ${num(target)}</span></div>
              ${arrayDiagram(state, trace)}
              ${length > 16 ? '<p class="lab-sub">仅列出本轮区间的端点与中点，重合的下标只列一次。</p>' : ''}
              <p class="lab-explain">${esc(trace.explain)}</p>
            </div>
            <div class="lab-search-metrics">
              <span>返回值 <b data-lab-result>${done ? num(result) : '—'}</b></span>
              <span>${countName} <b data-lab-comparisons>${count}</b></span>
            </div>
            ${stepControls(step, last)}
          </div>
          ${allCases(state)}
        </div>
        <div class="lab-side">
          <div class="lab-card lab-pad lab-stack">
            ${codeBlock(SEARCH_CODE[topic], trace.line)}
            <div class="lab-between"><h3>访问记录</h3><span class="lab-sub">${done ? '已结束' : step ? '进行中' : '未开始'}</span></div>
            ${searchLog(trace, linear)}
          </div>
          ${linear ? note('怎样计数？', '只数 a[i] == x 的执行次数。循环条件 i < n 不计入。返回 −1 表示没找到。') :
            note('减半轮数和访问次数', '1024 个候选连续减半 10 次后还剩 1 个。用这里的中点规则查末项，还需访问最后一个中点，共 11 次。')}
        </div>
      </div>`;
  }

  // 正解和错因放在同一组题目旁。题目的顺序也是答案缓存使用的顺序。
  const TOPICS = {
    log: {
      name:'指数与对数', short:'指数与对数',
      formula:'若 2ᵏ = n，则 log₂ n = k。同底数的幂相乘，指数相加。幂的幂，指数相乘。',
      questions:[
        ['1024 个候选，每轮恰好减半。几轮后还剩 1 个？', ['8 轮','10 轮','11 轮','16 轮'], 1,
          '1024 = 2¹⁰，除以 2 十次才得到 1。', '这里问的是减半轮数。折半查找剩一个候选时，可能还需要比较它。'],
        ['当 n = 8 时，log₂ n、n、n² 依次是多少？', ['3，8，64','4，8，16','2，8，64','3，8，16'], 0,
          '2³ = 8，所以 log₂ 8 = 3，而 8² = 8 × 8 = 64。', '平方要把 n 与自身相乘。把 n 翻倍得到的是 2n。'],
        ['化简 (2³)² ÷ 2⁴，结果是多少？', ['2','8','4','16'], 2,
          '先算 (2³)² = 2⁶，再除以 2⁴，得到 2² = 4。', '括号外的指数要和括号内的指数相乘，同底数的幂相除才做减法。'],
        ['数组 [3, 5, 3] 把下标映射到元素。只知道元素是 3，能唯一确定下标吗？', ['能，是 0','能，是 2','能，是 1','不能，0 和 2 都可能'], 3,
          '下标 0 和 2 都对应元素 3，所以这个映射在值域上没有唯一的逆映射。', '“查找时返回首个下标”是一条额外约定。先列出所有指向 3 的下标。'],
      ],
    },
    slope: {
      name:'函数、极限与斜率', short:'函数与斜率',
      formula:'割线斜率等于纵坐标之差除以横坐标之差。让非零的横向间隔 h 趋近 0，差商的极限若存在，就是该点的导数。',
      questions:[
        ['当正整数 n 越来越大时，n / (n + 1) 的极限是多少？', ['0','0.5','1','无穷大'], 2,
          '写成 1 − 1/(n + 1)。后一项趋近 0，整个式子就趋近 1。', '分子和分母都在变大。比较它们的比值，可以把分子分母同除以 n。'],
        ['当正整数 n 趋于无穷大时，(1/n²) ÷ (1/n) 的极限是多少？', ['0','1','2','无穷大'], 0,
          '先约分，原式等于 1/n，极限是 0。1/n² 比 1/n 更快趋近 0。', '两项都趋近 0，不能把 0/0 当成数值。先对非零的 n 化简。'],
        ['曲线 y = x² 在 x = 3 处的切线斜率是多少？', ['3','6','7','9'], 1,
          'h ≠ 0 时，[(3 + h)² − 9] / h = 6 + h。让 h 趋近 0，得到 6。', '9 是纵坐标，7 是从 x = 3 到 x = 4 的割线斜率。切线需要让两点靠近。'],
        ['函数 f(x) = x² 在区间 [1, 3] 上的平均变化率是多少？', ['2','3','8','4'], 3,
          '割线斜率 = (9 − 1) / (3 − 1) = 4。', '只做纵坐标相减得到 8，还要除以横坐标的变化量 2。'],
      ],
    },
    trig: {
      name:'三角函数与向量', short:'三角与向量',
      formula:'弧度制下，π 弧度等于 180°。两个非零向量的点积为 0 时，它们互相垂直。向量 AB 等于终点坐标减起点坐标。',
      questions:[
        ['x 用弧度表示。x 趋近 0 时，sin x / x 的极限是多少？', ['0','π','1','不存在'], 2,
          '小角度下 sin x 与 x 等价。对 0 < x < π/2 有 cos x ≤ sin x / x ≤ 1，两边都趋近 1，负侧由偶性可知也相同。', 'x = 0 时原式没有定义，极限讨论的是靠近 0 时的变化。'],
        ['90° 和 180° 分别是多少弧度？', ['π/4 与 π/2','π/2 与 π','π 与 2π','1 与 2'], 1,
          '整圈是 2π 弧度。四分之一圈是 π/2，半圈是 π。', '用圆心角所占整圈的比例乘 2π。'],
        ['从 A(1, 2, 0) 指向 B(3, 1, 4) 的向量是什么？', ['(2, −1, 4)','(−2, 1, −4)','(4, 3, 4)','(2, 1, 4)'], 0,
          '逐项做 B − A，得到 (3 − 1, 1 − 2, 4 − 0) = (2, −1, 4)。', '先确认箭头的方向。交换起点和终点会让每个分量都变号。'],
        ['u = (1, 2)，v = (4, −2)。它们的点积是多少？', ['8','4','−4','0'], 3,
          '1 × 4 + 2 × (−2) = 0。两个向量都非零，因此互相垂直。', '对应位置相乘后要把乘积相加。第二项带有负号。'],
      ],
    },
    matrix: {
      name:'矩阵与内积', short:'矩阵与内积',
      formula:'矩阵乘法要让左矩阵的列数等于右矩阵的行数。结果保留左矩阵的行数和右矩阵的列数。',
      questions:[
        ['A 为 2 × 3 矩阵，B 为 3 × 2 矩阵。AB 的形状是什么？', ['2 × 3','2 × 2','3 × 3','不能相乘'], 1,
          'A 的两行分别与 B 的两列做内积，共得到 2 行 2 列。', '把两个 3 对齐。内侧维数相等，结果看外侧两个维数。'],
        ['仍用 A(2 × 3)、B(3 × 2)。BA 的形状是什么？', ['2 × 2','3 × 2','不能相乘','3 × 3'], 3,
          '按 BA 的顺序写成 (3 × 2)(2 × 3)，内侧都是 2，外侧是 3 和 3。', '换顺序后，结果用的是 B 的行数和 A 的列数。'],
        ['A 的第 1 行是 (2, 0, −1)，B 的第 2 列自上而下是 3、4、5。AB 的第 1 行第 2 列等于多少？', ['11','6','1','−5'], 2,
          '2 × 3 + 0 × 4 + (−1) × 5 = 6 − 5 = 1。', '第 1 行与第 2 列要按位置配对。注意 0 的贡献和最后一项的符号。'],
        ['A、B 都是 2 × 3 矩阵。按通常的矩阵乘法，能算 AB 吗？', ['不能，3 与 2 不相等','能，结果是 2 × 3','能，结果是 2 × 2','能，结果是 3 × 3'], 0,
          'A 的行向量有 3 项，而 B 的列向量只有 2 项，无法配对。', '两个矩阵形状相同就能相加，矩阵乘法另有维数条件。'],
      ],
    },
    probability: {
      name:'排列组合与概率', short:'组合与概率',
      formula:'等可能时，概率等于有利结果数除以全部结果数。独立事件同时发生的概率等于各自概率的乘积。无序选择要去掉重复次序。',
      questions:[
        ['独立抛两次公平硬币，至少一次正面的概率是多少？', ['1/4','1/2','3/4','2/3'], 2,
          '正正、正反、反正、反反四种结果等可能。只有反反不符合，所以概率是 3/4。', '“至少一次”包含两次正面。正反和反正是两个不同结果。'],
        ['独立抛两次公平硬币，恰好一次正面的概率是多少？', ['1/4','1/2','3/4','1'], 1,
          '只有正反、反正两种结果符合，概率是 2/4 = 1/2。', '“恰好一次”要排除两次正面。'],
        ['3 个包独立传送，每包丢失的概率为 0.1。全部送达的概率是多少？', ['0.729','0.7','0.999','0.3'], 0,
          '每包成功概率是 0.9，全部成功概率为 0.9³ = 0.729。', '1 − 0.1³ 只排除了全部丢失，它表示至少一包送达。'],
        ['从 5 个不同数字中选出 2 个组成无序集合，有几种选法？', ['5','20','25','10'], 3,
          '先后选两个不同数字有 5 × 4 种次序。每一对计了两次，除以 2 得 10。', '交换两个数字不会产生新的集合。'],
      ],
    },
  };

  function mathAid(topic, index, aid) {
    if (topic === 'log' && !index) {
      const remaining = 1024 >> aid.halves;
      return `<div class="lab-card lab-pad lab-stack">
        <h3>动手减半</h3>
        <div class="lab-board lab-mini-board">
          <div class="lab-between"><span>第 ${aid.halves} 轮</span><strong>剩 ${remaining} 个</strong></div>
          <code>${aid.halves ? `${remaining * 2} ÷ 2 = ${remaining}` : '从 1024 开始'}</code>
        </div>
        <div class="lab-tools">${button('half:reset', '重置', 'lab-ghost', inactive(aid.halves === 0))}
          ${button('half:next', '再减半', '', inactive(remaining === 1))}</div>
      </div>`;
    }
    if (topic === 'slope' && index === 2) {
      const h = [1, 0.5, 0.1, 0.01][aid.h];
      // (3,9) 固定，随着 h 变小，第二个端点趋近它。显示范围 x=2…4.2。
      const point = x => `${(25 + (x - 2) * 110).toFixed(2)},${(148 - (x*x-4) * 9).toFixed(2)}`;
      const curve = Array.from({length:45}, (_, i) => point(2 + i/20)).join(' ');
      const line = x => `${25+(x-2)*110},${148-(5+(6+h)*(x-3))*9}`;
      const [x,y] = point(3+h).split(',');
      return `<div class="lab-card lab-pad lab-stack">
        <h3>让割线靠近切线</h3>
        <div class="lab-board lab-mini-board">
          <svg role="img" class="lab-plot" viewBox="0 0 288 176" aria-label="曲线 y 等于 x 平方。绿色实线为曲线，虚线为通过 x 等于 3 和 ${3+h} 两点的割线">
            <path class="lab-plot-axis" d="M20 8V154H277 M135 103V154"/>
            <polyline points="${curve}"/><polyline class="lab-secant" points="${line(2.28)} ${line(4.2)}"/>
            <circle cx="135" cy="103" r="4"/><circle class="lab-point" cx="${x}" cy="${y}" r="4"/>
            <text x="129" y="171">3</text><text x="255" y="171">x</text>
            <text x="32" y="28">y = x²</text><text x="149" y="122">(3, 9)</text>
          </svg>
          <div class="lab-between"><code>h = ${h}</code><b>割线斜率 ${6+h}</b></div>
        </div>
        ${choices('横坐标间隔 h', 'interval', {0:'1', 1:'0.5', 2:'0.1', 3:'0.01'}, aid.h)}
        <p class="lab-sub">选更小的 h，观察虚线和斜率怎样变化。h 取 0 时差商无定义。</p>
      </div>`;
    }
    return '';
  }
  function mathView(state) {
    const { topic, current, answers, first, aid } = state, t = TOPICS[topic];
    const i = current[topic], qs = t.questions;
    const [q, opts, correct, why, hint] = qs[i];
    const chosen = answers[topic][i], done = chosen !== null;
    const original = first[topic];
    const tries = original.filter(v => v !== null).length;
    const count = qs.filter((item,j) => original[j] === item[2]).length;
    const pending = qs.findIndex((item,j) => answers[topic][j] !== item[2]);
    const again = i === qs.length - 1 && pending >= 0 && pending !== i;
    const canAdvance = i < qs.length - 1 || again;
    return `${heading(t.name, '每组 4 题。先选答案，再对照解析订正。')}
      ${choices('数学热身主题', 'topic', Object.fromEntries(Object.entries(TOPICS).map(([k,v]) => [k, v.short])), topic, 'lab-quiz-topics')}
      <div class="lab-split lab-quiz-layout">
        <div class="lab-card lab-pad lab-stack">
          <div class="lab-between"><strong>第 ${i+1} / ${qs.length} 题</strong>
            <div class="lab-questions" role="group" aria-label="选题">${parts(qs, (item,j) => {
              const answer = answers[topic][j];
              const good = answer === item[2];
              return button(`question:${j}`, `${j+1}${answer === null ? '' : ico(good ? 'check' : 'wrong')}`,
                `lab-qnum ${answer !== null && !good ? 'lab-mistake' : ''}`,
                `${j === i ? 'aria-current="step"' : ''} aria-label="第 ${j+1} 题，${answer === null ? '待答' : good ? '答对' : '待订正'}"`);
            })}</div>
          </div>
          <h3 class="lab-question" id="labQ">${esc(q)}</h3>
          <div class="lab-options" role="group" aria-labelledby="labQ">
            ${parts(opts, (opt,j) => {
              const right = done && j === correct, selected = chosen === j;
              const tag = [selected && '你的选择', right && '正确答案'].filter(Boolean).join(' · ');
              return button(`answer:${j}`, `<span class="lab-letter">${'ABCD'[j]}</span><span>${esc(opt)}</span>
                ${tag ? `<strong>${tag}</strong>` : ''}`,
                `lab-answer ${right ? 'lab-right' : selected ? 'lab-wrong' : ''}`,
                `aria-pressed="${selected}" data-q="${i}" data-o="${j}"`);
            })}
          </div>
          ${done ? note(chosen === correct ? (original[i] === correct ? '回答正确' : '已订正') : '再想一步',
            `${chosen === correct ? '' : esc(hint) + ' '}${esc(why)}`, chosen === correct ? '' : 'lab-warn') : ''}
          <div class="lab-between lab-question-actions">
            ${button('qprev', `${ico('back')}上一题`, '', inactive(i === 0))}
            ${done ? button('retry', '重答本题', 'lab-ghost') : ''}
            ${button('qnext', `${again ? (answers[topic][pending] === null ? '回到未答题' : '回去订正') : '下一题'}${ico('next')}`, 'lab-main', inactive(!canAdvance))}
          </div>
        </div>
        <div class="lab-side">
          ${mathAid(topic, i, aid)}
          <div class="lab-card lab-pad lab-stack">
            <div class="lab-between"><h3>本组记录</h3><span class="lab-sub">已尝试 ${tries} / ${qs.length} 题</span></div>
            <p>首次答对 <b>${count}</b> 题${pending < 0 ? '，本组已全部答对。' : '。重答会保留首次结果。'}</p>
            ${detail('查看公式提示', `<p>${esc(t.formula)}</p>`)}
            ${tries ? button('restart', `${ico('reset')}清空本组重做`, 'lab-ghost') : ''}
          </div>
        </div>
      </div>`;
  }

  // 只读写自己的键。浏览器禁用持久存储时保留同一页面内的实验状态。
  let sessionCopy, temporary = false;
  function readState() {
    let saved;
    try { saved = temporary ? sessionCopy : JSON.parse(localStorage.getItem(STORE)); }
    catch { saved = sessionCopy; }
    const b = saved?.binary, t = saved?.trace, s = saved?.search, m = saved?.math;
    const width = widthOf(b?.width), limit = 2 ** (width - 1);
    const state = {
      kind:oneOf(saved?.kind, Object.keys(LABS)),
      binary:{
        mode:oneOf(b?.mode, ['bits','add']), width, compareShifts:b?.compareShifts === true,
        word:bounded(b?.word, 0, 2 * limit - 1, width === 4 ? 5 : 22),
        a:bounded(b?.a, -limit, limit - 1, 5), b:bounded(b?.b, -limit, limit - 1, 3),
        minus:b?.minus === true, column:bounded(b?.column, 0, width - 1, width - 1),
      },
      trace:{
        topic:oneOf(t?.topic, Object.keys(DEMOS)), steps:{},
        reverse:t?.reverse === true, depth:bounded(t?.depth, 0, 5, 3),
      },
      search:{topic:oneOf(s?.topic, ['linear','binary'])},
      math:{topic:oneOf(m?.topic, Object.keys(TOPICS)), current:{}, answers:{}, first:{},
        aid:{halves:bounded(m?.aid?.halves, 0, 10), h:bounded(m?.aid?.h, 0, 3)}},
    };
    for (const topic of Object.keys(DEMOS)) {
      const last = programOf({...state.trace, topic}).states.length - 1;
      state.trace.steps[topic] = bounded(t?.steps?.[topic], 0, last);
    }
    for (const topic of ['linear','binary']) {
      const item = s?.[topic], linear = topic === 'linear';
      const input = {
        target:bounded(item?.target, -9999, 9999, linear ? 3 : 1),
        batch:item?.batch === true, step:0,
      };
      if (linear) {
        const list = item?.list;
        input.list = Array.isArray(list) && list.length <= 8 && list.every(n => bounded(n,-999,999) === n) ?
          list : [3,5,9];
      } else input.length = item?.length === 1024 ? 1024 : 16;
      input.step = bounded(item?.step, 0, searchTrace({topic, [topic]:input}).last);
      state.search[topic] = input;
    }
    for (const [topic, {questions}] of Object.entries(TOPICS)) {
      state.math.current[topic] = bounded(m?.current?.[topic], 0, questions.length - 1);
      for (const key of ['answers','first']) {
        state.math[key][topic] = questions.map((q,i) => bounded(m?.[key]?.[topic]?.[i], 0, q[1].length - 1, null));
      }
    }
    return state;
  }
  function saveState(state) {
    sessionCopy = state;
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
      temporary = false;
      return true;
    } catch { temporary = true; return false; }
  }
  function goToDay(state, shortcut) {
    if (!shortcut) return;
    const route = forDay(shortcut.day);
    if (!route) return;
    const {kind, topic} = route;
    state.kind = kind;
    const page = state[kind];
    if (kind === 'binary') {
      page.mode = topic;
      page.compareShifts = !!route.compareShifts;
      const w = route.width, limit = 2 ** (w - 1);
      page.word = wordOf(route.word ?? signed(page.word, page.width), w);
      page.width = w;
      page.column = w - 1;
      if (topic === 'add') {
        Object.assign(page, {a:route.a, b:route.b, minus:false});
      } else {
        page.a = bounded(page.a, -limit, limit - 1, 5);
        page.b = bounded(page.b, -limit, limit - 1, 3);
      }
      return;
    }
    page.topic = topic;
    if (kind === 'trace') {
      page.steps[topic] = route.step || 0;
      if (topic === 'sum') page.depth = 3;
      if (topic === 'list') page.reverse = false;
    } else if (kind === 'search') {
      page[topic] = topic === 'linear' ?
        {list:[3,5,9], target:3, step:0, batch:false} : {length:16, target:1, step:0, batch:false};
    } else if (kind === 'math') page.current[topic] = route.question ?? 0;
  }
  function adjustWidth(page, width) {
    if (width === page.width) return '';
    const old = signed(page.word, page.width), limit = 2 ** (width - 1);
    page.width = width;
    page.word = wordOf(old, width);
    page.column = width - 1;
    delete page.shift;
    if ([page.a, page.b].some(x => x < -limit || x >= limit)) {
      Object.assign(page, {a:5, b:3, minus:false});
      if (page.mode === 'add') return '原操作数超出 4 位补码范围，已切换到示例 5 + 3。';
    }
    if (page.mode === 'bits' && width === 4 && old !== signed(page.word, width)) {
      return `原数 ${num(old)} 超出 4 位补码范围，只保留了低 4 位。`;
    }
    if (page.mode === 'bits' && width === 8 && old < 0) return '扩展为 8 位补码时，左端补 1，保留原来的负数值。';
    return '';
  }
  function operateBinary(page, action, value) {
    const w = page.width;
    delete page.shift;
    if (action === 'mode') page.mode = value;
    else if (action === 'width') return adjustWidth(page, +value);
    else if (action === 'bit') page.word ^= 1 << +value;
    else if (action === 'sample') page.word = wordOf(+value, w);
    else if (action === 'shift') {
      page.shift = {from:page.word, arithmetic:+value === 0};
      page.word = wordOf((+value === 0 ? signed(page.word,w) : page.word) >> 1, w);
    } else if (action === 'example') {
      const [a, b, minus] = value.split(',').map(Number);
      Object.assign(page, {a, b, minus:!!minus, column:w-1});
    } else if (action === 'column') page.column = +value;
    return '';
  }
  function operateTrace(page, action, value) {
    const topic = page.topic;
    if (action === 'demo') page.topic = value;
    if (action === 'order') page.reverse = value === 'reverse';
    if (action === 'depth') {
      page.depth = +value;
      page.steps.sum = 0;
    }
    if (action === 'prev') page.steps[topic]--;
    if (action === 'next') page.steps[topic]++;
    if (action === 'reset') page.steps[topic] = 0;
  }
  function operateSearch(page, action, value) {
    const input = page[page.topic];
    if (action === 'search') page.topic = value;
    if (action === 'case') {
      const item = (page.topic === 'linear' ? LINEAR_CASES : BINARY_CASES)[+value];
      Object.assign(input, page.topic === 'linear' ? {list:[...item.list]} : {length:item.length});
      input.target = item.target;
      input.step = searchTrace(page).last;
    }
    if (action === 'batch') input.batch = !input.batch;
    if (action === 'prev') input.step--;
    if (action === 'next') input.step = Math.min(searchTrace(page).last, input.step+1);
    if (action === 'reset') input.step = 0;
    if (action === 'run') input.step = searchTrace(page).last;
  }
  function operateMath(page, action, value) {
    const { topic, current, answers, first } = page, index = current[topic];
    if (action === 'topic') page.topic = value;
    if (action === 'question') current[topic] = +value;
    if (action === 'answer') {
      answers[topic][index] = +value;
      first[topic][index] ??= +value;
    }
    if (action === 'qnext') {
      const qs = TOPICS[topic].questions;
      current[topic] = index < qs.length - 1 ? index + 1 :
        qs.findIndex((q,i) => answers[topic][i] !== q[2]);
    }
    if (action === 'qprev') current[topic]--;
    if (action === 'retry') answers[topic][index] = null;
    if (action === 'restart') {
      current[topic] = 0;
      answers[topic].fill(null);
      first[topic].fill(null);
      if (topic === 'log') page.aid.halves = 0;
      if (topic === 'slope') page.aid.h = 0;
    }
    if (action === 'half') page.aid.halves = value === 'reset' ? 0 : page.aid.halves + 1;
    if (action === 'interval') page.aid.h = +value;
  }

  const integerText = text => text.trim().replace(/^[−－]/, '-').replace(/^＋/, '+');
  const asInteger = (text, limit) => {
    const t = integerText(text);
    return /^[+-]?\d+$/.test(t) && Math.abs(Number(t)) <= limit ? Number(t) : NaN;
  };
  function parseForm(state, form) {
    const fields = form.elements;
    const fail = (name, message) => {
      const control = fields.namedItem(name);
      control.setAttribute('aria-invalid', 'true');
      form.querySelector('.lab-validation').textContent = message;
      control.focus();
      return false;
    };
    if (form.dataset.labForm === 'add') {
      const page = state.binary, limit = 2 ** (page.width - 1);
      const input = {};
      for (const key of ['a', 'b']) {
        const n = asInteger(fields.namedItem(key).value, limit);
        if (!Number.isInteger(n) || n >= limit) return fail(key, `请输入 −${limit} 至 ${limit - 1} 之间的整数。`);
        input[key] = n;
      }
      Object.assign(page, input, {minus:fields.namedItem('operation').value === 'minus', column:page.width-1});
    } else {
      const page = state.search;
      const input = page[page.topic];
      const target = asInteger(fields.namedItem('target').value, 9999);
      if (!Number.isInteger(target)) return fail('target', '目标必须是 −9999 至 9999 之间的整数。');
      if (page.topic === 'linear') {
        const source = fields.namedItem('list').value.trim().replace(/^\[(.*)\]$/, '$1').trim();
        const list = source ? source.split(/\s*[,，]\s*|\s+/).map(n => asInteger(n, 999)) : [];
        if (list.length > 8 || !list.every(Number.isInteger)) {
          return fail('list', '请填入最多 8 个 −999 至 999 之间的整数。空表可留空。');
        }
        input.list = list;
      } else input.length = +fields.namedItem('length').value;
      Object.assign(input, {target, step:0});
    }
    return true;
  }
  function announce(state) {
    const {kind} = state, page = state[kind], { topic } = page;
    if (kind === 'binary') {
      const {width, word, a, b, minus} = page;
      if (page.mode === 'bits') return `${width} 位，无符号数 ${word}，补码 ${signed(word,width)}。`;
      const result = calculate(a,b,minus,width);
      return `数学结果 ${result.exact}，${width} 位补码 ${result.result}，${result.overflow ? '发生溢出' : '没有溢出'}。`;
    }
    if (kind === 'trace') {
      const index = page.steps[topic], demo = programOf(page);
      return `${demo.title}，第 ${index+1} 步。${demo.states[index].description}`;
    }
    if (kind === 'search') {
      const trace = searchTrace(page);
      return `${trace.explain} ${topic === 'linear' ? '比较' : '访问中点'} ${trace.count} 次。`;
    }
    const i = page.current[topic], [q, opts, correct, why] = TOPICS[topic].questions[i];
    const chosen = page.answers[topic][i];
    return chosen === null ? `第 ${i+1} 题，${q}` :
      `${chosen === correct ? '回答正确' : `正确答案是 ${opts[correct]}`}。${why}`;
  }

  function render(container, shortcut) {
    const state = readState();
    goToDay(state, shortcut);
    container.innerHTML = `<div class="lab-shell">
      <div class="lab-switch" role="group" aria-label="选择实验">
        ${parts(Object.entries(LABS), ([key, names]) =>
          button(`lab:${key}`, `${ico(key)}<span class="lab-full">${names[1]}</span><span class="lab-short">${names[0]}</span>`,
            'lab-switch-btn', `aria-label="${names[1]}" aria-pressed="${key === state.kind}"`))}
      </div>
      <div class="lab-body"></div>
      <p class="lab-storage"></p>
      <div class="lab-sr" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>`;
    const shell = container.firstElementChild;
    const body = shell.querySelector('.lab-body');
    const status = shell.querySelector('[role="status"]');
    const views = {binary:binaryView, trace:traceView, search:searchView, math:mathView};

    function paint(action = '', message = '') {
      const dirty = body.querySelector('form[data-dirty]');
      const draft = dirty && ['column','batch'].includes(action) ? new FormData(dirty) : null;
      const old = document.activeElement;
      const focused = body.contains(old);
      const open = [...body.querySelectorAll('details[open] summary')].map(el => el.textContent);
      const saved = saveState(state);
      shell.querySelector('.lab-storage').textContent = saved ? '' : '浏览器未允许保存，实验状态只在当前页面保留。';
      shell.querySelectorAll('.lab-switch-btn').forEach(b =>
        b.setAttribute('aria-pressed', String(b.dataset.lab === `lab:${state.kind}`)));
      body.innerHTML = views[state.kind](state[state.kind]);
      if (draft) {
        const fresh = body.querySelector('form');
        fresh.dataset.dirty = 'true';
        for (const [key,value] of draft) fresh.elements.namedItem(key).value = value;
        if (state.kind === 'search') body.querySelector('[data-lab="next"]').removeAttribute('aria-disabled');
      }
      if (message) body.querySelector('.lab-message').textContent = message;
      for (const summary of body.querySelectorAll('summary')) {
        if (open.includes(summary.textContent)) summary.parentElement.open = true;
      }
      // 重绘后恢复同一控件的焦点。到达步进边界仍可 Tab 或用方向键回退。
      if (focused) {
        let next;
        for (const key of ['data-lab','data-lab-input','data-lab-change','data-lab-submit']) {
          if (old.hasAttribute(key)) next = [...body.querySelectorAll(`[${key}]`)]
            .find(el => el.getAttribute(key) === old.getAttribute(key));
        }
        if (['retry','restart','qprev','qnext'].includes(action)) next = body.querySelector('.lab-answer');
        if (next) {
          next.focus({preventScroll:true});
          const box = next.getBoundingClientRect();
          if (box.bottom < 0 || box.top > innerHeight) next.scrollIntoView({block:'center', behavior:'instant'});
        }
      }
      if (action === 'half') status.textContent = body.querySelector('.lab-mini-board').innerText;
      else if (action === 'interval') status.textContent = body.querySelector('.lab-mini-board .lab-between').innerText;
      else if (action === 'column') status.textContent = body.querySelector('.lab-column-info').innerText;
      else if (action === 'batch') status.textContent = body.querySelector('.lab-table') ? '四组测试已运行，结果见下表。' : '已收起测试结果。';
      else if (action) status.textContent = message || announce(state);
    }
    const commands = {binary:operateBinary, trace:operateTrace, search:operateSearch, math:operateMath};
    function execute(action, value) {
      const form = body.querySelector('form[data-dirty]');
      if (state.kind === 'search' && form && action === 'next' && !parseForm(state, form)) return;
      let message = '';
      if (action === 'lab') state.kind = value;
      else message = commands[state.kind](state[state.kind], action, value);
      paint(action, message);
    }
    shell.onclick = e => {
      const btn = e.target.closest('button[data-lab]');
      if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
      execute(...btn.dataset.lab.split(':'));
    };
    shell.onchange = e => {
      const key = e.target.dataset.labChange;
      if (key) execute(key, e.target.value);
    };
    shell.oninput = e => {
      const form = e.target.form;
      if (!form) return;
      form.dataset.dirty = 'true';
      e.target.removeAttribute('aria-invalid');
      const validation = form.querySelector('.lab-validation');
      validation.textContent = '';
      if (state.kind === 'search') {
        body.querySelector('[data-lab="next"]').removeAttribute('aria-disabled');
      }
    };
    shell.onsubmit = e => {
      e.preventDefault();
      if (!parseForm(state, e.target)) return;
      if (state.kind === 'search') operateSearch(state.search, 'run');
      paint('submit');
    };
    shell.onkeydown = e => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      const group = e.target.closest('.lab-controls, .lab-bits, .lab-switch, .lab-choices, .lab-questions, .lab-columns');
      if (!group || !e.target.matches('button')) return;
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      if (group.classList.contains('lab-controls')) {
        const key = delta === 1 ? 'next' : 'prev';
        group.querySelector(`[data-lab="${key}"]`)?.click();
      } else {
        const buttons = [...group.querySelectorAll('button')];
        buttons[(buttons.indexOf(e.target) + delta + buttons.length) % buttons.length].focus();
      }
    };
    paint();
  }

  window.CS_LABS = {forDay, render};
})();
