#!/usr/bin/env bash
# สาธิตทุกเส้นทาง: เปิดเซิร์ฟเวอร์ก่อน (bun run start:dev) แล้วรัน bash demo/script.bash
# ข้อมูลอยู่ในหน่วยความจำ รันซ้ำโดยไม่รีสตาร์ตเซิร์ฟเวอร์ รหัสที่ POST ได้จะเลื่อนเป็น 12, 13, ...
HOST=${HOST:-http://localhost:3000}
BODY=$(mktemp)
trap 'rm -f "$BODY"' EXIT

call() { # call METHOD PATH [JSON]  (PATH พิมพ์ภาษาไทยได้ สคริปต์เข้ารหัส query ให้)
  local method=$1 path=$2 data=$3 code args=()
  local base=${path%%\?*}
  if [[ $path == *\?* ]]; then
    IFS='&' read -ra params <<<"${path#*\?}"
    for p in "${params[@]}"; do args+=(--url-query "$p"); done # ไทยใน URL ต้องเข้ารหัส %xx
  fi
  [[ -n $data ]] && args+=(-H 'Content-Type: application/json' -d "$data")
  code=$(curl -s -o "$BODY" -w "%{http_code}" -X "$method" "${args[@]}" "$HOST$base")
  # ผลแบบรายการแสดงเฉพาะรหัสใน data + meta ให้อ่านง่าย ผลอื่นแสดงเต็ม
  local out
  out=$(jq -c 'if type == "object" and has("data") then {ids: [.data[].id]} + (if has("meta") then {meta} else {} end) else . end' "$BODY" 2>/dev/null || cat "$BODY")
  printf "%-6s %-44s %s  %s\n" "$method" "$path" "$code" "$out"
}
section() { printf "\n=== %s ===\n" "$1"; }

section "ตัวอย่างรวม books (ใบงานตอน 5.3)"
call GET "/v1/books?page=1&limit=3"
call GET "/v1/books?page=0"
call GET "/v1/books?limit=100"
call GET "/v1/books?category=unknown"
call GET "/v1/books/search?q=ฐานข้อมูล"
call GET "/v1/books/search?q="
call GET "/v1/books/3"
call GET "/v1/books/99"
call GET "/v1/books/abc"
call POST "/v1/books" '{"title":"วิศวกรรมซอฟต์แวร์","author":"สิรินทร์ ใจงาม","category":"programming","price":440,"year":2567}'
call POST "/v1/books" '{"author":"ผู้ทดสอบ","category":"programming","price":-5,"year":2567}'
call POST "/v1/books" '{"id":1,"title":"หนังสือแทรกแซงรหัส","author":"ผู้ทดสอบ","category":"programming","price":300,"year":2567}'
call PATCH "/v1/books/3" '{}'
call PATCH "/v1/books/3" '{"id":99}'
call PATCH "/v1/books/3" '{"price":350}'
call DELETE "/v1/books/11"

section "โจทย์ 1 equipments"
call GET "/v1/equipments?page=2&limit=4"
call GET "/v1/equipments?type=laptop&status=available"
call GET "/v1/equipments?type=drone"
call GET "/v1/equipments?status=lost"
call GET "/v1/equipments/search?q=SENSOR"
call GET "/v1/equipments/3"
call GET "/v1/equipments/99"
call POST "/v1/equipments" '{"name":"GoPro Hero 12","type":"camera","status":"available","pricePerDay":200,"year":2567}'
call POST "/v1/equipments" '{"name":"กล้องซ่อม","type":"camera","status":"repair","pricePerDay":200,"year":2567}'
call POST "/v1/equipments" '{"name":"กล้องรอซ่อม","type":"camera","status":"repair","pricePerDay":0,"year":2567}'
call PATCH "/v1/equipments/1" '{"status":"borrowed"}'
call PATCH "/v1/equipments/1" '{}'
call DELETE "/v1/equipments/11"

section "โจทย์ 2 menus"
call GET "/v1/menus?category=drink"
call GET "/v1/menus?shop=ร้านป้าแดง&maxPrice=50"
call GET "/v1/menus?maxPrice=-1"
call GET "/v1/menus/search?q=coffee"
call GET "/v1/menus/2"
call POST "/v1/menus" '{"name":"ข้าวไข่เจียว","shop":"ร้านป้าแดง","category":"rice","price":40,"spicyLevel":0}'
call POST "/v1/menus" '{"name":"ชาเย็น","shop":"Coffee Corner","category":"drink","price":45,"spicyLevel":3}'
call POST "/v1/menus" '{"name":"พิซซ่า","shop":"ร้านป้าแดง","category":"pizza","price":40,"spicyLevel":0}'
call PATCH "/v1/menus/1" '{"price":55}'
call DELETE "/v1/menus/11"

section "โจทย์ 3 bookings"
call GET "/v1/bookings?room=R301"
call GET "/v1/bookings?date=2026-12-07"
call GET "/v1/bookings?date=07-12-2026"
call GET "/v1/bookings?date=2026-02-31"
call GET "/v1/bookings/search?q=somchai"
call GET "/v1/bookings/4"
call POST "/v1/bookings" '{"room":"R302","bookedBy":"Napat Chaiyo","date":"2026-12-11","startHour":13,"hours":2}'
call POST "/v1/bookings" '{"room":"R302","bookedBy":"Napat Chaiyo","date":"2026-02-31","startHour":13,"hours":2}'
call POST "/v1/bookings" '{"room":"R302","bookedBy":"Napat Chaiyo","date":"2026-12-11","startHour":18,"hours":3}'
call PATCH "/v1/bookings/3" '{"startHour":14}'
call DELETE "/v1/bookings/11"
