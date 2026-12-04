/* Tạo on-tap/hinh-k10|k11|k12-the/anh.js: toàn bộ ảnh của thư mục nhúng dạng data URI.
   Dùng cho nút "Tải Word" (nguon/lib/tai_word.js) khi cô mở trang thẳng từ ổ đĩa: trình duyệt chặn đọc ảnh qua <img>/fetch
   từ file:// nhưng vẫn nạp được <script>, nên tai_word.js nạp anh.js khi không tải được ảnh. Trên mạng (http/https) KHÔNG nạp tệp này.
   Chạy lại sau khi thêm/sửa ảnh trong các thư mục đó:  node tools/tao_anh_the.js */
const fs = require('fs'), path = require('path');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };
for (const k of ['10', '11', '12']) {
  const d = path.join(__dirname, '..', 'on-tap', 'hinh-k' + k + '-the');
  if (!fs.existsSync(d)) continue;
  const o = {};
  fs.readdirSync(d).sort().forEach(f => { const m = MIME[path.extname(f).toLowerCase()]; if (m) o[f] = 'data:' + m + ';base64,' + fs.readFileSync(path.join(d, f)).toString('base64'); });
  const s = '/* TỰ TẠO bằng tools/tao_anh_the.js, không sửa tay */\nwindow.HINH_THE=Object.assign(window.HINH_THE||{},' + JSON.stringify(o) + ');\n';
  fs.writeFileSync(path.join(d, 'anh.js'), s);
  console.log('hinh-k' + k + '-the/anh.js', Object.keys(o).length + ' ảnh,', (s.length / 1024).toFixed(0) + ' KB');
}
