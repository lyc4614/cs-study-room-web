(function (global) {
  'use strict';
  // Each starter is a runnable, incomplete program. A second version can be
  // compared alongside it without overwriting the learner's own file.
  const groups=['输入与计算','判断与循环','数组与函数','查找与排序','综合项目'];
  const group=id=>groups[id<=3?0:id<=8?1:id<=11?2:id<=16?3:4];
  function program(body,helper=''){
    const main=body.split('\n').map(line=>line?'  '+line:'').join('\n');
    return `#include <stdio.h>\n\n${helper?helper+'\n\n':''}int main(void) {\n${main}\n  return 0;\n}\n`;
  }
  function problem(title,topic,minutes,goal,hint,extension,cases,start,answer,opening='',reference=''){
    return {title,topic,minutes,goal,hint,extension,cases:cases.map(([input,expected,name])=>({input,expected:String(expected),name})),
      starter:program(start,opening),answer:program(answer,reference)};
  }
  const read2='int a, b;\nscanf("%d %d", &a, &b);\n';
  const readN='int n;\nscanf("%d", &n);\n';
  const array='int a[50];\nfor (int i = 0; i < n; i++) {\n  scanf("%d", &a[i]);\n}\n';
  const printArray='for (int i = 0; i < n; i++) {\n  printf("%d ", a[i]);\n}';
  const search='int n, x;\nscanf("%d %d", &n, &x);\n'+array+'int pos = -1;\n';
  const scores=readN+array;
  const list=[
    problem('输出第一行','printf',5,
      '把屏幕上的问候语改成 Hello, CS!，保留逗号、空格和感叹号。无需输入。先运行起步代码，看看它和目标差在哪里。',
      '只改双引号内的文字。末尾的 \\n 表示换行，分号要留在右括号外。','在下一行打印自己的名字，运行看看两行之间的换行符放在哪里。',
      [['','Hello, CS!','问候语']],
      'printf("Hello!\\n");','printf("Hello, CS!\\n");'),
    problem('两个整数相加','scanf 与变量',10,
      '输入两个整数 a 和 b，各在 −1000 到 1000 之间。只输出它们的和，不要打印输入提示。',
      'scanf 已把两个数放进 a 和 b。把 result 右边的 0 换成一个用到这两个变量的式子。','改成输出 a − b，交换输入顺序后先预测答案。',
      [['2 3',5,'两个正数'],['-5 3',-2,'一正一负'],['0 0',0,'全零'],['-60 -8',-68,'全负数'],['1000 -1000',0,'相互抵消']],
      read2+'int result = 0;\nprintf("%d\\n", result);',read2+'int result = a + b;\nprintf("%d\\n", result);'),
    problem('秒数换算','整除与取余',12,
      '输入距零点经过的秒数 t（0～86399）。按顺序输出时、分、秒三个整数，空格分开，无需补零。',
      '一小时是 3600 秒。先看 t / 3600，再看剩下的 t % 3600 秒里有多少个整分钟。','反向输入三个整数，换算成总秒数，与原来的数核对。',
      [['3661','1 1 1','时分秒都有值'],['0','0 0 0','零点'],['59','0 0 59','不足一分钟'],['3600','1 0 0','整点'],['86399','23 59 59','最后一秒']],
      'int t;\nscanf("%d", &t);\nint h = t / 3600;\nint m = 0, s = 0;\nprintf("%d %d %d\\n", h, m, s);',
      'int t;\nscanf("%d", &t);\nint h = t / 3600;\nint m = t % 3600 / 60;\nint s = t % 60;\nprintf("%d %d %d\\n", h, m, s);'),
    problem('三数取最大','条件判断',12,
      '输入三个整数，每个绝对值不超过 1000。输出最大值，即使它多次出现也只输出一次。',
      '先让第一个数成为候选者，再分别与其余两个数比较。把候选者从 0 开始会漏掉全负数。','再输出最大值对应的第一个位置。思考 > 与 >= 的区别。',
      [['3 9 5',9,'中间最大'],['-8 -2 -4',-2,'全负数'],['7 7 1',7,'最大值并列'],['0 0 0',0,'都相等'],['13 -9 4',13,'开头最大'],['1 2 3',3,'结尾最大']],
      'int a, b, c;\nscanf("%d %d %d", &a, &b, &c);\nint best = a;\n// 依次检查 b 和 c\nprintf("%d\\n", best);',
      'int a, b, c;\nscanf("%d %d %d", &a, &b, &c);\nint best = a;\nif (b > best) best = b;\nif (c > best) best = c;\nprintf("%d\\n", best);'),
    problem('分数分级','if / else',12,
      '输入 0～100 的整数分数。90 分及以上输出 A，75～89 输出 B，60～74 输出 C，低于 60 输出 D。',
      '从最高分段开始写 if 和 else if。每次进入下一条分支时，上一个条件已经不成立了。','再增加一档 95 分及以上的 A+，用 94 和 95 分测试。',
      [['80','B','普通分数'],['90','A','A 的下界'],['89','B','B 的上界'],['75','B','B 的下界'],['74','C','C 的上界'],['60','C','及格线'],['59','D','差一分及格'],['0','D','最低分'],['100','A','满分']],
      'int s;\nscanf("%d", &s);\nif (s >= 90) printf("A");\nelse printf("D");',
      'int s;\nscanf("%d", &s);\nif (s >= 90) printf("A");\nelse if (s >= 75) printf("B");\nelse if (s >= 60) printf("C");\nelse printf("D");'),
    problem('累加到 n','for 循环',12,
      '输入 n（0～1000）。用循环求 1 到 n 的整数和，包含 n。n 为 0 时输出 0。',
      '每一轮把当前的 i 加进 sum。把 printf 放在循环外，避免每次都打印中间值。','只加偶数。分别试试 n 等于 5 和 6。',
      [['5',15,'常规累加'],['0',0,'零次循环'],['1',1,'一次循环'],['10',55,'两位数'],['1000',500500,'大一点的 n']],
      readN+'int sum = 0;\nfor (int i = 1; i <= n; i++) {\n  // 在这里更新 sum\n}\nprintf("%d\\n", sum);',
      readN+'int sum = 0;\nfor (int i = 1; i <= n; i++) {\n  sum += i;\n}\nprintf("%d\\n", sum);'),
    problem('数字反转','while 循环',15,
      '输入 0～999999 的整数，把数字反过来作为一个整数输出。1200 变为 21，0 仍是 0。',
      'n % 10 是最后一位。把之前的结果乘 10 再加上这一位，之后用 n / 10 去掉末位。','判断原数是否等于反转后的结果，试试 1001 和 1021。',
      [['1234',4321,'四位数'],['1200',21,'末尾有零'],['0',0,'单个零'],['7',7,'一位数'],['105009',900501,'中间有零']],
      readN+'int rev = 0;\nwhile (n > 0) {\n  // 取末位并拼到 rev 后面\n  n /= 10;\n}\nprintf("%d\\n", rev);',
      readN+'int rev = 0;\nwhile (n > 0) {\n  rev = rev * 10 + n % 10;\n  n /= 10;\n}\nprintf("%d\\n", rev);'),
    problem('猜数回合','循环与提前结束',20,
      '输入谜底和一串猜测值，均为 1～100 的整数。只处理前 5 个猜测，多余输入忽略。每轮输出 SMALL（猜小）、BIG（猜大）或 YES（猜中）。猜中、用完 5 轮或没有更多输入时停止。',
      'scanf 成功读取一个整数才会返回 1。每轮先检查输入，再判断相等、偏小、偏大。猜中后用 break。','增加猜测次数统计，试试第一次就中和第五次才中的情况。',
      [['42 20 60 42 99','SMALL BIG YES','猜中后停止'],['1 1','YES','第一次就中'],['50 99 80 28 30 49','BIG BIG SMALL SMALL SMALL','五次都未中'],['90 1 99','SMALL BIG','输入提前结束'],['50 1 2 3 4 50','SMALL SMALL SMALL SMALL YES','最后一次猜中']],
      'int secret, guess;\nscanf("%d", &secret);\nfor (int i = 0; i < 5; i++) {\n  if (scanf("%d", &guess) != 1) break;\n  // 根据大小输出提示\n}',
      'int secret, guess;\nscanf("%d", &secret);\nfor (int i = 0; i < 5; i++) {\n  if (scanf("%d", &guess) != 1) break;\n  if (guess == secret) {\n    printf("YES\\n");\n    break;\n  }\n  if (guess < secret) printf("SMALL\\n");\n  else printf("BIG\\n");\n}'),
    problem('数组逆序','数组与下标',15,
      '输入 n（0～50），再输入 n 个整数。按原顺序的反向逐个输出，用空格分开。空数组无需输出。',
      '最后一个元素的下标是 n − 1。从这个位置倒着走，直到下标 0。n 为 0 时循环条件应一开始就不成立。','原地交换两端的元素，改用正序循环输出。',
      [['4 2 7 1 8','8 1 7 2','顺序颠倒'],['0','','空数组'],['1 -2','-2','单个元素'],['5 0 -3 0 4 4','4 4 0 -3 0','重复与负数']],
      scores+printArray,
      scores+'for (int i = n - 1; i >= 0; i--) {\n  printf("%d ", a[i]);\n}'),
    problem('统计最高分','数组与计数',18,
      '输入 n（1～50）和 n 个 0～100 的整数分数。输出最高分与取得该分数的人数，用空格分开。',
      '先让第一个人成为暂时最高分，人数为 1。继续向后扫描，遇到更高分时重置人数，相同就加 1。','用 5 80 80 90 91 91 验证计数器，再改为边读边算，不保存数组。',
      [['5 70 99 99 80 60','99 2','并列第一'],['1 0','0 1','一位同学'],['4 5 5 5 5','5 4','全都一样'],['5 80 80 90 91 91','91 2','后面有更高分'],['3 100 99 98','100 1','首项最高']],
      scores+'int best = a[0], count = 0;\n// 只扫描一遍，维护最高分和人数\nprintf("%d %d\\n", best, count);',
      scores+'int best = a[0], count = 1;\nfor (int i = 1; i < n; i++) {\n  if (a[i] > best) {\n    best = a[i];\n    count = 1;\n  } else if (a[i] == best) count++;\n}\nprintf("%d %d\\n", best, count);'),
    problem('函数求公因数','函数与参数',20,
      '输入两个 1～10000 的正整数。补全 gcd 函数，返回它们的最大公因数，主函数负责打印。',
      '用辗转相除法。只要 b 不为 0，就先保存 a % b，再把 a、b 分别换成原来的 b 和余数。','写一个函数算最小公倍数。用最大公因数先除后乘。',
      [['48 18',6,'一般情况'],['7 13',1,'互质'],['12 12',12,'相等'],['6 42',6,'第一个较小'],['10000 1',1,'含 1']],
      read2+'printf("%d\\n", gcd(a, b));',read2+'printf("%d\\n", gcd(a, b));',
      'int gcd(int a, int b) {\n  // 在这里反复求余\n  return a;\n}',
      'int gcd(int a, int b) {\n  while (b != 0) {\n    int r = a % b;\n    a = b;\n    b = r;\n  }\n  return a;\n}'),
    problem('逐项查找','线性查找',15,
      '先输入长度 n（0～50）和目标 x，再输入 n 个整数。输出第一个等于 x 的元素下标，从 0 开始。找不到时输出 −1。',
      '从左到右比较 a[i] 和 x。遇到匹配就保存 i 并结束循环，否则重复项可能把答案覆盖掉。','改成查找最后一次出现的位置。用相同输入比较两种答案。',
      [['5 3 2 3 4 3 1',1,'取第一个匹配'],['0 8',-1,'空数组'],['1 7 7',0,'下标零'],['3 8 3 5 9',-1,'未找到'],['3 9 3 5 9',2,'末尾命中']],
      search+'// 从第 0 项开始找\nprintf("%d\\n", pos);',
      search+'for (int i = 0; i < n; i++) {\n  if (a[i] == x) {\n    pos = i;\n    break;\n  }\n}\nprintf("%d\\n", pos);'),
    problem('折半查找','二分与边界',25,
      '先输入长度 n（0～50）和目标 x，再输入 n 个严格递增的整数。用折半查找输出下标，从 0 开始。找不到时输出 −1。',
      '把左右端点都算进候选区间。中间数偏小时，左端点直接移到 mid + 1。只剩一个数时也要检查。','给两种查找各加一个比较计数器。在同一组递增数据上找最后一项。',
      [['5 12 1 3 5 8 12',4,'末尾命中'],['0 4',-1,'空数组'],['1 8 8',0,'唯一候选'],['4 -8 -8 -1 2 13',0,'开头命中'],['4 5 1 4 6 9',-1,'落在两项之间'],['3 7 1 3 6',-1,'大于最大值'],['3 2 1 2 3',1,'正中间']],
      search+'int left = 0, right = n - 1;\n// 在候选区间内反复取中点\nprintf("%d\\n", pos);',
      search+'int left = 0, right = n - 1;\nwhile (left <= right) {\n  int mid = left + (right - left) / 2;\n  if (a[mid] == x) {\n    pos = mid;\n    break;\n  }\n  if (a[mid] < x) left = mid + 1;\n  else right = mid - 1;\n}\nprintf("%d\\n", pos);'),
    problem('插入排序','双层循环',25,
      '输入长度 n（0～50）和 n 个整数。用插入排序使数组从小到大排列，保留重复项。空数组无需输出。',
      '把前 i 项看成已经排好的一手牌。先把 a[i] 存到 key，再把前面比它大的元素逐一右移。先检查下标再访问数组。',
      '改成从大到小排列。记录原数组已排序和完全逆序时各需移动几次。',
      [['5 3 1 5 2 4','1 2 3 4 5','乱序'],['0','','空数组'],['1 -1','-1','单项'],['5 3 2 1 0 -1','-1 0 1 2 3','完全逆序'],['6 -3 9 0 -3 8 8','-3 -3 0 8 8 9','重复和负数'],['4 1 2 3 4','1 2 3 4','已经有序']],
      scores+'for (int i = 1; i < n; i++) {\n  int key = a[i];\n  // 找到插入位置\n}\n'+printArray,
      scores+'for (int i = 1; i < n; i++) {\n  int key = a[i], j = i - 1;\n  while (j >= 0 && a[j] > key) {\n    a[j + 1] = a[j];\n    j--;\n  }\n  a[j + 1] = key;\n}\n'+printArray),
    problem('有序表去重','相邻比较',18,
      '输入长度 n（0～50）和 n 个从小到大排列的整数，相邻元素可以相等。在原数组前端写回去重结果，输出这个有效前缀，每种数只保留一次。空表无需输出。',
      'write 从 0 开始。当前数字与已写回的最后一个数字不同时，将它写到 a[write] 并递增 write。先判断 write == 0，避免访问负下标。',
      '如果允许每个数字最多出现两次，应该和已写回的哪一项比较？',
      [['6 1 1 2 2 2 4','1 2 4','连续重复'],['0','','空表'],['1 0','0','单个元素'],['4 7 7 7 7','7','全部相同'],['4 -5 -1 0 6','-5 -1 0 6','没有重复']],
      scores+printArray,
      scores+'int write = 0;\nfor (int i = 0; i < n; i++) {\n  if (write == 0 || a[i] != a[write - 1]) {\n    a[write] = a[i];\n    write++;\n  }\n}\nfor (int i = 0; i < write; i++) printf("%d ", a[i]);'),
    problem('递归求和','基线与递推',18,
      '输入 n（0～50）。补全递归函数 sum，求从 1 到 n 的整数和。n 等于 0 时返回 0。',
      '先告诉函数何时停下来。其余情况，把问题缩小成 n 加上 sum(n − 1)。',
      '用纸写下 sum(3) 的调用顺序和返回顺序，再和循环版本比较。',
      [['4',10,'逐层递推'],['0',0,'直接返回'],['1',1,'一次递推'],['12',78,'多层调用'],['50',1275,'最大输入']],
      readN+'printf("%d\\n", sum(n));',readN+'printf("%d\\n", sum(n));',
      'int sum(int n) {\n  if (n == 0) return 0;\n  // 把下面的返回值改为递推式\n  return n;\n}',
      'int sum(int n) {\n  if (n == 0) return 0;\n  return n + sum(n - 1);\n}'),
    problem('迷你计算器','项目 · 运算分派',25,
      '输入 a、操作编号、b，两个操作数的绝对值不超过 1000。编号 1、2、3、4 分别代表加、减、乘和整数除法。商向零截断，除数为零时输出 ERROR。',
      '先处理前三种操作。只有在编号为 4 时才需要检查 b 是否是 0。比如 7 3 0 的答案仍为 0。',
      '增加编号 5 计算余数，试试除数为 0 和被除数为负的情况。',
      [['8 4 3',2,'整除'],['2 1 -5',-3,'带符号相加'],['2 2 7',-5,'减法顺序'],['-6 3 8',-48,'乘法'],['7 3 0',0,'乘零'],['10 4 0','ERROR','除零'],['-7 4 2',-3,'负商向零截断']],
      'int a, op, b;\nscanf("%d %d %d", &a, &op, &b);\nif (op == 1) printf("%d", a + b);\n// 补齐其余三种操作',
      'int a, op, b;\nscanf("%d %d %d", &a, &op, &b);\nif (op == 1) printf("%d", a + b);\nelse if (op == 2) printf("%d", a - b);\nelse if (op == 3) printf("%d", a * b);\nelse if (b == 0) printf("ERROR");\nelse printf("%d", a / b);'),
    problem('成绩统计器','项目 · 数据汇总',30,
      '输入人数 n（1～50），再输入 n 个 0～100 的整数分数。依次输出最低分、最高分、平均分（向下取整）、及格人数（至少 60 分），空格分开。',
      '用第一位同学的分数初始化最高和最低分。遍历每一项，更新两个极值、总分和及格人数。最后再用总分除以人数。',
      '增加不及格学生的编号清单。用全部及格和全部不及格两种输入检查。',
      [['5 60 80 95 59 41','41 95 67 3','混合成绩'],['1 100','100 100 100 1','一个满分'],['3 0 20 59','0 59 26 0','都未及格'],['4 60 60 60 60','60 60 60 4','都在及格线'],['3 99 100 100','99 100 99 3','平均分取整']],
      scores+'int low = a[0], high = a[0];\nint total = 0, pass = 0;\n// 在这里更新四项统计量\nprintf("%d %d %d %d\\n", low, high, total / n, pass);',
      scores+'int low = a[0], high = a[0];\nint total = 0, pass = 0;\nfor (int i = 0; i < n; i++) {\n  if (a[i] < low) low = a[i];\n  if (a[i] > high) high = a[i];\n  total += a[i];\n  if (a[i] >= 60) pass++;\n}\nprintf("%d %d %d %d\\n", low, high, total / n, pass);')
  ];
  const coreUnits=[1,3,5,7,9,11,12,13,14,15,16,19,21,23,25,27,17,18];
  const coreDays=[1,3,4,4,7,5,5,12,5,6,8,12,45,51,16,11,8,12];
  list.forEach((p,i)=>{p.id=i+1;p.group=group(i+1);p.unit=coreUnits[i];p.day=coreDays[i];p.difficulty=i<6?1:i<15?2:3;});
  for(const p of global.CS_EXERCISES||[]){
    list.push(p);
    if(!groups.includes(p.group))groups.push(p.group);
  }
  const normalized=text=>text.trim().replace(/\s+/g,' ');
  // Exercise the largest legal input, not just the worked examples.
  const boundary=(id,input,expected,name='容量上限 50')=>list[id-1].cases.push({input,expected,name});
  const nums=Array.from({length:50},(_,i)=>i+1);
  const asc=nums.join(' '),desc=nums.slice().reverse().join(' ');
  boundary(8,'42 1 2 3 4 5 42','SMALL SMALL SMALL SMALL SMALL','第六次猜中也要忽略');
  boundary(9,'50 '+asc,desc);
  boundary(10,'50 100 '+nums.slice(0,48).join(' ')+' 100','100 2');
  boundary(12,'50 50 '+asc,'49');
  boundary(13,'50 50 '+asc,'49');
  boundary(14,'50 '+desc,asc);
  boundary(15,'50 '+asc,asc);
  boundary(18,'50 '+nums.map(n=>n*2).join(' '),'2 100 51 21');
  function grade(id,source){
    const problem=list.find(p=>p.id===id);
    if(!problem)throw new RangeError('找不到这道练习');
    const run=global.CS_C.compile(source);
    const rows=problem.cases.map(test=>{
      const result=run(test.input);
      const match=id===1?result.output.replace(/\r?\n$/,'')===test.expected:
        normalized(result.output)===normalized(test.expected);
      const pass=result.ok&&result.exit===0&&match;
      return {...test,...result,pass};
    });
    return {rows,passed:rows.filter(r=>r.pass).length,ok:rows.every(r=>r.pass)};
  }
  // The first maths topics come before C input, conditions and loops.
  // Link to the original maths unit, but wait for the C prerequisite in "next".
  const earliest=p=>Math.max(p.unit,({121:3,122:3,29:7,30:7,41:11,44:11})[p.id]||0);
  const ordered=[...list].sort((a,b)=>earliest(a)-earliest(b)||a.id-b.id);
  const order=Object.freeze(ordered.map(p=>p.id));
  const free={id:0,title:'自由编程',starter:program(readN+'printf("%d\\n", n * n);'),cases:[{input:'6',expected:'36'}]};
  const projectExamples=[
    {topic:'cs23',title:'迷你通讯录',cases:[
      {name:'修改后删除',input:'7\n1 7 42\n1 8 33\n1 7 56\n2 7 0\n3 7 0\n2 8 0\n2 7 0',expected:'56\n33\n-1'},
      {name:'空表查询',input:'3\n2 9 0\n3 9 0\n2 9 0',expected:'-1\n-1'},
      {name:'满表修改与新增',input:'12\n1 1 10\n1 2 20\n1 3 30\n1 4 40\n1 5 50\n1 3 31\n2 3 0\n1 6 60\n3 1 0\n1 6 61\n2 6 0\n2 1 0',expected:'31\nFULL\n61\n-1'}
    ]},
    {topic:'cs30',title:'进程调度模拟器',cases:[
      {name:'先排队再空闲',input:'4\n0 3\n0 2\n7 1\n7 4',expected:'0 3 0\n3 5 3\n7 8 0\n8 12 1\n4'},
      {name:'先空闲再开始',input:'1\n5 3',expected:'5 8 0\n0'},
      {name:'同时到达',input:'3\n0 5\n0 2\n0 1',expected:'0 5 0\n5 7 5\n7 8 7\n12'}
    ]}
  ];
  const pad=n=>String(n).padStart(2,'0');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(key,n=17)=>global.Studio?.i?.(key,n)||'';
  const scratch=new Map();
  const keyFor=id=>'csStudio5:practice-draft:'+id;
  function draft(p){
    if(scratch.has(p.id))return scratch.get(p.id);
    try{
      const raw=global.localStorage.getItem(keyFor(p.id))??
        (p.id<=18?global.localStorage.getItem('csStudio4:practice-draft:'+p.id):null);
      const saved=JSON.parse(raw);
      if(typeof saved?.code==='string'&&typeof saved?.input==='string')return saved;
    }catch{ /* Browser storage may be restricted. Saving will report the problem. */ }
    return {code:p.starter,input:p.cases[0].input};
  }
  function persist(id,code,input){
    const state={code,input};
    if(code.length<=global.CS_C.limits.source&&input.length<=global.CS_C.limits.input){
      try{
        global.localStorage.setItem(keyFor(id),JSON.stringify(state));
        scratch.delete(id);return true;
      }catch{ /* Keep edits for the current tab. */ }
    }
    scratch.set(id,state);
    return false;
  }
  function highlight(source){
    // Match plain source first, then encode before adding trusted span wrappers.
    // Avoid an expensive highlighter pass on out-of-limit pasted content.
    if(source.length>global.CS_C.limits.source)return esc(source);
    const token=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|#[^\n]*|"(?:[^"\\\n]|\\[^\n])*"?|'(?:[^'\\\n]|\\[^\n])*'?|\b(?:int|void|if|else|do|while|for|continue|break|return)\b|\b(?:printf|scanf|puts|putchar|main)\b|\b\d+\b/g;
    let html='',at=0;
    for(const m of source.matchAll(token)){
      const v=m[0],a=v[0],kind=a==='/'?'comment':a==='"'||a==="'"?'str':a==='#'?'include':/\d/.test(a)?'num':/^(?:printf|scanf|puts|putchar|main)$/.test(v)?'fn':'kw';
      html+=esc(source.slice(at,m.index))+`<span class="pr-${kind}">${esc(v)}</span>`;
      at=m.index+v.length;
    }
    return html+esc(source.slice(at));
  }
  const print=(value,empty='无输出')=>value===''?`<span class="pr-empty">${empty}</span>`:esc(value);
  const message=r=>!r.ok?(r.line?'第 '+r.line+' 行 · ':'')+r.error:
    r.exit!==0?`main 返回了 ${r.exit}，请检查退出状态。`:'';
  function outputBlock(label,text,empty){
    return `<div class="pr-sample"><small>${esc(label)}</small><pre>${print(text,empty)}</pre></div>`;
  }
  function options(passed,current){
    const option=p=>`<option value="${p.id}"${p.id===current?' selected':''}>${p.id?pad(p.id)+'　':''}${esc(p.title)}${passed.has(p.id)?'　✓':''}</option>`;
    return option(free)+groups.map(group=>`<optgroup label="${group}">${list.filter(p=>p.group===group).map(option).join('')}</optgroup>`).join('');
  }
  const levels=['全部难度','基础','进阶','挑战'];
  const filters={query:'',group:'',level:0,status:''};
  const lessonCode=p=>'U'+pad(p.unit)+(p.day?' · D'+String(p.day).padStart(3,'0'):'');
  function findExercises({query='',group='',level=0,status=''}={},passed=new Set()){
    const terms=query.trim().toLowerCase().split(/\s+/);
    return ordered.filter(p=>{
      if((group&&group!==p.group)||(Number(level)&&Number(level)!==p.difficulty))return false;
      if(status&&(status==='pass')!==passed.has(p.id))return false;
      const label=[p.title,p.topic,p.group,p.goal].join(' ').toLowerCase();
      return terms.every(q=>{
        const id=/^([pud]?)(\d+)$/.exec(q);
        if(id)return p[{p:'id',u:'unit',d:'day'}[id[1]]||'id']===Number(id[2])&&Number(id[2])>0;
        return label.includes(q);
      });
    });
  }
  function bank(){
    const opt=(value,label,active)=>`<option value="${esc(value)}" ${value===active?'selected':''}>${esc(label)}</option>`;
    return `<details class="pr-bank">
      <summary>按题号、主题或难度选题 <span class="fine" data-bank-count></span></summary>
      <div class="pr-filters">
        <input type="search" class="field" aria-label="搜索练习" value="${esc(filters.query)}" placeholder="如 P07、U03、D045 或递归" maxlength="100">
        <select class="field" aria-label="练习主题" data-filter="group">${['',...groups].map(g=>opt(g,g||'全部主题',filters.group)).join('')}</select>
        <select class="field" aria-label="练习难度" data-filter="level">${levels.map((l,k)=>opt(k,l,Number(filters.level))).join('')}</select>
        <select class="field" aria-label="通过情况" data-filter="status">${[['','全部状态'],['todo','未通过'],['pass','已通过']].map(([k,l])=>opt(k,l,filters.status)).join('')}</select>
        <button class="link" type="button" data-pr="clear">清空筛选</button>
      </div>
      <div class="pr-match" role="status"></div>
      <div class="pr-results"></div></details>`;
  }
  function taskText(p){
    const c=p.cases[0];
    if(!p.id)return `<div class="pr-topic">${icon('code')} C 语言 · 独立草稿</div>
      <h2>自由编程</h2><p>在这里试验自己的想法。改动下方输入，观察程序怎样把 6 变成 36，再换成自己想写的程序。</p>
      <p>这里不计分。自由草稿和每道练习分别保留。想存下多个版本时，先下载当前源码。</p>
      <h3 class="pr-projects">项目样例</h3>
      ${projectExamples.map((project,index)=>`<details><summary>${esc(project.title)}</summary>
      <p>先写好项目程序。选择一个样例，仅替换输入，运行后自行对照。</p>
      ${project.cases.map((ex,k)=>`<div class="pr-project"><b>${esc(ex.name)}</b>
       ${outputBlock('预期输出',ex.expected)}
       <button type="button" data-pr="project" data-project="${index}" data-case="${k}" class="link">填入这组输入 ${icon('arrow',15)}</button>
       </div>`).join('')}</details>`).join('')}`;
    return `<div class="pr-topic"><span>P${pad(p.id)}　${esc(p.topic)}</span><span>${icon('clock',15)} ${p.minutes} 分钟</span></div>
      <h2>${esc(p.title)}</h2><div class="pr-tags"><span>${levels[p.difficulty]}</span>
       <span>${lessonCode(p)}</span><span>${p.cases.length} 组测试</span></div><p>${esc(p.goal)}</p>
      <div class="pr-examples">${outputBlock('示例输入',c.input,'无需输入')}${outputBlock('预期输出',c.expected)}</div>
      <details><summary>卡住了？看一个提示</summary><p>${esc(p.hint)}</p></details>
      <details><summary>对照参考写法</summary><p>先试一遍，再对比每一步的作用。打开参考不会改动编辑器。</p><pre>${esc(p.answer)}</pre></details>
      <details><summary>换个条件再练一次</summary><p>${esc(p.extension)} 做变式时用「运行代码」检查，测试仍按原题判定。</p></details>`;
  }
  function support(){
    return `<details class="pr-support"><summary>支持范围与快捷键</summary>
      <p>本页用浏览器内的教学解释器运行 C 子集。不会向服务器发送代码或输入。</p>
      <p>支持 32 位 int、十进制整数、局部一维整型数组、条件、循环、函数与递归。输入用 scanf 的 %d，输出用 printf、puts 或 putchar。</p>
      <p>暂不支持浮点数、结构体、通用指针、文件和其他库。完整项目请下载源码后在本地 C 环境测试。</p>
      <p>每次最多 16,000 个源码字符、4,096 个输入或输出字符、180,000 步和 96 层调用。输入用英文标点和空格分隔。</p>
      <p>在编辑器中按 Ctrl + Enter 运行，Ctrl + Shift + Enter 测试。Mac 可用 ⌘ 代替 Ctrl。</p></details>`;
  }
  function buttons(p,passed,backLabel){
    return `<div class="pr-head">
      <div><h1>编程实践</h1><span class="pr-progress"><progress max="${list.length}" value="${passed.size}" aria-label="练习通过进度"></progress><span data-score>${passed.size} / ${list.length} 已通过</span></span></div>
      <div class="pr-tools">${backLabel?`<button type="button" class="link" data-pr="back">${icon('back')}${esc(backLabel)}</button>`:''}
       <button type="button" class="btn" data-pr="toggle">${icon(p.id?'code':'list')}${p.id?'自由编程':'返回练习'}</button>
       <select class="field" id="pr-choice" aria-label="选择练习">${options(passed,p.id)}</select></div>
      </div>`;
  }
  function editor(p){
    return `<div class="pr-editor-area">
      <div class="pr-headbar">
       <span class="pr-filename">${icon('code',18)} ${p.id?'p'+pad(p.id):'scratch'}.c</span>
       <div><button type="button" data-pr="reset">${icon('undo',15)} 重置</button>
       <button type="button" data-pr="download">${icon('save',15)} 下载源码</button></div>
      </div>
      <div class="pr-reset" hidden><span>用起步代码和示例输入覆盖这份草稿？</span>
      <button type="button" data-pr="cancel" class="link">取消</button>
      <button type="button" data-pr="confirm" class="link">确认重置</button></div>
      <div class="pr-code">
       <pre class="pr-lines" aria-hidden="true"></pre><div class="pr-clip" aria-hidden="true"><pre class="pr-paint"></pre></div>
       <textarea id="pr-source" aria-label="C 语言代码编辑器" rows="${Math.max(8,Math.min(16,p.starter.trim().split('\n').length+1))}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" wrap="off"></textarea>
      </div>
      <div class="pr-footbar"><span data-save>草稿仅保存在本浏览器</span><span data-line>行 1　列 1</span></div>
      <div class="pr-io"><div><div class="pr-io-label"><label for="pr-input">自定义输入</label>
       <button class="link" type="button" data-pr="example">填入示例</button></div>
       <textarea aria-label="自定义输入" id="pr-input" placeholder="${p.id===1?'本题无需输入':'用空格或换行分隔整数'}" rows="2" spellcheck="false" autocapitalize="off"></textarea></div>
       <div><div class="pr-io-label">运行结果</div><div class="pr-result" role="status" aria-live="polite"><span class="pr-empty">运行后在这里查看输出</span></div></div>
      </div>
      <div class="pr-actions"><small>${p.id?'测试会使用 '+p.cases.length+' 组固定输入':'仅运行，不计分'}</small>
       <div><button type="button" class="btn ${p.id?'':'primary'}" data-pr="run">${icon('play',17)}运行代码</button>
       ${p.id?`<button type="button" class="btn primary" data-pr="grade">${icon('tick',17)}提交测试</button>`:''}</div>
      </div>
    </div>
    <section class="pr-checks" aria-label="测试反馈" hidden></section>`;
  }
  function testHTML(p,result,notice=''){
    const first=result.rows.findIndex(r=>!r.pass);
    const following=order[order.indexOf(p.id)+1];
    const action=result.ok&&following?`<button type="button" data-pr="next" class="link">下一题 ${icon('arrow',16)}</button>`:'';
    return `<div class="pr-check-head"><h3 role="status" class="${result.ok?'pr-success':'pr-bad'}">${result.ok?'全部通过':'还有用例没通过'} · ${result.passed} / ${result.rows.length}</h3>${action}</div>
      ${notice?`<p class="pr-bad">${esc(notice)}</p>`:''}
      <p class="fine">${result.ok?'输出检查通过。请再检查自己的算法是否符合题意。':'展开失败的用例，比较预期和实际输出。'} ${p.id===1?'本题逐字比较，最后可以有一个换行。':'测试忽略首尾空白，连续空白按一个空格比较。'}</p>
      ${result.rows.map((r,k)=>`<details${k===first?' open':''}><summary><span class="${r.pass?'pr-success':'pr-bad'}">${r.pass?'通过':'检查'}</span>　${pad(k+1)}　${esc(r.name)}</summary>
        <div class="pr-cases">${outputBlock('输入',r.input,'无需输入')}${outputBlock('预期输出',r.expected)}${outputBlock('实际输出',r.output)}</div>
        ${message(r)?`<p class="pr-bad">${esc(message(r))}</p>`:''}
        <div class="pr-case-actions">${r.line?`<button class="link" type="button" data-pr="locate" data-line="${r.line}">定位到第 ${r.line} 行</button>`:''}
        <button type="button" class="link" data-pr="use" data-case="${k}">用这组输入运行</button></div></details>`).join('')}`;
  }

  let lastExercise=0;
  function render(root,id,{passed=[],onSelect,onPass,onBack,backLabel='回到课程'}={}){
    const p=id===0?free:list.find(x=>x.id===Number(id))||list[0];
    if(p.id)lastExercise=p.id;
    const done=new Set(passed.filter(n=>order.includes(n)));
    const state=draft(p);
    root.innerHTML=`<div class="pr-work">${buttons(p,done,onBack?backLabel:'')}${bank()}
      <div class="pr-grid"><section class="pr-task">${taskText(p)}${support()}</section>
      <section class="pr-right" aria-label="代码与测试">${editor(p)}</section></div>
      <div class="pr-bottom"><span>教学版 C · 在浏览器内运行</span>
      ${p.id?`<span class="pr-saved-pass">${done.has(p.id)?'已通过本题':'运行代码不计分，全部用例通过后记录进度'}</span>`:''}</div></div>`;
    const work=root.querySelector('.pr-work'),get=selector=>work.querySelector(selector);
    const source=get('#pr-source'),input=get('#pr-input'),lines=get('.pr-lines'),paint=get('.pr-paint'),clip=get('.pr-clip');
    const output=get('.pr-result'),checks=get('.pr-checks'),choice=get('#pr-choice'),saveText=get('[data-save]');
    const reset=get('.pr-reset');
    source.value=state.code;input.value=state.input;
    const finder=get('.pr-bank'),search=get('.pr-filters input');
    function refreshBank(){
      const found=findExercises(filters,done);
      get('[data-bank-count]').textContent=found.length+' / '+list.length;
      if(!finder.open)return;
      get('.pr-match').textContent=found.length?
        `匹配 ${found.length} 题，已通过 ${found.filter(q=>done.has(q.id)).length} 题 · 按课程顺序排列`:'未找到相符的题目，试试清空筛选。';
      get('.pr-results').innerHTML=found.map(q=>
        `<button type="button" data-pr="choose" data-id="${q.id}" ${q.id===p.id?'aria-current="true"':''}>
         <b>P${pad(q.id)}</b><span>${esc(q.title)}<small>${levels[q.difficulty]} · ${lessonCode(q)}</small></span>
         <span>${done.has(q.id)?icon('tick')+'已通过':q.id===p.id?'当前':icon('right')}</span></button>`).join('');
    }
    finder.addEventListener('toggle',refreshBank);
    search.addEventListener('input',()=>{filters.query=search.value;refreshBank()});
    for(const select of finder.querySelectorAll('[data-filter]')){
      select.addEventListener('change',()=>{filters[select.dataset.filter]=select.value;refreshBank()});
    }
    refreshBank();
    function changeExercise(next){
      if(onSelect)onSelect(next);
      else render(root,next,{passed:[...done],onPass,onBack,backLabel});
    }
    function save(){
      const saved=persist(p.id,source.value,input.value);
      saveText.textContent=saved?'草稿已存本浏览器':'当前草稿仅本页保留，请下载源码';
      saveText.classList.toggle('pr-warn',!saved);
    }
    function caret(){
      if(source.value.length>global.CS_C.limits.source){
        get('[data-line]').textContent='超过 16,000 字符';return;
      }
      const upTo=source.value.slice(0,source.selectionStart);
      get('[data-line]').textContent=`行 ${upTo.split('\n').length}　列 ${upTo.length-upTo.lastIndexOf('\n')}`;
    }
    function syncScroll(){
      lines.scrollTop=source.scrollTop;
      clip.scrollTop=source.scrollTop;
      clip.scrollLeft=source.scrollLeft;
    }
    function paintCode(){
      const src=source.value;
      const limited=src.length>global.CS_C.limits.source;
      source.parentElement.classList.toggle('pr-large',limited);
      if(limited){
        lines.textContent='';paint.textContent='';caret();return;
      }
      lines.textContent=Array.from({length:src.split('\n').length},(_,i)=>i+1).join('\n')+'\n\n';
      paint.innerHTML=highlight(src)+'\n\n';
      syncScroll();caret();
    }
    function clearResult(){
      output.innerHTML='<span class="pr-empty">运行后在这里查看输出</span>';
    }
    function edited(){
      save();paintCode();clearResult();checks.hidden=true;checks.innerHTML='';
    }
    function run(){
      const r=global.CS_C.run(source.value,input.value);
      output.innerHTML=(r.ok?`<pre>${print(r.output)}</pre>`:'')+
        (message(r)?`<div class="pr-bad">${esc(message(r))}</div>`:'')+
        (r.line?`<button type="button" class="link" data-pr="locate" data-line="${r.line}">定位到第 ${r.line} 行</button>`:'');
      if(output.getBoundingClientRect().bottom>global.innerHeight||output.getBoundingClientRect().top<0)
        output.scrollIntoView({block:'center'});
    }
    function test(){
      if(!p.id)return;
      const result=grade(p.id,source.value);
      let notice='';
      if(result.ok){
        try{
          const pass=onPass?.(p.id);
          if(pass===false)throw Error('请先刷新学习进度。');
          done.add(p.id);
          choice.innerHTML=options(done,p.id);refreshBank();
          get('progress').value=done.size;
          get('[data-score]').textContent=`${done.size} / ${list.length} 已通过`;
          get('.pr-saved-pass').textContent='已通过本题';
        }catch(err){
          notice='测试通过，但未记录进度。'+(err.message||'请稍后重试。');
        }
      }
      checks.hidden=false;
      checks.innerHTML=testHTML(p,result,notice);
      if(checks.getBoundingClientRect().top>global.innerHeight-185)
        checks.scrollIntoView({block:'start'});
    }
    function locate(line){
      const content=source.value.split('\n');
      const start=content.slice(0,line-1).reduce((n,s)=>n+s.length+1,0);
      source.focus();
      source.setSelectionRange(start,start+(content[line-1]||'').length);
      source.scrollTop=(line-1)*parseFloat(getComputedStyle(source).lineHeight)-source.clientHeight/2;
      source.scrollIntoView({block:'center'});syncScroll();caret();
    }
    function download(){
      const uri=URL.createObjectURL(new Blob([source.value],{type:'text/plain;charset=utf-8'}));
      const a=document.createElement('a');
      a.href=uri;a.download=p.id?'practice-'+pad(p.id)+'.c':'scratch.c';
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(uri),20000);
    }
    choice.addEventListener('change',()=>changeExercise(Number(choice.value)));
    work.addEventListener('click',ev=>{
      const button=ev.target.closest('[data-pr]');if(!button)return;
      switch(button.dataset.pr){
        case 'back':onBack?.();break;
        case 'choose':
          if(+button.dataset.id===p.id){finder.open=false;source.focus();}
          else changeExercise(+button.dataset.id);
          break;
        case 'clear':
          filters.query=search.value='';
          for(const select of finder.querySelectorAll('[data-filter]')){
            select.selectedIndex=0;filters[select.dataset.filter]=select.value;
          }
          refreshBank();search.focus();break;
        case 'toggle':changeExercise(p.id?0:lastExercise||order.find(n=>!done.has(n))||1);break;
        case 'reset':reset.hidden=false;get('[data-pr=cancel]').focus();break;
        case 'confirm':source.value=p.starter;input.value=p.cases[0].input;source.scrollTop=0;source.scrollLeft=0;edited();
          reset.hidden=true;source.focus();break;
        case 'cancel':reset.hidden=true;get('[data-pr=reset]').focus();break;
        case 'download':download();break;
        case 'run':run();break;
        case 'grade':test();break;
        case 'locate':locate(Number(button.dataset.line));break;
        case 'example':input.value=p.cases[0].input;save();clearResult();input.focus();break;
        case 'project':
          input.value=projectExamples[Number(button.dataset.project)].cases[Number(button.dataset.case)].input;
          save();clearResult();input.focus();input.scrollIntoView({block:'center'});break;
        case 'use':input.value=p.cases[Number(button.dataset.case)].input;save();run();
          output.scrollIntoView({block:'center'});break;
        case 'next':changeExercise(order[order.indexOf(p.id)+1]);break;
      }
    });
    work.addEventListener('keydown',ev=>{
      if((ev.ctrlKey||ev.metaKey)&&ev.key==='Enter'&&!ev.isComposing&&[source,input].includes(ev.target)){
        ev.preventDefault();if(ev.shiftKey&&p.id)test();else run();
      }
      if(ev.key==='Escape'&&!reset.hidden){reset.hidden=true;get('[data-pr=reset]').focus();}
    });
    source.addEventListener('input',edited);
    source.addEventListener('scroll',syncScroll);
    for(const name of ['click','keyup','select','selectionchange'])source.addEventListener(name,caret);
    input.addEventListener('input',()=>{save();clearResult();});
    if(scratch.has(p.id))save();
    paintCode();
    // A remote change should update the score without discarding unsaved input or the cursor.
    return passedIds=>{
      done.clear();
      for(const n of passedIds)if(order.includes(n))done.add(n);
      choice.innerHTML=options(done,p.id);refreshBank();
      get('progress').value=done.size;
      get('[data-score]').textContent=done.size+' / '+list.length+' 已通过';
      if(p.id)get('.pr-saved-pass').textContent=done.has(p.id)?'已通过本题':'运行代码不计分，全部用例通过后记录进度';
    };
  }
  global.CS_PRACTICE={list,grade,render,order,projectExamples,findExercises};
})(typeof window==='undefined'?globalThis:window);
