/* Chặn trình duyệt tự dịch trang. Chrome/Edge trên laptop có lúc "dịch" trang tiếng Việt,
   làm chữ sai ("Thu gọn" thành "Thứ Năm", "A." thành "Một.") và giọng đọc đọc theo chữ sai.
   Dùng trong công cụ dựng: html = require('./chan_dich')(html)
   Chạy tay:  node tools/chan_dich.js <tệp.html> ...   (chạy lại nhiều lần không sao) */
const fs = require('fs');

function chanDich(h) {
  /* chỉ đụng thẻ <html> và <head> đầu tiên; chuỗi giống vậy trong mã in ở phía sau giữ nguyên */
  const the = h.match(/<html\b[^>]*>/i);
  if (!the) return h;
  if (!/\stranslate=/.test(the[0])) h = h.replace(the[0], () => the[0].slice(0, -1) + ' translate="no">');
  if (!/<meta name="google" content="notranslate">/.test(h)) {
    const meta = '<meta name="google" content="notranslate">';
    const m = h.match(/<meta charset=[^>]*>/i) || h.match(/<head\b[^>]*>/i);
    if (m) h = h.replace(m[0], () => m[0] + meta);
  }
  return h;
}
module.exports = chanDich;

if (require.main === module) {
  for (const f of process.argv.slice(2)) {
    const cu = fs.readFileSync(f, 'utf8'), moi = chanDich(cu);
    if (moi !== cu) fs.writeFileSync(f, moi);
    console.log((moi !== cu ? 'đã thêm  ' : 'giữ nguyên ') + f);
  }
}
