/* Kiểm thử nút "Tải Word" của 6 trang ôn tập (nguon/lib/tai_word.js): mở từng trang bằng Chrome/Edge không giao diện qua http,
   gọi TaiWord.tao cho bản không đáp án và có đáp án, kiểm cấu trúc, ghi .docx ra thư mục ngoài kho để mở bằng Word xem.
   Chạy: node tools/kiem_tai_word.js <thư mục ghi .docx ngoài kho>   (cần Chrome hoặc Edge, Node 22 trở lên) */
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const R = path.join(__dirname, '..');
const ra = process.argv[2];
if (!ra) { console.log('Cho thư mục ghi .docx (ngoài kho)'); process.exit(1); }
fs.mkdirSync(ra, { recursive: true });
const TRANG = ['k10-the-ly-thuyet-c1-c3', 'k11-the-ly-thuyet-c1-c2', 'k12-the-ly-thuyet-c1-c2', 'k10-so-sanh-khai-niem', 'k11-so-sanh-khai-niem', 'k12-so-sanh-khai-niem'];
const TRINH = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
if (!TRINH) { console.log('Không thấy Chrome/Edge'); process.exit(1); }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const may = http.createServer((q, s) => {
  const f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
});

let loi = 0, so = 0; const dung = (d, m) => { so++; if (!d) { loi++; console.log('  ✗ ' + m); } };
const ngu = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => may.listen(0, '127.0.0.1', r));
  const cong = may.address().port, cdp = 9300 + Math.floor(Math.random() * 500);
  const tam = fs.mkdtempSync(path.join(require('os').tmpdir(), 'kiem-word-'));
  const pr = cp.spawn(TRINH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + cdp, '--user-data-dir=' + tam, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let ws, id = 0; const cho = {};
  for (let i = 0; i < 60 && !ws; i++) {
    await ngu(300);
    try { const j = await (await fetch('http://127.0.0.1:' + cdp + '/json')).json(); const t = j.find(x => x.type === 'page'); if (t) ws = new WebSocket(t.webSocketDebuggerUrl); } catch (e) {}
  }
  if (!ws) throw new Error('Không nối được trình duyệt');
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && cho[d.id]) { cho[d.id](d); delete cho[d.id]; } });
  const goi = (method, params) => new Promise(r => { const i = ++id; cho[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const chay = async (ex) => { const r = await goi('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await goi('Page.enable');
  /* máy học sinh (chưa bật ?sua): không thấy nút In và Tải Word */
  for (const t of TRANG) {
    await goi('Page.navigate', { url: 'http://127.0.0.1:' + cong + '/on-tap/' + t + '.html' });
    for (let i = 0; i < 40; i++) { await ngu(300); if (await chay('!!(window.TaiWord&&document.getElementById("inCoNut"))')) break; }
    dung(await chay('["inKhongNut","inCoNut"].every(function(i){var e=document.getElementById(i);return e&&!e.offsetParent})&&!document.getElementById("twCoNut")'), t + ': học sinh vẫn thấy nút In / Tải Word');
  }
  /* máy của cô: bật cờ như khi mở ?sua */
  await goi('Page.addScriptToEvaluateOnNewDocument', { source: 'try{localStorage.setItem("hsdh_sua","1")}catch(e){}' });

  for (const t of TRANG) {
    console.log('== ' + t);
    await goi('Page.navigate', { url: 'http://127.0.0.1:' + cong + '/on-tap/' + t + '.html' });
    for (let i = 0; i < 40; i++) { await ngu(300); if (await chay('!!(window.TaiWord&&document.getElementById("banCo")&&document.getElementById("twCoNut"))')) break; }
    dung(await chay('!!document.getElementById("twKhongNut")&&!!document.getElementById("twCoNut")'), 'thiếu nút Tải Word');
    await ngu(1500); /* cho hình tải xong */
    for (const idBan of ['banKhong', 'banCo']) {
      const r = await chay('TaiWord.tao("' + idBan + '").then(function(r){var s="",b=r.b;for(var i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return {b64:btoa(s),thieu:r.thieu,anh:[].filter.call(document.querySelectorAll("#' + idBan + ' img,#' + idBan + ' svg"),function(e){return !e.closest(".nguonh,.katex")}).length,katex:document.querySelectorAll("#' + idBan + ' .katex").length,bang:document.querySelectorAll("#' + idBan + ' table").length,hang:document.querySelectorAll("#' + idBan + ' tr").length}})');
      const tep = path.join(ra, t + (idBan === 'banCo' ? '-co-dap-an' : '-khong-dap-an') + '.docx');
      fs.writeFileSync(tep, Buffer.from(r.b64, 'base64'));
      const kq = cp.spawnSync('python', ['-I', '-X', 'utf8', '-c', `
import sys, zipfile, re
from xml.dom import minidom
z = zipfile.ZipFile(sys.argv[1]); x = z.read('word/document.xml').decode('utf8')
minidom.parseString(x)
print(len(re.findall('<w:tbl>', x)), len(re.findall('<w:tr>', x)), len(re.findall('<m:oMath>', x)), len(re.findall('<w:drawing>', x)), len(re.findall('<w:p>', x)))
hong = [n for n in z.namelist() if n.startswith('word/media/') and not (z.read(n)[:4] == b'\\x89PNG' or z.read(n)[:2] == b'\\xff\\xd8')]
print(len(hong))
import docx
d = docx.Document(sys.argv[1]); print(len(d.tables), len(d.paragraphs))
`, tep], { encoding: 'utf8' });
      if (kq.status !== 0) { dung(false, idBan + ': tệp Word không hợp lệ: ' + (kq.stderr || '').split('\n').slice(-3).join(' ')); continue; }
      const [bg, tr, om, hinh] = kq.stdout.split('\n')[0].split(' ').map(Number);
      dung(+kq.stdout.split('\n')[1] === 0, idBan + ': có ảnh trong Word không phải PNG/JPEG');
      console.log('  ' + idBan + ': ' + (fs.statSync(tep).size / 1024).toFixed(0) + ' KB, bảng ' + bg + ', hàng ' + tr + ', công thức ' + om + ', hình ' + hinh + ', thiếu hình ' + r.thieu);
      dung(bg === r.bang && tr === r.hang, idBan + ': số bảng/hàng lệch trang (' + bg + '/' + tr + ' so với ' + r.bang + '/' + r.hang + ')');
      dung(om === r.katex, idBan + ': số công thức lệch (' + om + ' so với ' + r.katex + ')');
      dung(hinh + r.thieu === r.anh, idBan + ': số hình lệch (' + hinh + ' + thiếu ' + r.thieu + ' so với ' + r.anh + ')');
      dung(r.thieu === 0, idBan + ': còn hình chưa lấy được');
    }
  }
  /* mở thẳng từ ổ đĩa (file://): ảnh phải lấy từ anh.js, không được thiếu hình */
  for (const t of TRANG.filter(x => /the-ly-thuyet/.test(x))) {
    await goi("Page.navigate", { url: "file:///" + encodeURI(R.split(path.sep).join("/")) + "/on-tap/" + t + ".html" });
    for (let i = 0; i < 40; i++) { await ngu(300); if (await chay("!!(window.TaiWord&&document.getElementById(\"banCo\"))")) break; }
    await ngu(1500);
    const r = await chay("TaiWord.tao(\"banCo\").then(function(r){return {thieu:r.thieu,n:r.b.length}})");
    console.log("== file:// " + t + ": thiếu hình " + r.thieu);
    dung(r.thieu === 0, "file:// " + t + ": còn " + r.thieu + " hình chưa lấy được khi mở từ ổ đĩa");
  }
  try { ws.close(); } catch (e) {} pr.kill(); may.close();
  console.log(loi ? '\nCÓ ' + loi + ' LỖI (trong ' + so + ' kiểm tra)' : '\nĐúng hết (' + so + ' kiểm tra)');
  setTimeout(() => { try { fs.rmSync(tam, { recursive: true, force: true }); } catch (e) {} process.exit(loi ? 1 : 0); }, 500);
})().catch(e => { console.log('Lỗi: ' + e.message); try { may.close(); } catch (x) {} process.exit(1); });
