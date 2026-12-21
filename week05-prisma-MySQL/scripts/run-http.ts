// รันทุกคำขอใน requests.http ตามลำดับ แบบเดียวกับกด "Send Request" ทีละอันใน VS Code
// เทียบรหัสสถานะกับที่เขียนในหัวข้อ: เลข 3 หลักต้นหัวข้อ, "ผลที่คาดคือ NNN" หรือไม่ระบุ = 200
// ใช้: bun scripts/run-http.ts [ไฟล์] [baseUrl]   (ต้องเปิดเซิร์ฟเวอร์ก่อน)
const file = process.argv[2] ?? 'requests.http';
const text = await Bun.file(file).text();

const vars: Record<string, string> = {};
const named: Record<string, unknown> = {};
const timestamp = String(Math.floor(Date.now() / 1000));
const REQUEST_LINE = /^(GET|POST|PATCH|PUT|DELETE) /;

for (const m of text.matchAll(/^@(\w+)\s*=\s*(.+)$/gm)) vars[m[1]] = m[2].trim();
// host ที่ส่งมาทาง argument ต้องแทนที่ทั้ง {{host}} และ {{baseUrl}} เพื่อให้ชี้พอร์ตอื่นได้จริง
const host = (process.argv[3] ?? vars.host ?? 'http://localhost:3000').replace(/\/+$/, '');
vars.host = host;
vars.baseUrl = `${host}/v1/restaurants`;

const resolve = (s: string) =>
  s.replace(/\{\{(.+?)\}\}/g, (_, expr: string) => {
    expr = expr.trim();
    if (expr === '$timestamp') return timestamp;
    if (expr in vars) return vars[expr];
    const m = /^(\w+)\.response\.body\.\$\.(\w+)$/.exec(expr);
    if (m) return String((named[m[1]] as Record<string, unknown>)?.[m[2]]);
    throw new Error(`ไม่รู้จักตัวแปร {{${expr}}}`);
  });

let pass = 0;
let fail = 0;
let title = '';

// แยกเป็นบล็อกด้วยบรรทัด ###
for (const block of text.split(/^(?=###)/m)) {
  const comments = block.split('\n').filter((l) => l.startsWith('###'));
  if (comments.length) title = comments[0].replace(/^###\s*/, '');
  const name = /^# @name (\w+)/m.exec(block)?.[1];

  // ภายในบล็อกเดียวอาจมีหลายคำขอต่อกัน — แยกที่บรรทัด METHOD URL ทุกบรรทัด
  const chunks = block.split(/^(?=(?:GET|POST|PATCH|PUT|DELETE) )/m).filter((c) => REQUEST_LINE.test(c));
  for (const chunk of chunks) {
    const lines = chunk.split('\n');
    const [method, rawUrl] = lines[0].split(/\s+/);
    const headers: Record<string, string> = {};
    let i = 1;
    for (; i < lines.length && lines[i].trim() !== ''; i++) {
      const [k, ...v] = lines[i].split(':');
      headers[k.trim()] = v.join(':').trim();
    }
    const body = lines.slice(i).join('\n').trim();

    const url = encodeURI(resolve(rawUrl)).replace(/%25(?=[0-9A-F]{2})/g, '%');
    const res = await fetch(url, {
      method,
      headers,
      body: body ? resolve(body) : undefined,
    });
    const raw = await res.text();
    let json: unknown;
    try {
      json = raw ? JSON.parse(raw) : undefined;
    } catch {
      json = undefined;
    }
    if (name) named[name] = json;

    // รับเฉพาะรหัส HTTP ที่ใช้จริงในไฟล์นี้ กันตัวเลขอื่นในหัวข้อ (เช่น "188 ร้าน") ถูกอ่านเป็นสถานะ
    const expected = Number(
      /^(\d{3})/.exec(title)?.[1] ??
        /ผลที่คาด(?:คือ|ว่าจะได้)?\s*(200|201|204|400|401|403|404|409|422|500)\b/.exec(title)?.[1] ??
        200,
    );
    const ok = expected === res.status;
    ok ? pass++ : fail++;
    console.log(`${ok ? '✓' : '✗'} ${res.status} ${method} ${url.replace(vars.host, '')}  — ${title}`);
    if (!ok) console.log('   ', raw.slice(0, 300));
  }
}

console.log(`\n${pass} ตรง, ${fail} ไม่ตรง`);
process.exit(fail ? 1 : 0);

export {};
