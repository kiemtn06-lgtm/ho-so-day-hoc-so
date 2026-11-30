// Gắn chế độ "Mở theo dạng câu" vào phòng làm bài kiểu GK I (phong-lam-bai-10, phong-lam-bai-11).
// Chạy: node tools/phong_mo_theo_dang/va_mo_theo_dang.js <thư mục phòng> [--thu]
// Mỗi đoạn cần thay phải khớp đúng 1 lần; sai một đoạn thì không ghi gì.
'use strict';
const fs = require('fs');
const path = require('path');

const phong = process.argv[2], chiThu = process.argv.includes('--thu');
if (!phong) { console.error('Thiếu thư mục phòng'); process.exit(1); }
const fSv = path.join(phong, 'server.js'), fUi = path.join(phong, 'public', 'index.html');
/* Git trên Windows có thể để tệp xuống dòng kiểu CRLF: khớp trên LF, ghi lại đúng kiểu cũ */
const crlf = {};
const doc = f => { const t = fs.readFileSync(f, 'utf8'); crlf[f] = t.includes('\r\n'); return t.replace(/\r\n/g, '\n'); };
const ghi = (f, t) => fs.writeFileSync(f, crlf[f] ? t.replace(/\n/g, '\r\n') : t);
let sv = doc(fSv), ui = doc(fUi);
if (sv.includes("const VIEWS = ") || ui.includes('function viewDang(')) { console.log('PHONG DA CO che do mo theo dang, khong gan lai.'); process.exit(0); }

const loi = [];
function thay(src, cu, moi, ten) {
  const n = src.split(cu).length - 1;
  if (n !== 1) { loi.push(ten + ' (khop ' + n + ' lan)'); return src; }
  return src.replace(cu, () => moi);
}
const S = (cu, moi, ten) => { sv = thay(sv, cu, moi, 'server: ' + ten); };
const U = (cu, moi, ten) => { ui = thay(ui, cu, moi, 'trang: ' + ten); };

/* ================= máy chủ ================= */
S(`state.watch = state.watch !== false;
`, `state.watch = state.watch !== false;
// cách mở câu: 'nhom' = theo nhóm / kế hoạch (như cũ), 'dang' = theo dạng câu, rút ngẫu nhiên trong toàn phòng
const VIEWS = ['nhom', 'dang'];
state.view = VIEWS.includes(state.view) ? state.view : 'nhom';
// Dạng nào còn câu ngoài Đề tổng hợp (set 'mix') thì rút ngẫu nhiên KHÔNG đụng câu của Đề tổng hợp;
// dạng chỉ có trong bộ 'mix' (tự luận của phòng khối 10) thì rút trong bộ đó.
const CHI_MIX = new Set(['mc', 'tf', 'short', 'view'].filter(t => !CFG.questions.some(q => q.type === t && q.set !== 'mix')));
function xaoTron(a) { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
`, 'khai bao cach mo');

S(`  const sel = tail.filter(id => {
    const q = BYID[id];
    if (group === 'mix' && q.set !== 'mix') return false;`, `  const cand = tail.filter(id => {
    const q = BYID[id];
    if (group === 'tron' && q.set === 'mix' && !CHI_MIX.has(q.type)) return false;
    if (group === 'mix' && q.set !== 'mix') return false;`, 'doOpen loc cau');

S(`    if (type !== 'all' && q.type !== type) return false;
    return true;
  }).slice(0, n);
  if (!sel.length) return 0;`, `    if (type !== 'all' && q.type !== type) return false;
    return true;
  });
  const sel = (group === 'tron' ? xaoTron(cand) : cand).slice(0, n);   // 'tron': rút ngẫu nhiên
  if (!sel.length) return 0;`, 'doOpen rut');

S(`if (!(group === 'plan' || group === 'mix' || `, `if (!(group === 'plan' || group === 'tron' || group === 'mix' || `, 'nhom hop le');

S(`          if (b.watch !== undefined) state.watch = !!b.watch;
`, `          if (b.watch !== undefined) state.watch = !!b.watch;
          if (b.view !== undefined) state.view = VIEWS.includes(b.view) ? b.view : 'nhom';
`, 'cai dat view');

S(`mode: state.mode, watch: state.watch, joined: joined()`, `mode: state.mode, view: state.view, watch: state.watch, joined: joined()`, 'settingsOut');

S(`autoSeq: state.autoSeq, watch: state.watch }; QT.ensure(state, hist);`, `autoSeq: state.autoSeq, watch: state.watch, view: state.view }; QT.ensure(state, hist);`, 'lam lai tu dau');

/* ================= trang ================= */
U(`.seg2 button.on{background:var(--accent);color:var(--accent-ink)}
`, `.seg2 button.on{background:var(--accent);color:var(--accent-ink)}
.seg2.dang{flex-wrap:wrap;width:fit-content;max-width:100%}
`, 'css');

U(`function curSess(){var qs=Q(),`, `function curSess(){if(viewDang()&&rel())return 'Mở theo dạng câu · lộn xộn';var qs=Q(),`, 'ten buoi');

U(`function teacherView(){
`, `/* ---------- Mở theo dạng câu: mỗi dạng một tab, mỗi lần bấm phòng rút ngẫu nhiên các câu của dạng đang chọn ---------- */
function viewDang(){return !!(S.config&&S.config.settings&&S.config.settings.view==='dang');}
var DANG=[['mc','Trắc nghiệm'],['tf','Đúng sai'],['short','Trả lời ngắn'],['view','Tự luận (chỉ xem)']];
function dangTabs(qs){return DANG.filter(function(t){return qs.some(function(q){return q.type===t[0];});});}
function curDang(qs){var T=dangTabs(qs);if(T.some(function(t){return t[0]===S.dtab;}))return S.dtab;var r=rel();return r&&qs[r-1]?qs[r-1].type:(T[0]||DANG[0])[0];}
function tenDang(t){return (DANG.filter(function(x){return x[0]===t;})[0]||['',''])[1];}
/* dạng chỉ có trong bộ 'mix' thì rút trong bộ đó, còn lại để dành câu của Đề tổng hợp (khớp với máy chủ) */
function chiMix(qs,t){return !qs.some(function(q){return q.type===t&&q.set!=='mix';});}
function conNgauNhien(qs,r,t){var all=chiMix(qs,t);return qs.slice(r).filter(function(q){return q.type===t&&(all||q.set!=='mix');}).length;}
function viewSeg(){var d=viewDang();return '<div class="row" style="margin-top:10px;align-items:center"><span class="kv">Mở câu theo:</span><div class="seg2 dang" style="margin:0">'+
  '<button class="'+(d?'':'on')+'" data-act="view" data-v="nhom">Nhóm / kế hoạch</button><button class="'+(d?'on':'')+'" data-act="view" data-v="dang">Dạng câu · lộn xộn</button></div></div>';}
function dangPanel(qs,r){
  var cur=curDang(qs),deDanh=qs.some(function(q){return q.set==='mix'&&!chiMix(qs,q.type);});
  return '<div class="kv" style="margin:6px 0 10px">Đang mở theo <b>dạng câu</b>: mỗi lần bấm “ngẫu nhiên”, phòng rút trong toàn bộ phòng các câu thuộc tab đang chọn. Còn <b class="num">'+conNgauNhien(qs,r,cur)+'</b> câu '+tenDang(cur).toLowerCase()+' để rút.'+
    (deDanh?' Câu của Đề tổng hợp được để dành, không rút ngẫu nhiên.':'')+' Số câu giữ theo thứ tự đã mở, giống số học sinh thấy.</div>'+
    '<div class="seg2 dang">'+dangTabs(qs).map(function(t){var tot=0,op=0;qs.forEach(function(q,i){if(q.type===t[0]){tot++;if(i<r)op++;}});
      return '<button class="'+(t[0]===cur?'on':'')+'" data-act="dtab" data-t="'+t[0]+'">'+t[1]+' · '+op+'/'+tot+'</button>';}).join('')+'</div>';
}
function teacherView(){
`, 'ham ho tro');

U(`  var batch=isBatch();
  h+='<div class="card"><div class="row">'+
    '<button class="btn primary" data-act="openNext"'+(r>=N?' disabled':'')+'>Mở câu '+(r+1)+'</button>'+
    '<button class="btn" data-act="openSession"'+(r>=N?' disabled':'')+'>Mở hết buổi</button>'+
`, `  var batch=isBatch();
  var dang=viewDang(),dt=dang?curDang(qs):null,conR=dang?conNgauNhien(qs,r,dt):0,conS=dang?qs.slice(r).filter(function(x){return x.type===dt;}).length:0;
  h+='<div class="card"><div class="row">'+
    (dang?
      '<button class="btn primary" data-act="rand" data-n="1"'+(conR?'':' disabled')+'>Mở 1 câu ngẫu nhiên</button>'+
      '<button class="btn" data-act="rand" data-n="5"'+(conR?'':' disabled')+'>Mở 5 câu ngẫu nhiên</button>'+
      '<button class="btn" data-act="openSeq"'+(conS?'':' disabled')+'>Mở câu kế (theo thứ tự)</button>':
      '<button class="btn primary" data-act="openNext"'+(r>=N?' disabled':'')+'>Mở câu '+(r+1)+'</button>'+
      '<button class="btn" data-act="openSession"'+(r>=N?' disabled':'')+'>Mở hết buổi</button>')+
`, 'nut mo cau');

U(`(cfgSet().locked?' · đã khóa':'')+'</span></div></div>';
`, `(cfgSet().locked?' · đã khóa':'')+'</span></div>'+viewSeg()+'</div>';
`, 'chon cach mo');

U(`  if(!S.key)h+='<div class="note">Chưa có đáp án`, `  if(N&&dang)h+=dangPanel(qs,r);
  if(!S.key)h+='<div class="note">Chưa có đáp án`, 'the dang');
/* phòng có câu tự luận: theo dạng câu thì tự luận là một tab, không cần cặp nút riêng */
if (ui.includes(`var hasV=qs.some(isV),tt=`)) U(`var hasV=qs.some(isV),tt=`, `var hasV=!dang&&qs.some(isV),tt=`, 'an cap nut tu luan');

U(`  if(!r)return h+'<div class="card">Chưa mở câu nào. `, `  if(!r&&dang)return h+'<div class="card">Chưa mở câu nào. Chọn tab dạng câu rồi bấm “Mở 1 câu ngẫu nhiên” để học sinh bắt đầu.</div>';
  if(!r)return h+'<div class="card">Chưa mở câu nào. `, 'loi nhac chua mo');

U(`  var fq=S.focusQ!=null&&S.focusQ<r?S.focusQ:(k<r?k:r-1),q=qs[fq],kx=keyFor(q.id);
`, `  /* cols: các câu đã mở được xét ở bảng (theo dạng: chỉ câu của tab đang chọn) */
  var cols=[];for(var c0=0;c0<r;c0++)if(!dang||qs[c0].type===dt)cols.push(c0);
  if(!cols.length)return h+'<div class="card">Chưa mở câu nào ở tab này. Bấm “Mở 1 câu ngẫu nhiên”.</div>';
  var curC=cols.filter(function(i){return i>=k;})[0];if(curC==null)curC=cols[cols.length-1];
  var fq=S.focusQ!=null&&cols.indexOf(S.focusQ)>=0?S.focusQ:curC,q=qs[fq],kx=keyFor(q.id);
`, 'cau dang xem');

U(`  var cur=(k<r?k:r-1);
  h+='<div class="card"><div class="row" style="justify-content:space-between`, `  var cur=curC;
  h+='<div class="card"><div class="row" style="justify-content:space-between`, 'cau hien tai');

U(`  h+='<div class="card"><h2>Kết quả từng học sinh'+(k>0?' <small class="grp">(xếp theo '+k+' câu đã đóng)</small>':'')+`, `  /* theo dạng câu: điểm và thứ hạng trong bảng tính riêng trên các câu của tab đang chọn */
  var kd=k,rc=cols.filter(function(i){return !isV(qs[i]);}).length;
  if(dang){
    kd=cols.filter(function(i){return i<k&&!isV(qs[i]);}).length;
    ids.forEach(function(id){var a=S.responses[id].answers||{},s=0,l=0;
      cols.forEach(function(i){var x=qs[i];if(grade(x,a[x.id],keyFor(x.id))===true){l++;if(i<k)s++;}});sc[id]=s;lv[id]=l;});
    ids.sort(function(a,b){
      if(kd>0&&sc[a]!==sc[b])return sc[b]-sc[a];
      if(kd>0&&lv[a]!==lv[b])return lv[b]-lv[a];
      return String(S.responses[a].name).localeCompare(String(S.responses[b].name),'vi');});
    ids.forEach(function(id,i){rank[id]=(i>0&&sc[id]===sc[ids[i-1]])?rank[ids[i-1]]:i+1;});
  }
  h+='<div class="card"><h2>Kết quả từng học sinh'+(dang?' · '+tenDang(dt):'')+(kd>0?' <small class="grp">(xếp theo '+kd+' câu đã đóng)</small>':'')+`, 'tieu de bang');

U(`    qs.slice(0,r).map(function(x,i){return '<th><button`, `    cols.map(function(i){var x=qs[i];return '<th><button`, 'dau cot');

U(`    h+='<tr'+(k>0&&rank[id]<=3&&sc[id]>0?' class="hl"':'')+'><td>'+(k>0?'<span class="rk r'+(rank[id]<=3&&sc[id]>0?rank[id]:0)+'">'+rank[id]+'</span>':'')+esc(R.name)`, `    h+='<tr'+(kd>0&&rank[id]<=3&&sc[id]>0?' class="hl"':'')+'><td>'+(kd>0?'<span class="rk r'+(rank[id]<=3&&sc[id]>0?rank[id]:0)+'">'+rank[id]+'</span>':'')+esc(R.name)`, 'dong hoc sinh');

U(`    qs.slice(0,r).forEach(function(x,i){
      var v=a[x.id],g=grade(x,v,keyFor(x.id));`, `    cols.forEach(function(i){var x=qs[i];
      var v=a[x.id],g=grade(x,v,keyFor(x.id));`, 'o ket qua');

/* khối 10 đếm bằng cnt(r) (bỏ câu chỉ xem), khối 11 đếm bằng r */
const TONG = ui.includes(`t+'/'+cnt(r)+'</td>`) ? ['cnt(r)', 'cnt(r)'] : ['r', 'r'];
const dongTong = (hien, dem) => `    h+='<td class="num">'+t+'/'+${hien}+'</td><td class="num">'+(${dem}?pct(t,${dem}):'—')+'%</td><td class="num"><b>'+sc10(t,${dem})+'</b></td></tr>';`;
U(dongTong(TONG[0], TONG[1]), dongTong('rc', 'rc'), 'tong diem');

U(`<td colspan="'+(r+4)+'"`, `<td colspan="'+(cols.length+4)+'"`, 'colspan');

U(`<td>% đúng</td>'+qs.slice(0,r).map(function(x,i){`, `<td>% đúng</td>'+cols.map(function(i){`, 'chan bang');

U(`Điểm /10 = số câu đúng ÷ số câu đã mở × 10.</div></div>';`, `Điểm /10 = số câu đúng ÷ số câu đã mở × 10.'+(dang?' Bảng này chỉ tính các câu của tab đang chọn; tổng kết và tệp .csv tính mọi câu.':'')+'</div></div>';`, 'ghi chu bang');

U(`  else if(a==='snd'){`, `  else if(a==='view'){S.dtab=null;S.focusQ=null;ctl('settings',{view:d.v==='dang'?'dang':'nhom'});}
  else if(a==='dtab'){S.dtab=d.t;S.focusQ=null;render();}
  else if(a==='rand'){S.dtab=curDang(Q());S.focusQ=null;ctl('open',{group:'tron',type:S.dtab,n:+d.n||1});}
  else if(a==='openSeq'){S.dtab=curDang(Q());S.focusQ=null;ctl('open',{group:'plan',type:S.dtab,n:1});}
  else if(a==='snd'){`, 'xu li nut');

if (loi.length) { console.log('KHONG KHOP:\n  ' + loi.join('\n  ')); process.exit(1); }
if (chiThu) { console.log('Khop tat ca (chi thu, chua ghi).'); process.exit(0); }

const mucHD = `
## Mở theo dạng câu (01/12/2026)
- Trang giáo viên, dòng **Mở câu theo**: **Nhóm / kế hoạch** (như trước, mặc định) hoặc **Dạng câu · lộn xộn**. Phòng nhớ lựa chọn, kể cả sau khi **Làm lại từ đầu**.
- Ở chế độ dạng câu có mỗi dạng một tab (Trắc nghiệm, Đúng sai, Trả lời ngắn, và Tự luận nếu phòng có). Chọn tab rồi bấm **Mở 1 câu ngẫu nhiên**, **Mở 5 câu ngẫu nhiên** hoặc **Mở câu kế (theo thứ tự)**.
- Rút ngẫu nhiên trong toàn phòng, chỉ lấy câu chưa mở. Dạng nào còn câu ngoài Đề tổng hợp thì câu của Đề tổng hợp được để dành.
- Bảng kết quả hiện theo tab đang chọn, điểm và thứ hạng tính riêng cho tab đó. Số câu giữ theo thứ tự đã mở, giống số học sinh thấy. Tổng kết và tệp .csv vẫn tính mọi câu.
- Trang học sinh không đổi: giáo viên mở câu nào thì học sinh làm câu đó.
- Mã vá: \`tools/phong_mo_theo_dang/va_mo_theo_dang.js\` trong hồ sơ dạy học số.
`;
ghi(fSv, sv);
ghi(fUi, ui);
const fHd = path.join(phong, 'HUONG_DAN.md');
if (fs.existsSync(fHd)) ghi(fHd, doc(fHd).replace(/\s*$/, '\n') + mucHD);
console.log('DA GAN che do mo theo dang.');
