/* Vá giọng đọc câu hỏi (bài giảng K10) khi dựng từ trang gốc còn mã cũ:
   - cắt đoạn đọc trực tuyến ở khoảng trắng (mã cũ viết thiếu dấu \ nên cắt ở chữ "s");
   - bản speakQ cũ không chọn giọng Việt (laptop thiếu giọng Việt đọc bằng giọng tiếng Anh) → thay bằng bản chuẩn;
   - không gửi địa chỉ trang: giọng đọc trực tuyến trả lỗi 404 nếu yêu cầu kèm địa chỉ trang gọi.
   Khối chuẩn lấy từ bai-giang/k10-B14.html (đã vá). Chạy lại nhiều lần không sao. */
const fs = require('fs'), path = require('path');
const DAU = 'let _ck=null,_cs=60,_vo=null;', CUOI = 'function clockTxt(';

function khoi(h) {
  const i = h.indexOf(DAU), j = h.indexOf(CUOI, i);
  return i < 0 || j < 0 ? null : [i, j];
}

module.exports = function vaGiong(h) {
  if (!h.includes('function speakQ(')) return h;
  h = h.split('.{1,160}(?:s|$)').join('.{1,160}(?:\\s|$)');
  if (!h.includes('function onlineSay(')) {
    const mau = fs.readFileSync(path.join(__dirname, '..', 'bai-giang', 'k10-B14.html'), 'utf8');
    const m = khoi(mau), k = khoi(h);
    if (!m || !k) throw new Error('va_giong: không tìm thấy khối giọng đọc, xem lại trang nguồn');
    h = h.slice(0, k[0]) + mau.slice(m[0], m[1]) + h.slice(k[1]);
    h = h.replace('function stopClock(){clearInterval(_ck);_ck=null;try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}',
      () => 'function stopClock(){clearInterval(_ck);_ck=null;stopSpeak()}');
  }
  if (!h.includes('<meta name="referrer"')) {
    const m = h.match(/<meta charset=[^>]*>/i);
    if (m) h = h.replace(m[0], () => m[0] + '<meta name="referrer" content="no-referrer">');
  }
  return h;
};
