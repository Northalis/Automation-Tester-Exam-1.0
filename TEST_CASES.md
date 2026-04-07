# เอกสาร Test Case ระบบลงทะเบียน empeo

เอกสารนี้อธิบายกรณีทดสอบที่เขียนไว้จริงในโฟลเดอร์ `tests/` โดยอ้างอิงจากไฟล์ `tests/example.spec.js`

## ขอบเขตการทดสอบ

- URL: https://portal.uat.gofive.co.th/Register/empeo
- ข้อมูลคงที่ (FIXED_DATA):
  - เบอร์โทร: 0967690708
  - OTP: 123456
  - Promo Code: FREE15DAY

## ความเชื่อมโยงกับ tests/

- ไฟล์ทดสอบหลัก: `tests/example.spec.js`
- จำนวนกรณีทดสอบหลัก: 9 กรณี
- ใช้ Playwright Test สำหรับ E2E

## ตาราง Test Cases

| ID    | กรณีทดสอบ                           | ประเภท     | ข้อมูลทดสอบ                                 | ผลที่คาดหวัง                                                      |
| ----- | ----------------------------------- | ---------- | ------------------------------------------- | ----------------------------------------------------------------- |
| TC-01 | กดส่งฟอร์มแบบไม่กรอกข้อมูล          | Validation | ไม่กรอกทุกช่อง                              | ระบบแสดงข้อความบังคับกรอกข้อมูลที่จำเป็น                          |
| TC-02 | รูปแบบเบอร์โทรไม่ถูกต้อง            | Edge Case  | Phone = 099                                 | แสดงข้อความ `รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง`                       |
| TC-03 | รูปแบบอีเมลไม่ถูกต้อง               | Validation | Email = intern-invalid-email                | แสดงข้อความแจ้งว่าอีเมลไม่ถูกต้อง                                 |
| TC-04 | Promo Code ไม่ถูกต้อง               | Validation | Promo = INVALIDCODE                         | แสดงข้อความ `คูปองโค้ดไม่ถูกต้อง`                                 |
| TC-05 | Promo Code ถูกต้อง                  | Positive   | Promo = FREE15DAY                           | ระบบรับโค้ดได้ และไม่แสดงข้อความโค้ดผิด                           |
| TC-06 | ลงทะเบียนสำเร็จด้วยข้อมูลถูกต้อง    | Positive   | Company/Email แบบ unique + Phone 0967690708 | ส่งฟอร์มสำเร็จและเห็นหน้าต่าง OTP                                 |
| TC-07 | OTP Verification ด้วยค่า FIXED_DATA | Positive   | OTP = 123456                                | API verify-otp ตอบกลับสำเร็จ (status code ธุรกิจ = 1000)          |
| TC-08 | OTP ไม่ถูกต้องและทดสอบส่งใหม่       | Edge Case  | OTP = 000000 และรอเวลา resend               | API ตอบ business error (4001) และปุ่ม `ส่งใหม่อีกครั้ง` ใช้งานได้ |
| TC-09 | Promo Code ที่เคยใช้แล้ว (ทางเลือก) | Edge Case  | USED_PROMO_CODE จาก environment variable    | ระบบแสดงข้อความว่าโค้ดใช้ไม่ได้/ถูกใช้แล้ว                        |

## หมายเหตุ

- ใน automation มีการสร้าง company/email แบบ unique ด้วยเลขท้ายเวลา 4 หลัก เพื่อลดปัญหาข้อมูลซ้ำใน UAT
- TC-09 เป็น optional test และจะถูก skip อัตโนมัติถ้าไม่ได้ตั้งค่า `USED_PROMO_CODE`
