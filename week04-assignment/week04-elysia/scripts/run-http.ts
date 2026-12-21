// รันทุกคำขอใน requests.http ตามลำดับ แบบเดียวกับกด "Send Request" ทีละอันใน VS Code
// แล้วเทียบรหัสสถานะกับตัวเลขหน้าหัวข้อ (เช่น "### 409 ...")
// ใช้: bun scripts/run-http.ts [ไฟล์] [baseUrl]   (ต้องเปิดเซิร์ฟเวอร์ก่อน)
const file = process.argv[2] ?? 'requests.http';
const text = await Bun.file(file).text();

const vars: Record<string, string> = {};
const named: Record<string, unknown> = {};
const timestamp = String(Math.floor(Date.now() / 1000));

for (const m of text.matchAll(/^@(\w+)\s*=\s*(.+)$/gm)) vars[m[1]] = m[2].trim();
if (process.argv[3]) vars.host = process.argv[3];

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
let name: string | undefined;

// แยกเป็นบล็อกด้วยบรรทัด ###
for (const block of text.split(/^(?=###)/m)) {
  const lines = block.split('\n');
  const comments = lines.filter((l) => l.startsWith('###'));
  if (comments.length) title = comments[0].replace(/^###\s*/, '');
  name = /^# @name (\w+)/m.exec(block)?.[1];

  const reqIdx = lines.findIndex((l) => /^(GET|POST|PATCH|PUT|DELETE) /.test(l));
  if (reqIdx < 0) continue;
  const [method, rawUrl] = lines[reqIdx].split(/\s+/);
  const headers: Record<string, string> = {};
  let i = reqIdx + 1;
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
  const json = raw ? JSON.parse(raw) : undefined;
  if (name) named[name] = json;

  const expected = Number(/^(\d{3})/.exec(title)?.[1]);
  const ok = !expected || expected === res.status;
  ok ? pass++ : fail++;
  console.log(`${ok ? '✓' : '✗'} ${res.status} ${method} ${url.replace(vars.host, '')}  — ${title}`);
  if (!ok) console.log('   ', raw.slice(0, 300));
}

console.log(`\n${pass} ตรง, ${fail} ไม่ตรง`);
process.exit(fail ? 1 : 0);

export {};
