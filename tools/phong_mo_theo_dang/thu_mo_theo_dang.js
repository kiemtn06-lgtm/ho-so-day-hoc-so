// Thử chế độ "Mở theo dạng câu": chạy máy chủ phòng + Chrome ẩn, bấm nút thật trên trang giáo viên.
// Dùng:  node thu_mo_theo_dang.js <thư mục phòng> <thư mục lưu ảnh>
// Dữ liệu thử nằm ở thư mục tạm của máy, không đụng data/state.json của phòng.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const root = process.argv[2], tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mo-dang-')), out = process.argv[3] || tam;
fs.mkdirSync(out, { recursive: true });
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const PORT = 3978, DBG = 9356, BASE = 'http://localhost:' + PORT + '/';
const CFG = JSON.parse(fs.readFileSync(path.join(root, 'data', 'cfg.json'), 'utf8'));
const Q = {}; CFG.questions.forEach(q => Q[q.id] = q);
const wait = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, ['server.js'], { cwd: root, env: Object.assign({}, process.env, { PORT, TEACHER_PASS: 'thu', DATA_DIR: fs.mkdtempSync(path.join(tam, 'data-')) }) });
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + DBG, '--user-data-dir=' + fs.mkdtempSync(path.join(tam, 'prof-')), 'about:blank']);
let bad = 0;
const ok = (c, t) => { console.log((c ? 'DUNG ' : 'SAI  ') + t); if (!c) bad++; };

(async () => {
  let ver;
  for (let i = 0; i < 40; i++) { await wait(500); try { ver = await (await fetch('http://127.0.0.1:' + DBG + '/json/version')).json(); await fetch(BASE + 'healthz'); break; } catch (e) {} }
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = [];
  ws.onmessage = m => { const j = JSON.parse(m.data); if (j.id) { pend[j.id](j); delete pend[j.id]; } else if (j.method === 'Runtime.exceptionThrown') errs.push(j.params.exceptionDetails.exception.description); };
  const cdp = (method, params, sessionId) => new Promise((res, rej) => { const i = ++id; pend[i] = j => j.error ? rej(new Error(method + ' ' + j.error.message)) : res(j.result); ws.send(JSON.stringify({ id: i, method, params: params || {}, sessionId })); });
  async function tab(url, w, h) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    await cdp('Runtime.enable', {}, sessionId); await cdp('Page.enable', {}, sessionId);
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
    await cdp('Page.navigate', { url }, sessionId);
    const ev = async x => (await cdp('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sessionId)).result.value;
    const shot = async (f, full) => { const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full }, sessionId); fs.writeFileSync(path.join(out, f), Buffer.from(r.data, 'base64')); };
    return { ev, shot, front: () => cdp('Target.activateTarget', { targetId }) };
  }
  const T = (p, body) => fetch(BASE + 'api/t/' + p, { method: body ? 'POST' : 'GET', headers: { 'x-teacher-pass': 'thu' }, body: body && JSON.stringify(body) });
  const st = async () => (await T('state')).json();
  const daMo = async () => { const j = await st(); return j.config.questions.slice(0, j.config.released); };

  const gv = await tab(BASE + 'teacher', 1100, 1100); await wait(2000);
  await gv.ev("document.getElementById('in-pass').value='thu';document.querySelector('[data-act=login]').click()"); await wait(2500);
  const bam = async (sel, cho) => { const co = await gv.ev(`(function(){var b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)return false;b.click();return true})()`); await wait(cho || 1800); return co; };
  const chu = () => gv.ev('document.body.innerText');
  const coNut = sel => gv.ev(`!!document.querySelector(${JSON.stringify(sel)})`);

  /* 1. mặc định vẫn như cũ */
  ok((await st()).config.settings.view === 'nhom', 'mac dinh la Nhom / ke hoach');
  ok(await coNut('[data-act=openNext]') && await coNut('[data-act=openSession]') && !(await coNut('[data-act=rand]')), 'che do cu giu nguyen nut Mo cau, Mo het buoi');
  ok(await coNut('[data-act=view][data-v=dang]'), 'co nut chon cach mo');
  /* 2. chuyển sang dạng câu */
  await bam('[data-act=view][data-v=dang]', 2500);
  ok((await st()).config.settings.view === 'dang', 'may chu nhan che do dang cau');
  ok(await coNut('[data-act=rand][data-n="1"]') && await coNut('[data-act=rand][data-n="5"]') && !(await coNut('[data-act=openNext]')), 'doi sang nut mo ngau nhien');
  const loai = ['mc', 'tf', 'short', 'view'].filter(t => CFG.questions.some(q => q.type === t));
  ok(await gv.ev(`[].map.call(document.querySelectorAll('[data-act=dtab]'),b=>b.dataset.t).join()`) === loai.join(), 'du tab theo dang: ' + loai.join(', '));

  /* 3. hai học sinh vào lớp */
  const vao = async name => (await (await fetch(BASE + 'api/join', { method: 'POST', body: JSON.stringify({ name }) })).json()).sid;
  const hs = await tab(BASE, 390, 844); await wait(2000);
  await hs.ev("var i=document.getElementById('in-name');i.value='Học sinh thử A';i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-act=join]').click()");
  await wait(2000);
  const sidB = await vao('Học sinh thử B');

  /* 4. mở 5 câu đúng sai ngẫu nhiên */
  await gv.front();
  await bam('[data-act=dtab][data-t=tf]', 600);
  await bam('[data-act=rand][data-n="5"]', 2500);
  let mo = await daMo();
  const coThuong = t => CFG.questions.some(q => q.type === t && q.set !== 'mix');
  ok(mo.length === 5 && mo.every(q => q.type === 'tf'), 'mo dung 5 cau dung sai');
  ok(mo.every(q => q.set !== 'mix'), 'khong rut cau De tong hop');
  const thuTu = CFG.questions.filter(q => q.type === 'tf' && q.set !== 'mix').slice(0, 5).map(q => q.id).join();
  console.log('     cau rut:', mo.map(q => q.id).join(), '| theo thu tu se la:', thuTu);
  ok(mo.map(q => q.id).join() !== thuTu, 'cau duoc rut ngau nhien (khac 5 cau dau)');
  ok(await gv.ev("document.querySelectorAll('table.m thead th [data-act=focus]').length") === 5, 'bang ket qua co 5 cot');

  /* 5. mở thêm 1 câu trắc nghiệm; bảng chỉ hiện câu của tab, số câu giữ theo thứ tự mở */
  await bam('[data-act=dtab][data-t=mc]', 600);
  ok((await chu()).includes('Chưa mở câu nào ở tab này'), 'tab chua mo cau thi bao ro');
  await bam('[data-act=rand][data-n="1"]', 2500);
  mo = await daMo();
  ok(mo.length === 6 && mo[5].type === 'mc', 'mo them 1 cau trac nghiem');
  ok(await gv.ev("[].map.call(document.querySelectorAll('table.m thead th [data-act=focus]'),b=>b.textContent).join()") === '6', 'tab trac nghiem chi co cot cau 6');
  ok(await gv.ev("document.querySelector('div.live').parentNode.querySelector('h2').textContent.indexOf('Câu 6')===0"), 'khung cau dang xem la cau 6');

  /* 6. học sinh làm: B đúng câu mc, sai hết câu đúng sai; chấm riêng theo tab */
  const key = (await st()).key.answers;
  const gui = (sid, qid, value) => fetch(BASE + 'api/answer', { method: 'POST', body: JSON.stringify({ sid, qid, value }) });
  await gui(sidB, mo[5].id, key[mo[5].id]);
  for (const q of mo.slice(0, 5)) await gui(sidB, q.id, key[q.id].map(v => !v));
  await bam('[data-act=closeAll]', 2800);
  const dong = () => gv.ev("(function(){var r=[].filter.call(document.querySelectorAll('table.m tbody tr'),function(t){return t.textContent.indexOf('Học sinh thử B')>=0&&t.querySelector('.c-ok,.c-bad')})[0];if(!r)return '';var c=r.querySelectorAll('td.num');return c[0].textContent+' '+c[2].textContent})()");
  ok(await dong() === '1/1 10,0', 'tab trac nghiem: B duoc 1/1 = 10 diem (' + await dong() + ')');
  await bam('[data-act=dtab][data-t=tf]', 900);
  ok(await dong() === '0/5 0,0', 'tab dung sai: B duoc 0/5 = 0 diem (' + await dong() + ')');
  await gv.shot('gv_dang.png', true);

  /* 7. học sinh thấy đủ câu giáo viên đã mở, không tràn ngang trên điện thoại */
  await hs.front(); await wait(2800);
  ok(await hs.ev("document.querySelectorAll('section.q').length") >= 5, 'hoc sinh thay cac cau da mo');
  ok(await hs.ev('document.documentElement.scrollWidth<=window.innerWidth+1'), 'trang hoc sinh khong tran ngang');
  await hs.shot('hs_dang.png');
  await gv.front();

  /* 8. mở câu kế theo thứ tự */
  await bam('[data-act=dtab][data-t=short]', 600);
  const keTiep = (await st()).config.questions.slice((await st()).config.released).find(q => q.type === 'short').id;
  await bam('[data-act=openSeq]', 2500);
  mo = await daMo();
  ok(mo[mo.length - 1].id === keTiep, 'Mo cau ke (theo thu tu) mo dung cau ' + keTiep);

  /* 9. rút hết một dạng: câu Đề tổng hợp còn nguyên, máy chủ báo hết */
  if (coThuong('mc')) {
    await T('ctl', { action: 'open', group: 'tron', type: 'mc', n: 'all', rand: true });
    mo = await daMo();
    const conMc = CFG.questions.filter(q => q.type === 'mc' && q.set !== 'mix').length;
    ok(mo.filter(q => q.type === 'mc').length === conMc && !mo.some(q => q.type === 'mc' && q.set === 'mix'), 'rut het ' + conMc + ' cau trac nghiem, cau De tong hop con nguyen');
    ok((await T('ctl', { action: 'open', group: 'tron', type: 'mc', n: 1 })).status === 409, 'het cau thi may chu tu choi');
    await wait(2500); await bam('[data-act=dtab][data-t=mc]', 900);
    ok(await gv.ev("document.querySelector('[data-act=rand]').disabled"), 'nut ngau nhien tat khi het cau');
  }
  ok(new Set(mo.map(q => q.id)).size === mo.length, 'khong cau nao bi mo hai lan');
  /* 10. phòng có tự luận: tab Tự luận rút được */
  if (loai.includes('view')) {
    await bam('[data-act=dtab][data-t=view]', 600);
    await bam('[data-act=rand][data-n="1"]', 2500);
    mo = await daMo();
    ok(mo[mo.length - 1].type === 'view', 'tab Tu luan mo duoc cau tu luan');
    ok((await chu()).includes('Câu chỉ để xem'), 'giao vien thay cau tu luan');
  }

  /* 11. đổi về kiểu cũ giữa chừng vẫn mở tiếp được; bảng đủ mọi câu đã mở */
  await bam('[data-act=view][data-v=nhom]', 2500);
  const truoc = (await daMo()).length;
  await bam('[data-act=openNext]', 2500);
  ok((await daMo()).length === truoc + 1, 've kieu cu van mo tiep duoc');
  ok(await gv.ev("document.querySelectorAll('table.m thead th [data-act=focus]').length") === truoc + 1, 'kieu cu: bang du moi cau da mo');
  await gv.shot('gv_nhom.png');

  /* 12. Làm lại từ đầu vẫn nhớ cách mở */
  await T('ctl', { action: 'settings', view: 'dang' });
  await T('ctl', { action: 'reset' });
  const j = await st();
  ok(j.config.released === 0 && j.config.settings.view === 'dang', 'lam lai tu dau van nho cach mo');
  await wait(2500);
  ok(await coNut('[data-act=rand]') && await coNut('[data-act=view]'), 'chua mo cau nao van co nut');
  await gv.shot('gv_dau.png');
  ok(!errs.length, 'khong co loi JavaScript ' + errs.join(' / '));
  console.log(bad ? bad + ' muc SAI' : 'TAT CA DUNG', '| anh:', out);
})().catch(e => { console.error(e); bad = 1; }).finally(() => { srv.kill(); chrome.kill(); setTimeout(() => process.exit(bad ? 1 : 0), 500); });
