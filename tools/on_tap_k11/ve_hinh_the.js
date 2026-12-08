/* Vẽ hình cho thẻ đọc đồ thị K11 (on-tap/k11-the-ly-thuyet-c1-c2.html) → on-tap/hinh-k11-the/*.svg
   Chạy: node tools/on_tap_k11/ve_hinh_the.js
   Mọi số liệu thẻ hỏi đều nằm đúng trên giao điểm lưới (đọc được chính xác). Đổi số liệu ở đây thì sửa cả lời giải trong trang thẻ. */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', '..', 'on-tap', 'hinh-k11-the');
fs.mkdirSync(OUT, { recursive: true });
const PI = Math.PI;
function f2(v) { return Math.abs(v) < 1e-9 ? '0' : String(Math.round(v * 1000) / 1000).replace('.', ',').replace('-', '−'); }

/* o: {x0,x1,dx,y0,y1,dy,xl,yl, xt(v)→nhãn, yt(v)→nhãn, s:[{f|pts,col,dash,lab:[x,y,txt]}], ex(sx,sy)→svg, W,H, giua: trục tung đặt tại x = 0, số ghi sát hai trục} */
function plot(o) {
  const W = o.W || 520, H = o.H || 300, L = o.L || 62, R = 58, T = 34, B = 40;
  const sx = v => L + (v - o.x0) / (o.x1 - o.x0) * (W - L - R);
  const sy = v => H - B - (v - o.y0) / (o.y1 - o.y0) * (H - T - B);
  const xt = o.xt || f2, yt = o.yt || f2;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif" font-size="13">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  const y0ax = (o.y0 < 0 && o.y1 > 0) ? 0 : o.y0;
  const X = o.giua ? sx(0) : L;                       // vị trí trục tung
  const yX = (o.giua ? sy(y0ax) : H - B) + 17;        // hàng số của trục hoành
  let n = Math.round((o.x1 - o.x0) / o.dx);
  for (let i = 0; i <= n; i++) {
    const v = o.x0 + i * o.dx;
    s += `<line x1="${sx(v)}" y1="${T}" x2="${sx(v)}" y2="${H - B}" stroke="#d5dae3"/>`;
    if (!(o.skipX0 && Math.abs(v) < 1e-9) && (!o.xEvery || i % o.xEvery === 0))
      s += `<text x="${sx(v)}" y="${yX}" text-anchor="middle" fill="#333">${xt(v)}</text>`;
  }
  let soY = '';
  n = Math.round((o.y1 - o.y0) / o.dy);
  for (let i = 0; i <= n; i++) {
    const v = o.y0 + i * o.dy;
    s += `<line x1="${L}" y1="${sy(v)}" x2="${W - R}" y2="${sy(v)}" stroke="#d5dae3"/>`;
    if (!(Math.abs(v) < 1e-9 && y0ax === 0) && (!o.yEvery || i % o.yEvery === 0)) {
      const chu = `<text x="${X - 6}" y="${sy(v) + 4}" text-anchor="end" fill="#333"${o.giua ? ' stroke="#fff" stroke-width="4" paint-order="stroke"' : ''}>${yt(v)}</text>`;
    if (o.giua) soY += chu; else s += chu;
    }
  }
  // trục
  s += `<line x1="${L}" y1="${sy(y0ax)}" x2="${W - R + 10}" y2="${sy(y0ax)}" stroke="#111" stroke-width="1.6"/>`;
  s += `<path d="M${W - R + 10} ${sy(y0ax)} l-8 -4 v8 z" fill="#111"/>`;
  s += `<line x1="${X}" y1="${H - B}" x2="${X}" y2="${T - 12}" stroke="#111" stroke-width="1.6"/>`;
  s += `<path d="M${X} ${T - 12} l-4 8 h8 z" fill="#111"/>`;
  s += `<text x="${W - R + 14}" y="${sy(y0ax) + 5}" font-weight="700">${o.xl}</text>`;
  s += `<text x="${X + 8}" y="${T - 14}" font-weight="700">${o.yl}</text>`;
  const oDuoi = o.giua && y0ax === o.y0;              // gốc nằm ở đáy hình: ghi O ngay dưới gốc
  if (y0ax === 0) s += `<text x="${oDuoi ? X : o.giua ? X + 6 : X - 6}" y="${sy(0) + (oDuoi ? 17 : o.giua ? -6 : 4)}" text-anchor="${oDuoi ? 'middle' : o.giua ? 'start' : 'end'}" fill="#333">O</text>`;
  if (o.ex0) s += o.ex0(sx, sy);
  (o.s || []).forEach(c => {
    let pts = c.pts;
    if (c.f) { pts = []; const a = c.a !== undefined ? c.a : o.x0, b = c.b !== undefined ? c.b : o.x1; for (let i = 0; i <= 400; i++) { const v = a + (b - a) * i / 400; pts.push([v, c.f(v)]); } }
    const d = pts.map((p, k) => (k ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join(' ');
    s += `<path d="${d}" fill="none" stroke="${c.col || '#c2410c'}" stroke-width="${c.w || 2.6}" stroke-linejoin="round"${c.dash ? ' stroke-dasharray="7 5"' : ''}/>`;
    if (c.lab) s += `<text x="${sx(c.lab[0])}" y="${sy(c.lab[1])}" fill="${c.col || '#c2410c'}" font-weight="700" font-size="15">${c.lab[2]}</text>`;
  });
  if (o.giua) s += soY;
  if (o.ex) s += o.ex(sx, sy);
  return s + '</svg>';
}
function dot(sx, sy, x, y, txt, col, dx, dy) {
  col = col || '#111';
  return `<circle cx="${sx(x)}" cy="${sy(y)}" r="4.5" fill="${col}"/>` + (txt ? `<text x="${sx(x) + (dx || 7)}" y="${sy(y) + (dy || -8)}" font-weight="700" font-size="15" fill="${col}">${txt}</text>` : '');
}
const piLab = k => v => { const m = Math.round(v / k); return m === 0 ? '0' : (m < 0 ? '−' : '') + (Math.abs(m) === 1 ? '' : Math.abs(m)) + 'π'; };

const HINH = {};
const cs = c => 'W<tspan dy="4" font-size="11">' + c + '</tspan>', W_T = cs('t'), W_D = cs('đ');
/* 1. x–t: x = 4cos(5πt) cm, T = 0,4 s */
HINH['xt-co-ban'] = plot({ x0: 0, x1: 0.8, dx: 0.1, y0: -6, y1: 6, dy: 2, xl: 't (s)', yl: 'x (cm)',
  s: [{ f: t => 4 * Math.cos(5 * PI * t), col: '#1d4ed8' }] });
/* 2. x–t: x = 3cos(2,5πt + π/2) cm, T = 0,8 s: t = 0 vật qua VTCB theo chiều âm */
HINH['xt-pha'] = plot({ x0: 0, x1: 1.6, dx: 0.2, y0: -4, y1: 4, dy: 1, xl: 't (s)', yl: 'x (cm)',
  s: [{ f: t => 3 * Math.cos(2.5 * PI * t + PI / 2), col: '#1d4ed8' }] });
/* 3. hai dao động cùng T = 0,8 s: (1) x = 4cos(2,5πt); (2) x = 2cos(2,5πt − π/2) */
HINH['xt-hai-dd'] = plot({ x0: 0, x1: 1.6, dx: 0.1, xEvery: 2, y0: -5, y1: 5, dy: 1, xl: 't (s)', yl: 'x (cm)',
  s: [{ f: t => 4 * Math.cos(2.5 * PI * t), col: '#1d4ed8', lab: [0.02, 4.25, '(1)'] },
      { f: t => 2 * Math.cos(2.5 * PI * t - PI / 2), col: '#c2410c', lab: [0.19, 2.35, '(2)'] }] });
/* 4. v–t: v = 10π cos(5πt) cm/s (tức x = 2cos(5πt − π/2)): t = 0 vật qua VTCB theo chiều dương */
HINH['vt'] = plot({ x0: 0, x1: 0.8, dx: 0.1, y0: -15 * PI, y1: 15 * PI, dy: 5 * PI, yt: piLab(PI), xl: 't (s)', yl: 'v (cm/s)',
  s: [{ f: t => 10 * PI * Math.cos(5 * PI * t), col: '#15803d' }] });
/* 5. a–x: a = −100x (ω = 10 rad/s), x từ −4 đến 4 cm */
HINH['ax'] = plot({ x0: -5, x1: 5, dx: 1, y0: -500, y1: 500, dy: 100, xl: 'x (cm)', yl: 'a (cm/s²)', skipX0: true, giua: true,
  s: [{ pts: [[-4, 400], [4, -400]], col: '#7c3aed' }],
  ex: (sx, sy) => dot(sx, sy, 4, -400, '', '#7c3aed') + dot(sx, sy, -4, 400, '', '#7c3aed') });
/* 6. năng lượng theo li độ: W = 0,08 J, A = 4 cm, Wt = 0,005x² (J) */
HINH['w-x'] = plot({ x0: -5, x1: 5, dx: 1, y0: 0, y1: 0.1, dy: 0.02, xl: 'x (cm)', yl: 'W (J)', skipX0: true, giua: true,
  s: [{ f: x => 0.005 * x * x, a: -4, b: 4, col: '#c2410c', lab: [-3.7, 0.088, W_T] },
      { pts: [[-4, 0.08], [4, 0.08]], col: '#1d4ed8', dash: 1, lab: [3.0, 0.088, 'W'] }] });
/* 7. động năng, thế năng theo thời gian: x = Acos(5πt), T = 0,4 s; Wt = 0,08cos²(5πt), Wđ = 0,08sin²(5πt) */
HINH['w-t'] = plot({ x0: 0, x1: 0.6, dx: 0.05, xEvery: 2, y0: 0, y1: 0.1, dy: 0.02, L: 66, xl: 't (s)', yl: 'W (J)',
  s: [{ f: t => 0.08 * Math.cos(5 * PI * t) ** 2, col: '#c2410c', lab: [0.005, 0.092, W_T] },
      { f: t => 0.08 * Math.sin(5 * PI * t) ** 2, col: '#15803d', lab: [0.085, 0.092, W_D] }] });
/* 8. tắt dần: chu kì 1 s, biên độ giảm dần */
HINH['tat-dan'] = plot({ x0: 0, x1: 6, dx: 0.5, xEvery: 2, y0: -10, y1: 10, dy: 2, xl: 't (s)', yl: 'x (cm)',
  s: [{ f: t => 8 * Math.exp(-0.28 * t) * Math.cos(2 * PI * t), col: '#1d4ed8' },
      { f: t => 8 * Math.exp(-0.28 * t), col: '#94a3b8', dash: 1, w: 1.4 },
      { f: t => -8 * Math.exp(-0.28 * t), col: '#94a3b8', dash: 1, w: 1.4 }] });
/* 9. cộng hưởng: biên độ cưỡng bức theo tần số ngoại lực, đỉnh tại f0 = 5 Hz */
HINH['cong-huong'] = plot({ x0: 0, x1: 10, dx: 1, y0: 0, y1: 12, dy: 2, xl: 'f (Hz)', yl: 'A (cm)',
  s: [{ f: f => 1.0 / Math.sqrt((25 - f * f) ** 2 / 625 + (0.09 * f / 5) ** 2) * 0.9, col: '#be123c', a: 0, b: 10 }],
  ex: (sx, sy) => `<line x1="${sx(5)}" y1="${sy(0)}" x2="${sx(5)}" y2="${sy(10)}" stroke="#be123c" stroke-dasharray="4 4"/>` });
/* 10. u–x: sóng truyền theo chiều dương Ox, λ = 12 cm, A = 3 cm; M ngay sau đỉnh sóng (đoạn đi xuống) */
HINH['u-x'] = plot({ x0: 0, x1: 30, dx: 3, y0: -4, y1: 4, dy: 1, xl: 'x (cm)', yl: 'u (cm)',
  s: [{ f: x => 3 * Math.cos(2 * PI * (x - 3) / 12), col: '#0e7490' }],
  ex: (sx, sy) => dot(sx, sy, 6, 0, 'M', '#b91c1c', 8, -10) +
    `<line x1="${sx(18)}" y1="${sy(3.7)}" x2="${sx(26)}" y2="${sy(3.7)}" stroke="#b91c1c" stroke-width="2"/><path d="M${sx(26)} ${sy(3.7)} l-9 -5 v10 z" fill="#b91c1c"/><text x="${sx(18)}" y="${sy(3.7) - 6}" fill="#b91c1c" font-size="13" font-weight="700">chiều truyền sóng</text>` });
/* 11. dao động kí: 1 ô ngang = 1 ms, một chu kì chiếm 4 ô → T = 4 ms */
HINH['dao-dong-ki'] = (function () {
  const W = 440, H = 300, X0 = 20, Y0 = 20, c = 40, nx = 10, ny = 6;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif" font-size="13">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/><rect x="${X0 - 8}" y="${Y0 - 8}" width="${nx * c + 16}" height="${ny * c + 16}" rx="12" fill="#0f3d57"/>`;
  s += `<rect x="${X0}" y="${Y0}" width="${nx * c}" height="${ny * c}" fill="#5aa9d6"/>`;
  for (let i = 0; i <= nx; i++) s += `<line x1="${X0 + i * c}" y1="${Y0}" x2="${X0 + i * c}" y2="${Y0 + ny * c}" stroke="#d8eefb" stroke-width="${i === 0 || i === nx ? 1.5 : 1}"/>`;
  for (let j = 0; j <= ny; j++) s += `<line x1="${X0}" y1="${Y0 + j * c}" x2="${X0 + nx * c}" y2="${Y0 + j * c}" stroke="#d8eefb" stroke-width="1"/>`;
  let d = ''; for (let i = 0; i <= 500; i++) { const x = i / 500 * nx; d += (i ? 'L' : 'M') + (X0 + x * c).toFixed(1) + ' ' + (Y0 + 3 * c - 1.6 * c * Math.sin(2 * PI * x / 4)).toFixed(1); }
  s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="3"/>`;
  s += `<text x="${X0}" y="${Y0 + ny * c + 28}" fill="#111">Mỗi ô theo phương ngang ứng với 1 ms</text>`;
  return s + '</svg>';
})();
/* 12. sóng dừng trên dây hai đầu cố định, L = 60 cm, 3 bụng */
HINH['song-dung'] = plot({ x0: 0, x1: 60, dx: 10, y0: -3, y1: 3, dy: 1, xl: 'x (cm)', yl: 'u', W: 540, yt: () => '',
  s: [{ f: x => 2 * Math.sin(PI * x / 20), col: '#1d4ed8' }, { f: x => -2 * Math.sin(PI * x / 20), col: '#c2410c' }],
  ex: (sx, sy) => [0, 20, 40, 60].map(x => `<circle cx="${sx(x)}" cy="${sy(0)}" r="5" fill="#111"/>`).join('') +
    `<rect x="${sx(0) - 7}" y="${sy(2.6)}" width="7" height="${sy(-2.6) - sy(2.6)}" fill="#555"/><rect x="${sx(60)}" y="${sy(2.6)}" width="7" height="${sy(-2.6) - sy(2.6)}" fill="#555"/>` +
    `<text x="${sx(30)}" y="${sy(-2.75)}" text-anchor="middle" font-weight="700">L = 60 cm</text>` });
/* 13. giao thoa hai nguồn cùng pha S1S2 = 4λ (λ = 1 ô): nét liền cực đại, nét đứt cực tiểu; M trên cực tiểu thứ hai phía S2 */
HINH['giao-thoa'] = (function () {
  const W = 480, H = 330, u = 46, cx = W / 2, cy = 300; // u: px cho 1λ
  const X = x => cx + x * u, Y = y => cy - y * u;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif" font-size="13"><rect width="${W}" height="${H}" fill="#fff"/>`;
  // hypebol |d1 − d2| = δ, tiêu điểm (±2, 0): x²/a² − y²/b² = 1, a = δ/2, b² = 4 − a²
  function hyp(delta, side) {
    if (delta === 0) return `M${X(0)} ${Y(0)} L${X(0)} ${Y(6.3)}`;
    const a = delta / 2, b = Math.sqrt(4 - a * a); let d = '';
    for (let i = 0; i <= 120; i++) { const y = 6.3 * i / 120, x = side * a * Math.sqrt(1 + y * y / (b * b)); d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); }
    return d;
  }
  [0, 1, 2, 3].forEach(k => [1, -1].forEach(sd => { if (k === 0 && sd < 0) return; s += `<path d="${hyp(k, sd)}" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>`; }));
  [0.5, 1.5, 2.5, 3.5].forEach(k => [1, -1].forEach(sd => { s += `<path d="${hyp(k, sd)}" fill="none" stroke="#c2410c" stroke-width="1.8" stroke-dasharray="6 5"/>`; }));
  s += `<line x1="${X(-2)}" y1="${Y(0)}" x2="${X(2)}" y2="${Y(0)}" stroke="#111" stroke-width="1.4"/>`;
  s += `<circle cx="${X(-2)}" cy="${Y(0)}" r="6" fill="#111"/><circle cx="${X(2)}" cy="${Y(0)}" r="6" fill="#111"/>`;
  s += `<text x="${X(-2) - 6}" y="${Y(0) + 20}" text-anchor="middle" font-weight="700" font-size="15">S₁</text><text x="${X(2) + 6}" y="${Y(0) + 20}" text-anchor="middle" font-weight="700" font-size="15">S₂</text>`;
  // M trên |d1 − d2| = 1,5 (cực tiểu thứ hai phía S2) tại y = 4
  const a = 0.75, b = Math.sqrt(4 - a * a), yM = 4, xM = a * Math.sqrt(1 + yM * yM / (b * b));
  s += `<circle cx="${X(xM)}" cy="${Y(yM)}" r="5.5" fill="#b91c1c"/><text x="${X(xM) + 9}" y="${Y(yM) - 6}" font-weight="700" font-size="16" fill="#b91c1c">M</text>`;
  s += `<text x="${X(0) + 6}" y="${Y(6.3) + 14}" font-size="12" fill="#1d4ed8">trung trực</text>`;
  s += `<g font-size="12.5"><rect x="6" y="4" width="100" height="42" rx="6" fill="#fff" stroke="#ccc"/><line x1="14" y1="16" x2="44" y2="16" stroke="#1d4ed8" stroke-width="2.2"/><text x="50" y="20">cực đại</text><line x1="14" y1="36" x2="44" y2="36" stroke="#c2410c" stroke-width="1.8" stroke-dasharray="6 5"/><text x="50" y="40">cực tiểu</text></g>`;
  return s + '</svg>';
})();
/* 14. u–t của một phần tử sóng: T = 4 ms, A = 2 mm (để phân biệt với u–x) */
HINH['u-t'] = plot({ x0: 0, x1: 12, dx: 1, y0: -3, y1: 3, dy: 1, xl: 't (ms)', yl: 'u (mm)',
  s: [{ f: t => 2 * Math.sin(2 * PI * t / 4), col: '#0e7490' }] });

for (const k in HINH) fs.writeFileSync(path.join(OUT, k + '.svg'), HINH[k]);
console.log('Đã vẽ', Object.keys(HINH).length, 'hình vào', OUT);
