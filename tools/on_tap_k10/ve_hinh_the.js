/* Vẽ hình cho thẻ ôn lí thuyết Vật lí 10 (on-tap/k10-the-ly-thuyet-c2-c3.html).
   Chạy: node tools/on_tap_k10/ve_hinh_the.js  → ghi các tệp .svg vào on-tap/hinh-k10-the/
   Số liệu chọn để mọi điểm cần đọc nằm đúng trên vạch lưới. Đổi số liệu ở đây thì sửa cả câu hỏi, đáp án trong trang. */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', '..', 'on-tap', 'hinh-k10-the');
fs.mkdirSync(OUT, { recursive: true });

const FONT = 'font-family="Arial,Helvetica,sans-serif"';
function fmt(v) { return String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−'); }
function mui(id, col) {   // đầu mũi tên
  return '<marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="' + col + '"/></marker>';
}

/* đồ thị trên lưới (cùng kiểu với trang thẻ K12) */
function plot(o) {
  const W = 500, H = 300, L = 56, R = 62, T = 32, B = 44;
  const sx = v => L + (v - o.x0) / (o.x1 - o.x0) * (W - L - R);
  const sy = v => H - B - (v - o.y0) / (o.y1 - o.y0) * (H - T - B);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" ' + FONT + ' font-size="13"><rect width="100%" height="100%" fill="#fff"/>';
  let n = Math.round((o.x1 - o.x0) / o.dx), i, v;
  for (i = 0; i <= n; i++) { v = o.x0 + i * o.dx;
    s += '<line x1="' + sx(v) + '" y1="' + T + '" x2="' + sx(v) + '" y2="' + (H - B) + '" stroke="#dde1e8"/>';
    s += '<text x="' + sx(v) + '" y="' + (H - B + 17) + '" text-anchor="middle" fill="#333">' + fmt(v) + '</text>'; }
  n = Math.round((o.y1 - o.y0) / o.dy);
  for (i = 0; i <= n; i++) { v = o.y0 + i * o.dy;
    s += '<line x1="' + L + '" y1="' + sy(v) + '" x2="' + (W - R) + '" y2="' + sy(v) + '" stroke="#dde1e8"/>';
    s += '<text x="' + (L - 7) + '" y="' + (sy(v) + 4.5) + '" text-anchor="end" fill="#333">' + fmt(v) + '</text>'; }
  const yAx = o.y0 < 0 ? sy(0) : H - B;   // trục hoành ở v = 0 khi có giá trị âm
  s += '<line x1="' + L + '" y1="' + yAx + '" x2="' + (W - R + 8) + '" y2="' + yAx + '" stroke="#222" stroke-width="1.6"/>';
  s += '<path d="M' + (W - R + 8) + ' ' + yAx + ' l-8 -4 v8 z" fill="#222"/>';
  s += '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + L + '" y2="' + (T - 10) + '" stroke="#222" stroke-width="1.6"/>';
  s += '<path d="M' + L + ' ' + (T - 10) + ' l-4 8 h8 z" fill="#222"/>';
  s += '<text x="' + (W - R + 12) + '" y="' + (yAx + 4.5) + '" font-weight="700">' + o.xl + '</text>';
  s += '<text x="' + (L + 8) + '" y="' + (T - 14) + '" font-weight="700">' + o.yl + '</text>';
  (o.s || []).forEach(c => {
    const d = c.pts.map((p, k) => (k ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join(' ');
    s += '<path d="' + d + '" fill="none" stroke="' + (c.col || '#c2410c') + '" stroke-width="3" stroke-linejoin="round"' + (c.dash ? ' stroke-dasharray="6 5"' : '') + '/>';
    if (c.lab) s += '<text x="' + sx(c.lab[0]) + '" y="' + sy(c.lab[1]) + '" fill="' + (c.col || '#c2410c') + '" font-weight="700" font-size="15">' + c.lab[2] + '</text>';
  });
  (o.dot || []).forEach(p => {
    s += '<circle cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="4.5" fill="' + (p[3] || '#111') + '"/>';
    if (p[2]) s += '<text x="' + (sx(p[0]) + 7) + '" y="' + (sy(p[1]) - 7) + '" font-weight="700" font-size="14">' + p[2] + '</text>';
  });
  return s + '</svg>';
}
function curve(f, a, b, n) { const p = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push(f(t)); } return p; }

const H = {};
/* Bài 7: đồ thị d–t ba đoạn */
H['dt-ba-doan'] = plot({ x0: 0, x1: 6, dx: 1, y0: 0, y1: 8, dy: 2, xl: 't (s)', yl: 'd (m)',
  s: [{ pts: [[0, 0], [2, 6], [4, 6], [6, 0]], col: '#1d4ed8' }] });
/* Bài 7: hai vật A, B */
H['dt-hai-vat'] = plot({ x0: 0, x1: 6, dx: 1, y0: 0, y1: 28, dy: 4, xl: 't (s)', yl: 'd (m)',
  s: [{ pts: [[0, 0], [6, 24]], col: '#c2410c', lab: [5.55, 26.2, 'A'] }, { pts: [[0, 10], [6, 22]], col: '#1d4ed8', lab: [5.55, 18.6, 'B'] }],
  dot: [[5, 20, '']] });
/* Bài 9: v–t nhanh dần, đều, chậm dần */
H['vt-ba-doan'] = plot({ x0: 0, x1: 10, dx: 1, y0: 0, y1: 12, dy: 2, xl: 't (s)', yl: 'v (m/s)',
  s: [{ pts: [[0, 2], [4, 10], [8, 10], [10, 0]], col: '#15803d' }] });
/* Bài 9: v–t đổi chiều (theo kiểu Hình 9.4 SGK) */
H['vt-doi-chieu'] = plot({ x0: 0, x1: 9, dx: 1, y0: -6, y1: 10, dy: 2, xl: 't (s)', yl: 'v (m/s)',
  s: [{ pts: [[0, 8], [4, 0], [6, -4], [9, -4]], col: '#7c3aed' }] });
/* Bài 10: v–t rơi tự do */
H['roi-vt'] = plot({ x0: 0, x1: 3, dx: 0.5, y0: 0, y1: 29.4, dy: 4.9, xl: 't (s)', yl: 'v (m/s)',
  s: [{ pts: [[0, 0], [3, 29.4]], col: '#b45309' }] });
/* Bài 12: quỹ đạo ném ngang từ H = 19,6 m, v0 = 5 m/s, g = 9,8 m/s² */
H['nem-ngang'] = plot({ x0: 0, x1: 12, dx: 2, y0: 0, y1: 19.6, dy: 4.9, xl: 'x (m)', yl: 'h (m)',
  s: [{ pts: curve(t => [5 * t, 19.6 - 4.9 * t * t], 0, 2, 40), col: '#0e7490' }],
  dot: [[0, 19.6, ''], [10, 0, '']] });
/* Bài 12: hai vật ném ngang cùng độ cao, v0 = 5 m/s (A) và 10 m/s (B) */
H['nem-hai-vat'] = plot({ x0: 0, x1: 24, dx: 4, y0: 0, y1: 19.6, dy: 4.9, xl: 'x (m)', yl: 'h (m)',
  s: [{ pts: curve(t => [5 * t, 19.6 - 4.9 * t * t], 0, 2, 40), col: '#c2410c', lab: [5.0, 9.8, 'A'] },
      { pts: curve(t => [10 * t, 19.6 - 4.9 * t * t], 0, 2, 40), col: '#1d4ed8', lab: [17.2, 9.5, 'B'] }],
  dot: [[0, 19.6, '']] });
/* Bài 15: đồ thị F–a */
H['F-a'] = plot({ x0: 0, x1: 5, dx: 1, y0: 0, y1: 15, dy: 3, xl: 'a (m/s²)', yl: 'F (N)',
  s: [{ pts: [[0, 0], [5, 15]], col: '#be123c' }] });

/* Bài 4: đi trên lưới, mỗi ô 100 m */
(function () {
  const u = 50, x0 = 60, y0 = 270, W = 400, Hh = 310;
  let s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" xmlns="http://www.w3.org/2000/svg" ' + FONT + ' font-size="14"><defs>' + mui('m1', '#c2410c') + mui('m2', '#1d4ed8') + '</defs><rect width="100%" height="100%" fill="#fff"/>';
  for (let i = 0; i <= 5; i++) s += '<line x1="' + (x0 + i * u) + '" y1="' + (y0 - 5 * u) + '" x2="' + (x0 + i * u) + '" y2="' + y0 + '" stroke="#dde1e8"/>';
  for (let j = 0; j <= 5; j++) s += '<line x1="' + x0 + '" y1="' + (y0 - j * u) + '" x2="' + (x0 + 5 * u) + '" y2="' + (y0 - j * u) + '" stroke="#dde1e8"/>';
  const A = [x0, y0 - 0.5 * u], B = [x0 + 3 * u, y0 - 0.5 * u], C = [x0 + 3 * u, y0 - 4.5 * u];
  s += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="#c2410c" stroke-width="3.2" marker-end="url(#m1)"/>';
  s += '<line x1="' + B[0] + '" y1="' + B[1] + '" x2="' + C[0] + '" y2="' + C[1] + '" stroke="#c2410c" stroke-width="3.2" marker-end="url(#m1)"/>';
  s += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + C[0] + '" y2="' + C[1] + '" stroke="#1d4ed8" stroke-width="3" stroke-dasharray="8 5" marker-end="url(#m2)"/>';
  [[A, 'A', -18, 18], [B, 'B', 8, 18], [C, 'C', 10, -2]].forEach(p => { s += '<circle cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="4.5" fill="#111"/><text x="' + (p[0][0] + p[2]) + '" y="' + (p[0][1] + p[3]) + '" font-weight="700" font-size="16">' + p[1] + '</text>'; });
  s += '<text x="' + (x0 + 5 * u + 6) + '" y="' + (y0 - 2 * u) + '" font-size="13">→ Đông</text>';
  s += '<text x="' + (x0 + 4 * u) + '" y="' + (y0 - 5 * u - 8) + '" font-size="13">↑ Bắc</text>';
  s += '<text x="' + x0 + '" y="' + (y0 + 26) + '" font-size="13">Mỗi ô vuông: 100 m</text>';
  H['luoi-dich-chuyen'] = s + '</svg>';
})();

/* Bài 13: hai lực vuông góc trên lưới, mỗi ô 1 N */
(function () {
  const u = 46, ox = 70, oy = 250, W = 340, Hh = 300;
  let s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" xmlns="http://www.w3.org/2000/svg" ' + FONT + ' font-size="14"><defs>' + mui('f1', '#c2410c') + mui('f2', '#1d4ed8') + mui('f3', '#15803d') + '</defs><rect width="100%" height="100%" fill="#fff"/>';
  for (let i = 0; i <= 5; i++) s += '<line x1="' + (ox + i * u) + '" y1="' + (oy - 5 * u) + '" x2="' + (ox + i * u) + '" y2="' + oy + '" stroke="#dde1e8"/>';
  for (let j = 0; j <= 5; j++) s += '<line x1="' + ox + '" y1="' + (oy - j * u) + '" x2="' + (ox + 5 * u) + '" y2="' + (oy - j * u) + '" stroke="#dde1e8"/>';
  s += '<line x1="' + (ox + 3 * u) + '" y1="' + oy + '" x2="' + (ox + 3 * u) + '" y2="' + (oy - 4 * u) + '" stroke="#888" stroke-dasharray="5 4"/>';
  s += '<line x1="' + ox + '" y1="' + (oy - 4 * u) + '" x2="' + (ox + 3 * u) + '" y2="' + (oy - 4 * u) + '" stroke="#888" stroke-dasharray="5 4"/>';
  s += '<line x1="' + ox + '" y1="' + oy + '" x2="' + (ox + 3 * u) + '" y2="' + oy + '" stroke="#c2410c" stroke-width="3.4" marker-end="url(#f1)"/>';
  s += '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + (oy - 4 * u) + '" stroke="#1d4ed8" stroke-width="3.4" marker-end="url(#f2)"/>';
  s += '<line x1="' + ox + '" y1="' + oy + '" x2="' + (ox + 3 * u) + '" y2="' + (oy - 4 * u) + '" stroke="#15803d" stroke-width="3.4" marker-end="url(#f3)"/>';
  s += '<circle cx="' + ox + '" cy="' + oy + '" r="5" fill="#111"/><text x="' + (ox - 20) + '" y="' + (oy + 18) + '" font-weight="700">O</text>';
  s += '<text x="' + (ox + 3 * u - 6) + '" y="' + (oy + 22) + '" fill="#c2410c" font-weight="700" font-size="16">F₁</text>';
  s += '<text x="' + (ox - 30) + '" y="' + (oy - 4 * u + 6) + '" fill="#1d4ed8" font-weight="700" font-size="16">F₂</text>';
  s += '<text x="' + (ox + 3 * u + 8) + '" y="' + (oy - 4 * u - 4) + '" fill="#15803d" font-weight="700" font-size="16">F</text>';
  s += '<text x="' + (ox + 3.3 * u) + '" y="' + (oy + 40) + '" font-size="13">Mỗi ô vuông: 1 N</text>';
  H['hai-luc-vuong-goc'] = s + '</svg>';
})();

/* Bài 13: phân tích trọng lực trên mặt phẳng nghiêng 30° */
(function () {
  const W = 420, Hh = 280, a = 30 * Math.PI / 180;
  const Ax = 30, Ay = 250, Bx = 390;                 // chân dốc A, góc B (đỉnh góc α ở B? dùng góc ở A)
  const Cy = Ay - (Bx - Ax) * Math.tan(a);           // đỉnh dốc phía trên B
  let s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" xmlns="http://www.w3.org/2000/svg" ' + FONT + ' font-size="14"><defs>' + mui('p0', '#111') + mui('p1', '#c2410c') + mui('p2', '#1d4ed8') + '</defs><rect width="100%" height="100%" fill="#fff"/>';
  s += '<path d="M' + Ax + ' ' + Ay + ' L' + Bx + ' ' + Ay + ' L' + Bx + ' ' + Cy.toFixed(1) + ' z" fill="#f3efe6" stroke="#555" stroke-width="1.6"/>';
  s += '<path d="M' + (Ax + 46) + ' ' + Ay + ' A46 46 0 0 0 ' + (Ax + 46 * Math.cos(a)).toFixed(1) + ' ' + (Ay - 46 * Math.sin(a)).toFixed(1) + '" fill="none" stroke="#555"/>';
  s += '<text x="' + (Ax + 54) + '" y="' + (Ay - 8) + '" font-size="15">α = 30°</text>';
  // khối hộp trên dốc, tâm G
  const t = 0.55, px = Ax + (Bx - Ax) * t, py = Ay - (Bx - Ax) * t * Math.tan(a);
  const ux = Math.cos(a), uy = -Math.sin(a), nx = -Math.sin(a), ny = -Math.cos(a); // dọc dốc (lên), pháp tuyến (ra ngoài)
  const w = 56, h = 36;
  const P = (u, v) => [(px + ux * u + nx * v).toFixed(1), (py + uy * u + ny * v).toFixed(1)].join(' ');
  s += '<path d="M' + P(-w / 2, 0) + ' L' + P(w / 2, 0) + ' L' + P(w / 2, h) + ' L' + P(-w / 2, h) + ' z" fill="#fde6d3" stroke="#9a3412" stroke-width="1.6"/>';
  const G = [px + nx * h / 2, py + ny * h / 2], Lp = 110;
  const Pend = [G[0], G[1] + Lp];
  const Pxl = Lp * Math.sin(a), Pyl = Lp * Math.cos(a);
  const Px = [G[0] - ux * Pxl, G[1] - uy * Pxl];           // song song dốc, hướng xuống dốc
  const Py = [G[0] - nx * Pyl, G[1] - ny * Pyl];           // vuông góc, ép vào mặt dốc
  s += '<line x1="' + Px[0] + '" y1="' + Px[1] + '" x2="' + Pend[0] + '" y2="' + Pend[1] + '" stroke="#999" stroke-dasharray="5 4"/>';
  s += '<line x1="' + Py[0] + '" y1="' + Py[1] + '" x2="' + Pend[0] + '" y2="' + Pend[1] + '" stroke="#999" stroke-dasharray="5 4"/>';
  s += '<line x1="' + G[0] + '" y1="' + G[1] + '" x2="' + Pend[0] + '" y2="' + Pend[1] + '" stroke="#111" stroke-width="3.2" marker-end="url(#p0)"/>';
  s += '<line x1="' + G[0] + '" y1="' + G[1] + '" x2="' + Px[0].toFixed(1) + '" y2="' + Px[1].toFixed(1) + '" stroke="#c2410c" stroke-width="3.2" marker-end="url(#p1)"/>';
  s += '<line x1="' + G[0] + '" y1="' + G[1] + '" x2="' + Py[0].toFixed(1) + '" y2="' + Py[1].toFixed(1) + '" stroke="#1d4ed8" stroke-width="3.2" marker-end="url(#p2)"/>';
  s += '<circle cx="' + G[0] + '" cy="' + G[1] + '" r="4" fill="#111"/>';
  s += '<text x="' + (Pend[0] - 22) + '" y="' + (Pend[1] + 4) + '" font-weight="700" font-size="16">P</text>';
  s += '<text x="' + (Px[0] - 30) + '" y="' + (Px[1] + 2) + '" fill="#c2410c" font-weight="700" font-size="16">P<tspan baseline-shift="sub" font-size="12">x</tspan></text>';
  s += '<text x="' + (Py[0] + 8) + '" y="' + (Py[1] + 16) + '" fill="#1d4ed8" font-weight="700" font-size="16">P<tspan baseline-shift="sub" font-size="12">y</tspan></text>';
  H['mat-nghieng'] = s + '</svg>';
})();


/* Bài 18: đồ thị lực ma sát trượt theo áp lực */
H['ms-N'] = plot({ x0: 0, x1: 10, dx: 2, y0: 0, y1: 3, dy: 0.5, xl: 'N (N)', yl: 'Fmst (N)',
  s: [{ pts: [[0, 0], [10, 2.5]], col: '#9a3412' }], dot: [[8, 2, '']] });

/* Bài 21: thước OA dài 50 cm quay quanh O, lực 4 N vuông góc tại A (kiểu Hình 21.2a SGK) */
(function () {
  const W = 420, Hh = 200, ox = 40, oy = 70, len = 320;
  let s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" xmlns="http://www.w3.org/2000/svg" ' + FONT + ' font-size="15"><defs>' + mui('q1', '#1d4ed8') + '</defs><rect width="100%" height="100%" fill="#fff"/>';
  s += '<rect x="' + ox + '" y="' + (oy - 9) + '" width="' + len + '" height="18" fill="#facc15" stroke="#a16207"/>';
  s += '<circle cx="' + (ox + 8) + '" cy="' + oy + '" r="5" fill="#111"/><text x="' + (ox - 2) + '" y="' + (oy + 32) + '" font-weight="700">O (trục quay)</text>';
  s += '<text x="' + (ox + len + 6) + '" y="' + (oy - 12) + '" font-weight="700">A</text>';
  s += '<line x1="' + (ox + 8) + '" y1="' + (oy - 26) + '" x2="' + (ox + len) + '" y2="' + (oy - 26) + '" stroke="#555"/><text x="' + (ox + len / 2) + '" y="' + (oy - 32) + '" text-anchor="middle">50 cm</text>';
  s += '<line x1="' + (ox + len - 4) + '" y1="' + oy + '" x2="' + (ox + len - 4) + '" y2="' + (oy + 100) + '" stroke="#1d4ed8" stroke-width="3.4" marker-end="url(#q1)"/>';
  s += '<text x="' + (ox + len + 4) + '" y="' + (oy + 96) + '" fill="#1d4ed8" font-weight="700">F = 4 N</text>';
  H['moment-thuoc'] = s + '</svg>';
})();

for (const k of Object.keys(H)) fs.writeFileSync(path.join(OUT, k + '.svg'), H[k]);
console.log('đã ghi ' + Object.keys(H).length + ' hình vào on-tap/hinh-k10-the/');
