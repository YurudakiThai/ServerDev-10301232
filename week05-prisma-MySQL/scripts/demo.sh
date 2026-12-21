#!/usr/bin/env bash
# สาธิตทุกกรณีของใบงานที่ 5 — ต้องเปิดเซิร์ฟเวอร์ก่อน: bun run start (หรือ bun run dev)
# ใช้: bash scripts/demo.sh          (เปลี่ยนพอร์ตได้ด้วย BASE_URL=http://localhost:3001)
set -uo pipefail

BASE="${BASE_URL:-http://localhost:3000}"

call() {
  local label="$1"; shift
  local out status body
  out=$(curl -sS -w $'\n%{http_code}' "$@" 2>&1) || true
  status="${out##*$'\n'}"
  body="${out%$'\n'*}"
  printf '\n=== %s ===\nHTTP %s\n%s\n' "$label" "$status" "$(printf '%s' "$body" | head -c 420)"
}

call "หน้าแรก page=1&limit=2" "$BASE/v1/restaurants?page=1&limit=2"
call "province=เชียงใหม่ (total ต้องเป็น 651)" -G --data-urlencode "province=เชียงใหม่" --data-urlencode "limit=2" "$BASE/v1/restaurants"
call "foodType=Seafood" -G --data-urlencode "foodType=Seafood" --data-urlencode "limit=2" "$BASE/v1/restaurants"
call "province=ภูเก็ต + foodType=Seafood" -G --data-urlencode "province=ภูเก็ต" --data-urlencode "foodType=Seafood" --data-urlencode "limit=2" "$BASE/v1/restaurants"
call "q=ครัว (ค้นขึ้นต้น)" -G --data-urlencode "q=ครัว" --data-urlencode "limit=2" "$BASE/v1/restaurants"
call "michelinOnly=true (total ต้องเป็น 29)" "$BASE/v1/restaurants?michelinOnly=true&limit=2"
call "ร้านรหัส 1 (พื้นที่สามชั้นเป็นชื่อ)" "$BASE/v1/restaurants/1"
call "page=99999 (data ว่าง)" "$BASE/v1/restaurants?page=99999&limit=20"
call "limit=5000 (400)" "$BASE/v1/restaurants?limit=5000"
call "province ไม่มีอยู่ (200 data ว่าง)" -G --data-urlencode "province=ไม่มีจังหวัดนี้" "$BASE/v1/restaurants"
call "michelinOnly=yes (400)" "$BASE/v1/restaurants?michelinOnly=yes"
call "รหัส 999999 (404)" "$BASE/v1/restaurants/999999"
call "รหัส abc (400)" "$BASE/v1/restaurants/abc"
call "3.2 search/raw คำค้นไทย" -G --data-urlencode "q=ครัว" "$BASE/v1/restaurants/search/raw"
call "3.2 search/orm คำค้นไทย" -G --data-urlencode "q=ครัว" "$BASE/v1/restaurants/search/orm"
call "6.2 ภาคใต้ + foodType=Seafood" -G --data-urlencode "foodType=Seafood" --data-urlencode "limit=2" "$BASE/v1/regions/ภาคใต้/restaurants"
call "6.3 provinces/summary" "$BASE/v1/provinces/summary"
call "6.4 restaurants/michelin" "$BASE/v1/restaurants/michelin"
call "6.5 hasInstagram=true (total ต้องเป็น 188)" "$BASE/v1/restaurants?hasInstagram=true&limit=2"
call "6.5 hasInstagram=yes (400)" "$BASE/v1/restaurants?hasInstagram=yes"
call "1.6 ลบจังหวัด 1 ที่ยังมีอำเภอ (409)" -X DELETE "$BASE/v1/provinces/1"
