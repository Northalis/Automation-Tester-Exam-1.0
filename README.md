# Playwright Automation: empeo Registration

## TechStack

- Node.js
- Playwright (`@playwright/test`)

## โครงสร้างโปรเจกต์ (อ้างอิง tests/)

- `tests/example.spec.js`
  รวม test scenario หลักทั้งหมด เช่น:
  - required field validation
  - invalid phone / invalid email
  - promo code (valid/invalid)
  - successful registration
  - OTP verification (`FIXED_DATA.otp = 123456`)
  - invalid OTP + resend flow
  - reused promo code (optional)
- `playwright.config.js`
  ตั้งค่าการรัน เช่น browser, reporter, video
- `TEST_CASES.md`
  ตาราง test case ที่สอดคล้องกับ test ใน `tests/`

## วิธีรัน

1. ติดตั้ง package

```bash
npm install
```

2. รันทุก test

```bash
npm run test:e2e
```

3. รันแบบเปิด browser (เหมาะสำหรับอัดวิดีโอพรีเซนต์)

```bash
npm run test:e2e:headed
```

4. รันเฉพาะไฟล์ในโฟลเดอร์ tests/

```bash
npx playwright test tests/example.spec.js
```

5. เปิดรายงานผล HTML

```bash
npx playwright show-report
```

## วิดีโอการทดสอบ

- เปิดใช้งาน video recording ไว้แล้วใน `playwright.config.js` (`video: "on"`)
- วิดีโอจะถูกบันทึกในผลลัพธ์ของแต่ละ test (ในโฟลเดอร์ผลรัน/รายงาน)

## การรันเคส Optional (Reused Promo Code)

- เคสนี้จะถูก skip ถ้าไม่ได้ตั้งค่า `USED_PROMO_CODE`
- ตัวอย่าง (PowerShell):

```powershell
$env:USED_PROMO_CODE="YOUR_USED_CODE"
npm run test:e2e
```
