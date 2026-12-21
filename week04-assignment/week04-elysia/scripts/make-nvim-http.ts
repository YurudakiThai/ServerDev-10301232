// สร้าง requests.nvim.http (สำหรับ rest.nvim ใน LazyVim) จาก requests.http (VS Code REST Client)
// rest.nvim ไม่รองรับ {{name.response.body.$.field}} จึงแปลงเป็น Lua handler ที่เก็บค่าไว้ใน vim.env
// ใช้: bun scripts/make-nvim-http.ts  (แก้ requests.http แล้วสั่งซ้ำ อย่าแก้ไฟล์ปลายทางเอง)
const src = await Bun.file('requests.http').text();

// ชื่อ request → prefix ของตัวแปร เช่น createBook.response.body.$.id → CREATEBOOK_ID
const varName = (name: string, field: string) =>
  `${name}_${field}`.toUpperCase();

const used = new Map<string, Set<string>>();
for (const m of src.matchAll(/\{\{(\w+)\.response\.body\.\$\.(\w+)\}\}/g)) {
  if (!used.has(m[1])) used.set(m[1], new Set());
  used.get(m[1])!.add(m[2]);
}

const blocks = src.split(/^(?=###)/m).map((block) => {
  let out = block.replace(
    /\{\{(\w+)\.response\.body\.\$\.(\w+)\}\}/g,
    (_, n: string, f: string) => `{{${varName(n, f)}}}`,
  );
  const name = /^# @name (\w+)/m.exec(block)?.[1];
  if (name && used.has(name)) {
    const sets = [...used.get(name)!]
      .map((f) => `client.global.set("${varName(name, f)}", tostring(b.${f}))`)
      .join('\n');
    out =
      out.trimEnd() +
      `\n\n# @lang=lua\n> {%\nlocal b = vim.json.decode(response.body)\n${sets}\n%}\n\n`;
  }
  return out;
});

const header = `### ไฟล์นี้สร้างอัตโนมัติจาก requests.http ด้วย bun run http:nvim (อย่าแก้ตรงนี้)
### สำหรับ rest.nvim ใน LazyVim: วางเคอร์เซอร์ในคำขอแล้วกด <leader>Rr
`;
await Bun.write('requests.nvim.http', header + blocks.join(''));
console.log('เขียน requests.nvim.http แล้ว');

export {};
