/* Phòng ôn giữa kì I khối 11 (D:\phong-lam-bai-11) không có tệp hình: trang tự vẽ từ thông số (hàm figSvg).
   Công cụ này mở trang của phòng bằng Chrome chạy ngầm (tệp trên máy, không gọi máy chủ), gọi đúng hàm vẽ đó và chụp thành PNG
   để kho câu hỏi, Tạo đề và Word dùng được. Chỉ đọc phòng. Hình chuyển động (sim) chụp một khung.
   Chạy: node tools/kho/chup_hinh_gk11.js   → kho-cau-hoi/hinh-gk11/<mã câu>.png */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const PHONG = 'D:/phong-lam-bai-11/GKI_Li11_phong_lam_bai';
const RA = path.join(__dirname, '..', '..', 'kho-cau-hoi', 'hinh-gk11');
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const ngu = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const C = JSON.parse(fs.readFileSync(PHONG + '/data/cfg.json', 'utf8'));
  fs.mkdirSync(RA, { recursive: true });
  /* figSvg nằm kín trong trang: làm bản sao tạm có thêm một dòng đưa hàm ra ngoài (phòng thật giữ nguyên) */
  const goc = fs.readFileSync(PHONG + '/public/index.html', 'utf8'), moc = 'function figSvg(f){';
  if (goc.split(moc).length !== 2) throw new Error('Không thấy hàm figSvg trong trang của phòng.');
  const tam = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gk11-')), 'trang.html');
  fs.writeFileSync(tam, goc.replace(moc, () => 'window.__figSvg=figSvg;' + moc).replace('<head>', '<head><base href="file:///' + PHONG + '/public/">'));
  const port = 9300 + Math.floor(Math.random() * 500), hs = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-'));
  const cr = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + hs, '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let tab;
  for (let i = 0; i < 50 && !tab; i++) { await ngu(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const cho = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (cho[d.id]) cho[d.id](d); };
  const goi = (method, params) => new Promise(r => { cho[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const tinh = async expr => { const d = await goi('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (d.result.exceptionDetails) throw new Error(d.result.exceptionDetails.exception.description); return d.result.result.value; };
  await goi('Emulation.setDeviceMetricsOverride', { width: 700, height: 900, deviceScaleFactor: 2, mobile: false });
  await goi('Page.navigate', { url: 'file:///' + tam.split(path.sep).join('/') });
  await ngu(2500);
  let n = 0;
  for (const q of C.questions.filter(q => q.fig)) {
    await tinh(`(async()=>{let h=document.getElementById('chupHinh');if(!h){h=document.createElement('div');h.id='chupHinh';h.style.cssText='position:absolute;left:0;top:0;width:560px;padding:8px;background:#fff;color:#111;z-index:2147483647';document.body.appendChild(h);}
      document.documentElement.setAttribute('data-theme','light');h.innerHTML=window.__figSvg(${JSON.stringify(q.fig)});
      if(${!!q.fig.sim}){const v=h.querySelector('svg');if(v){h.innerHTML='';h.appendChild(v);}}   /* hình chuyển động: bỏ nút bấm, giữ phần vẽ */
      /* đợi mọi ảnh (thẻ img, ảnh trong svg) tải xong */
      const ds=[...h.querySelectorAll('img')].map(x=>x.src).concat([...h.querySelectorAll('image')].map(x=>x.getAttribute('href')||x.getAttribute('xlink:href')));
      await Promise.all(ds.map(u=>new Promise(ok=>{const m=new Image();m.onload=m.onerror=ok;m.src=u;})));return ds.length})()`);
    await ngu(900);
    const o = await tinh(`(()=>{window.scrollTo(0,0);const r=document.getElementById('chupHinh').getBoundingClientRect();return {w:r.width,h:r.height}})()`);
    const a = await goi('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: o.w, height: o.h, scale: 1 } });
    fs.writeFileSync(path.join(RA, q.id + '.png'), Buffer.from(a.result.data, 'base64')); n++;
  }
  ws.close(); cr.kill();
  console.log('Đã chụp', n, 'hình →', RA);
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
