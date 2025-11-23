# FM MONEY MANAGEMENT

## ภาพรวมโครงการ
ระบบจัดการการเงิน FM Money Management เป็นแอปพลิเคชันเว็บสำหรับบันทึกและติดตามการขาย บัญชีน้ำ บัญชีกุ้ง และค่าที่

## วันที่อัปเดตล่าสุด
- 23 พฤศจิกายน 2025: ปรับปรุงระบบคืนทุนของบัญชีกุ้งให้แสดงข้อมูลถูกต้องครบถ้วน
- 23 พฤศจิกายน 2025: แตกไฟล์ HtmlHello 3.zip และตั้งค่าเว็บเซิร์ฟเวอร์

## โครงสร้างโปรเจค
- `index.html` - หน้าเว็บหลัก (Single Page Application)
- `server.py` - Python HTTP server ที่รันบน port 5000
- `assets/` - ไฟล์ CSS และรูปภาพ
- `attached_assets/` - รูปภาพและไฟล์ที่แนบมา
- `favicon.ico`, `favicon.jpg`, `favicon.png` - ไอคอนเว็บไซต์

## ฟีเจอร์หลัก
- 📝 บันทึกการขาย
- 💧 บัญชีน้ำ
- 🦐 บัญชีกุ้ง
- 🏠 ค่าที่
- 🧮 คำนวณ
- 🔄 Reset All Data
- Dark Mode

## การรันโปรเจค
เซิร์ฟเวอร์รันโดยอัตโนมัติผ่าน workflow "Start Server"
- คำสั่ง: `python server.py`
- Port: 5000
- Host: 0.0.0.0

## เทคโนโลยีที่ใช้
- HTML5
- Bootstrap 5.3.2
- JavaScript
- Python HTTP Server
- Google Fonts (Kanit)
