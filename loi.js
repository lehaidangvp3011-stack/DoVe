// loi.js - phan loi tien ich DO VE (khong dung giao dien): doc so lieu do, DXF, VN-2000, hinh hoc, bat diem.
// Quy uoc trong ma: e = Dong (Y tren so do), n = Bac (X tren so do), z = do cao.
'use strict';
const Loi = (() => {
  const so = s => { const v = parseFloat(String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : NaN; };
  const laSo = s => /^[+-]?\d+([.,]\d+)?([eE][+-]?\d+)?$/.test(String(s).trim());
  const kc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const laBac = v => v >= 900000 && v <= 2700000, laDong = v => v >= 100000 && v < 900000;

  // ---------- doc so lieu do: "1,2357292.90,438396.44,5.17,RT" | cach nhau dau cach / tab / ; | dau thap phan , hoac .
  function tachDong(l) {
    l = l.replace(/\uFEFF/g, '').trim();
    if (!l) return [];
    if (/[;\t]/.test(l)) return l.split(/[;\t]/).map(s => s.trim());
    if (l.includes(',')) {
      const c = l.split(/\s+/);
      if (!l.includes('.') && c.filter(s => /^-?\d+,\d+$/.test(s)).length >= 2) return c;   // "1 2357292,90 438396,44"
      return l.split(',').map(s => s.trim());
    }
    return l.split(/\s+/);
  }
  // tt: 'auto' | 'PXYZ' (so diem, X Bac, Y Dong) | 'PYXZ' | 'XYZ' | 'YXZ'
  function docDiem(van, tt = 'auto', ktt = 107) {
    const kq = [], bo = []; let tuTang = 0;
    const dong = van.split(/\r\n|\r|\n/).map(tachDong).filter(c => c.length && c.some(x => x !== ''));
    // toa do gia dinh (khong phai VN-2000) va 3 cot so: cot dau tang deu 1 -> la so diem
    let cotDauLaSo = false;
    { const t = dong.filter(c => c.length >= 3 && laSo(c[0]) && laSo(c[1]) && laSo(c[2])); if (t.length) cotDauLaSo = t.every(c => /^\d{1,6}$/.test(c[0])) && (t.length === 1 ? t[0].length > 3 && laSo(t[0][3]) : t.slice(1).every((c, i) => +c[0] > +t[i][0])); }
    for (const c of dong) {
      let d = null;
      const thu = (i, nTruoc, coTen) => {
        if (i + 1 >= c.length || !laSo(c[i]) || !laSo(c[i + 1])) return null;
        let a = so(c[i]), b = so(c[i + 1]); let n = nTruoc ? a : b, e = nTruoc ? b : a, j = i + 2, z = null;
        if (j < c.length && (laSo(c[j]) || c[j] === '')) { z = c[j] === '' ? null : so(c[j]); j++; }
        return { so: coTen ? c.slice(0, i).join(' ').trim() : '', n, e, z, ma: c.slice(j).filter(x => x !== '').join(' ') };
      };
      if (tt === 'auto') {
        for (let i = 0; i + 1 < c.length && !d; i++) if (laSo(c[i]) && laSo(c[i + 1])) {
          const a = so(c[i]), b = so(c[i + 1]);
          if (Math.abs(a) < 200 && Math.abs(b) < 200 && /[.,]\d{4,}/.test(c[i]) && /[.,]\d{4,}/.test(c[i + 1]) && (trongVn(a, b) || trongVn(b, a))) { d = thu(i, trongVn(a, b), i > 0); const q = vn2000(d.n, d.e, ktt); d.e = q.e; d.n = q.n; d.gg = true; } else if (laBac(a) && laDong(b)) d = thu(i, true, i > 0); else if (laDong(a) && laBac(b)) d = thu(i, false, i > 0);
        }
        if (!d) d = (!laSo(c[0]) || cotDauLaSo) ? thu(1, true, true) : thu(0, true, false);
      } else d = tt[0] === 'P' ? thu(1, tt[1] === 'X', true) : thu(0, tt[0] === 'X', false);
      if (!d || !isFinite(d.e) || !isFinite(d.n)) { bo.push(c.join(' ')); continue; }
      if (!d.so) d.so = String(++tuTang);
      kq.push(d);
    }
    return { diem: kq, bo };
  }

  // ---------- mau ACI (mau CAD 1..255) -> RGB
  const GOC = { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [255, 255, 255], 8: [128, 128, 128], 9: [192, 192, 192], 250: [51, 51, 51], 251: [80, 80, 80], 252: [105, 105, 105], 253: [130, 130, 130], 254: [190, 190, 190], 255: [255, 255, 255] };
  function aci(i) {
    if (GOC[i]) return GOC[i]; if (i < 10 || i > 249) return GOC[7];
    const h = Math.floor((i - 10) / 10) * 15, v = [1, .65, .5, .3, .15][(i % 10) >> 1], s = i % 2 ? .5 : 1, k = h / 60, x = 1 - Math.abs(k % 2 - 1);
    const m = [[1, x, 0], [x, 1, 0], [0, 1, x], [0, x, 1], [x, 0, 1], [1, 0, x]][Math.floor(k) % 6];
    return m.map(q => Math.round(255 * v * (1 - s + s * q)));
  }
  function aciGan(r, g, b) { let t = 1e9, k = 7; for (let i = 1; i < 250; i++) { const c = aci(i), d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < t) { t = d; k = i; } } return k; }

  // ---------- chu TCVN3 (.VnTime…) -> Unicode
  const T3 = '\u00b8\u00b5\u00b6\u00b7\u00b9\u00a8\u00be\u00bb\u00bc\u00bd\u00c6\u00a9\u00ca\u00c7\u00c8\u00c9\u00cb\u00ae\u00d0\u00cc\u00ce\u00cf\u00d1\u00aa\u00d5\u00d2\u00d3\u00d4\u00d6\u00dd\u00d7\u00d8\u00dc\u00de\u00e3\u00df\u00e1\u00e2\u00e4\u00ab\u00e8\u00e5\u00e6\u00e7\u00e9\u00ac\u00ed\u00ea\u00eb\u00ec\u00ee\u00f3\u00ef\u00f1\u00f2\u00f4\u00ad\u00f8\u00f5\u00f6\u00f7\u00f9\u00fd\u00fa\u00fb\u00fc\u00fe\u00a1\u00a2\u00a7\u00a3\u00a4\u00a5\u00a6';
  const TU = 'áàảãạăắằẳẵặâấầẩẫậđéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵĂÂĐÊÔƠƯ';
  const tcvn3 = s => [...s].map(c => { const i = T3.indexOf(c); return i < 0 ? c : TU[i]; }).join('');
  function giaiMa(buf) { const b = new Uint8Array(buf); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (_) { return new TextDecoder('windows-1252').decode(b); } }

  // ---------- doc DXF -> { lop: {ten: {mau, hien}}, ds: [ {k,...} ] }
  function cungTron(cx, cy, r, a1, a2) { while (a2 <= a1) a2 += 2 * Math.PI; const m = Math.max(4, Math.ceil((a2 - a1) / (Math.PI / 24))), d = []; for (let i = 0; i <= m; i++) { const a = a1 + (a2 - a1) * i / m; d.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return d; }
  function phinh(p, q, b) {   // doan cong bulge cua LWPOLYLINE
    if (!b) return [q]; const l = kc(p, q); if (l < 1e-9) return [q];
    const r = l * (1 + b * b) / (4 * b), gm = Math.atan2(q[1] - p[1], q[0] - p[0]), t = 2 * Math.atan(b), cx = p[0] + r * Math.cos(gm + Math.PI / 2 - t), cy = p[1] + r * Math.sin(gm + Math.PI / 2 - t);
    const a1 = Math.atan2(p[1] - cy, p[0] - cx), n = Math.max(2, Math.ceil(Math.abs(4 * Math.atan(b)) / (Math.PI / 24))), d = [];
    for (let i = 1; i < n; i++) { const a = a1 + 4 * Math.atan(b) * i / n; d.push([cx + Math.abs(r) * Math.cos(a), cy + Math.abs(r) * Math.sin(a)]); } d.push(q); return d;
  }
  function chuDxf(s, font) {
    const ma = /^\.?vn/i.test(font || '') || /\\f\.?vn/i.test(s);
    s = s.replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/%%c/gi, 'Ø').replace(/%%d/gi, '°').replace(/%%p/gi, '±').replace(/%%[uo]/gi, '');
    return ma ? tcvn3(s) : s;
  }
  const bodMtext = s => s.replace(/\\P/g, ' ').replace(/\\S([^;]*);/g, (_, a) => a.replace(/[#^]/g, '/')).replace(/\\[ACFHQTWfp][^;]*;/g, '').replace(/\\[LlOoKk]/g, '').replace(/[{}]/g, '').replace(/\\~/g, ' ').replace(/\\\\/g, '\\').trim();
  function docDxf(van) {
    if (/^AutoCAD Binary DXF/.test(van)) throw new Error('DXF nhị phân – hãy lưu lại dạng DXF ASCII.');
    const L = van.split(/\r\n|\r|\n/), cap = []; for (let i = 0; i + 1 < L.length; i += 2) cap.push([parseInt(L[i], 10), L[i + 1]]);
    const lop = {}, kieu = {}, khoi = {}, ds = []; let i = 0, phan = '';
    const thucThe = () => { const t = cap[i][1].trim(), g = []; i++; while (i < cap.length && cap[i][0] !== 0) g.push(cap[i++]); return { t, g, s: m => { const q = g.find(x => x[0] === m); return q ? q[1] : undefined; }, v: (m, d = 0) => { const q = g.find(x => x[0] === m); const r = q ? parseFloat(q[1]) : NaN; return isFinite(r) ? r : d; } }; };
    const doi = (x, ra) => {
      const lv = (x.s(8) || '0').trim(), m62 = Math.abs(x.v(62, 256)), mau = m62 > 0 && m62 < 256 ? m62 : undefined, them = o => { o.lv = lv; if (mau) o.mau = mau; ra.push(o); };
      switch (x.t) {
        case 'LINE': them({ k: 'L', d: [[x.v(10), x.v(20)], [x.v(11), x.v(21)]] }); break;
        case 'POINT': them({ k: 'P', e: x.v(10), n: x.v(20), z: x.v(30) || null, so: '', ma: '' }); break;
        case 'CIRCLE': them({ k: 'C', e: x.v(10), n: x.v(20), r: x.v(40) }); break;
        case 'ARC': them({ k: 'L', d: cungTron(x.v(10), x.v(20), x.v(40), x.v(50) * Math.PI / 180, x.v(51) * Math.PI / 180) }); break;
        case 'ELLIPSE': { const a = Math.hypot(x.v(11), x.v(21)), g = Math.atan2(x.v(21), x.v(11)), b = a * x.v(40, 1), t1 = x.v(41), t2 = x.v(42, 2 * Math.PI), d = []; for (let j = 0; j <= 48; j++) { const t = t1 + (t2 - t1) * j / 48, u = a * Math.cos(t), w = b * Math.sin(t); d.push([x.v(10) + u * Math.cos(g) - w * Math.sin(g), x.v(20) + u * Math.sin(g) + w * Math.cos(g)]); } them({ k: 'L', d }); break; }
        case 'SPLINE': { const fit = x.g.some(q => q[0] === 11), a = fit ? 11 : 10, d = []; for (const q of x.g) { if (q[0] === a) d.push([parseFloat(q[1]), 0]); else if (q[0] === a + 10 && d.length) d[d.length - 1][1] = parseFloat(q[1]); } if (d.length > 1) them({ k: 'L', d }); break; }
        case 'LWPOLYLINE': {
          const p = []; for (const q of x.g) { if (q[0] === 10) p.push([parseFloat(q[1]), 0, 0]); else if (q[0] === 20 && p.length) p[p.length - 1][1] = parseFloat(q[1]); else if (q[0] === 42 && p.length) p[p.length - 1][2] = parseFloat(q[1]); }
          duong(p, (x.v(70) & 1) === 1, them); break;
        }
        case 'TEXT': { const c = chuDxf(x.s(1) || '', kieu[(x.s(7) || '').trim()]).trim(); if (c) { const gi = x.g.some(q => q[0] === 11) ? x.v(72) : 0, g = x.v(50) * Math.PI / 180, h = x.v(40, 1); const e = x.v(10), n = x.v(20); them({ k: 'T', e, n, s: c, h, g, gi }); } break; }
        case 'MTEXT': {
          let s = ''; for (const q of x.g) if (q[0] === 3) s += q[1]; s += x.s(1) || ''; const tho = chuDxf(s, kieu[(x.s(7) || '').trim()]), dong = tho.split(/\\P/).map(bodMtext); if (dong.length >= 11 && /^(level\s*)?53\b/i.test(lv)) { const o = dong.slice(0, 16); while (o.length < 16) o.push('a'); them({ k: 'N', e: x.v(10), n: x.v(20), h: x.v(40, .3), o: o.map(q => q || 'a') }); break; } const c = bodMtext(tho); if (!c) break;
          let g = x.v(50) * Math.PI / 180; if (x.g.some(q => q[0] === 11)) g = Math.atan2(x.v(21), x.v(11)); const h = x.v(40, 1), at = x.v(71, 1), w = c.length * h * .8 * ((at - 1) % 3) / 2, v = at <= 3 ? h : at <= 6 ? h / 2 : 0;
          them({ k: 'T', e: x.v(10) - w * Math.cos(g) + v * Math.sin(g), n: x.v(20) - w * Math.sin(g) - v * Math.cos(g), s: c, h, g }); break;
        }
        case 'INSERT': {
          const b = khoi[(x.s(2) || '').trim().toUpperCase()]; if (!b || x.sau > 6) break; const sx = x.v(41, 1), sy = x.v(42, 1), g = x.v(50) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g);
          const f = (e, n) => { const u = (e - b.e) * sx, w = (n - b.n) * sy; return [x.v(10) + u * c - w * s, x.v(20) + u * s + w * c]; };
          for (const o of b.ds) { const q = Object.assign({}, o); if (q.lv === '0') q.lv = lv; if (q.d) q.d = q.d.map(p => f(p[0], p[1])); else { const r = f(q.e, q.n); q.e = r[0]; q.n = r[1]; if (q.r) q.r *= Math.abs(sx); if (q.h) { q.h *= Math.abs(sy); q.g += g; } } ra.push(q); } break;
        }
      }
    };
    function duong(p, kin, them) {
      if (p.length < 2) return; const d = [[p[0][0], p[0][1]]]; for (let j = 0; j + 1 < p.length; j++) d.push(...phinh(p[j], [p[j + 1][0], p[j + 1][1]], p[j][2]));
      if (kin && p[p.length - 1][2]) { d.push(...phinh(p[p.length - 1], [p[0][0], p[0][1]], p[p.length - 1][2])); d.pop(); }
      if (d.length > 3 && kc(d[0], d[d.length - 1]) < 1e-6) { d.pop(); kin = true; } them({ k: 'L', d, kin: !!kin && d.length > 2 });
    }
    const docDay = (ra, het) => {
      while (i < cap.length && !het.includes(cap[i][1].trim())) {
        if (cap[i][0] !== 0) { i++; continue; } const x = thucThe();
        if (x.t === 'POLYLINE') { const p = []; while (i < cap.length && cap[i][1].trim() === 'VERTEX') { const v = thucThe(); if (!(v.v(70) & 16)) p.push([v.v(10), v.v(20), v.v(42)]); } if (i < cap.length && cap[i][1].trim() === 'SEQEND') thucThe(); const lv = (x.s(8) || '0').trim(), m = Math.abs(x.v(62, 256)); duong(p, (x.v(70) & 1) === 1, o => { o.lv = lv; if (m > 0 && m < 256) o.mau = m; ra.push(o); }); } else doi(x, ra);
      }
    };
    while (i < cap.length) {
      const [m, v] = cap[i];
      if (m === 0 && v.trim() === 'SECTION') { phan = (cap[i + 1] || [0, ''])[1].trim(); i += 2; continue; }
      if (m === 0 && v.trim() === 'ENDSEC') { phan = ''; i++; continue; }
      if (phan === 'TABLES' && m === 0) { const x = thucThe(); if (x.t === 'LAYER') { const c = x.v(62, 7); lop[(x.s(2) || '').trim()] = { mau: Math.abs(c) || 7, hien: c >= 0 && !(x.v(70) & 1) }; } else if (x.t === 'STYLE') kieu[(x.s(2) || '').trim()] = (x.s(3) || x.s(2) || '').trim(); continue; }
      if (phan === 'BLOCKS' && m === 0 && v.trim() === 'BLOCK') { const x = thucThe(), b = { e: x.v(10), n: x.v(20), ds: [] }; docDay(b.ds, ['ENDBLK', 'ENDSEC']); khoi[(x.s(2) || '').trim().toUpperCase()] = b; continue; }
      if (phan === 'ENTITIES' && m === 0) { docDay(ds, ['ENDSEC']); continue; }
      i++;
    }
    return { lop, ds: ds.filter(o => o.d ? o.d.every(p => isFinite(p[0]) && isFinite(p[1])) : isFinite(o.e) && isFinite(o.n)) };
  }

  // ---------- ghi DXF AutoCAD 2000 (AC1015), chu Viet = \U+XXXX; MicroStation V8i va AutoCAD deu mo duoc
  function ghiDxf(lv, ds, tuy = {}) {
    const o = [], g = (m, v) => o.push(m, v); let tay = 0x100; const h = () => (tay++).toString(16).toUpperCase(), f = v => (Math.round(v * 1e4) / 1e4).toFixed(4);
    const ma = s => String(s).replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]/g, c => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
    const cao = tuy.cao || 1, phu = { so: 'SO DIEM', ma: 'CODE', z: 'DO CAO' }, ten = new Map(); const L = s => { const t = ma(String(s || '0').replace(/[<>\/\\":;?*|=`,]/g, '_')) || '0'; return t; };
    for (const l of lv) ten.set(L(l.ten), l.mau || 7); for (const x of ds) if (!ten.has(L(x.lv))) ten.set(L(x.lv), 7);
    if (ds.some(x => x.k === 'P')) { if (!ten.has(phu.so)) ten.set(phu.so, 7); if (!ten.has(phu.ma)) ten.set(phu.ma, 3); if (!ten.has(phu.z)) ten.set(phu.z, 4); } if (!ten.has('0')) ten.set('0', 7);
    let b = hop(ds) || [0, 0, 1, 1];
    g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1015'); g(9, '$DWGCODEPAGE'); g(3, 'ANSI_1252'); g(9, '$INSUNITS'); g(70, 6); g(9, '$EXTMIN'); g(10, f(b[0])); g(20, f(b[1])); g(30, '0.0'); g(9, '$EXTMAX'); g(10, f(b[2])); g(20, f(b[3])); g(30, '0.0'); g(9, '$HANDSEED'); g(5, 'FFFFF'); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'TABLES'); let chu;
    const bang = (t, n, w) => { chu = h(); g(0, 'TABLE'); g(2, t); g(5, chu); g(330, 0); g(100, 'AcDbSymbolTable'); g(70, n); w(); g(0, 'ENDTAB'); };
    const dg = (t, lp) => { const k = h(); g(0, t); g(t === 'DIMSTYLE' ? 105 : 5, k); g(330, chu); g(100, 'AcDbSymbolTableRecord'); g(100, lp); return k; };
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, vh = Math.max(b[3] - b[1], (b[2] - b[0]) / 1.5, 5) * 1.1;
    bang('VPORT', 1, () => { dg('VPORT', 'AcDbViewportTableRecord'); [[2, '*Active'], [70, 0], [10, '0.0'], [20, '0.0'], [11, '1.0'], [21, '1.0'], [12, f(cx)], [22, f(cy)], [13, '0.0'], [23, '0.0'], [14, '10.0'], [24, '10.0'], [15, '10.0'], [25, '10.0'], [16, '0.0'], [26, '0.0'], [36, '1.0'], [17, '0.0'], [27, '0.0'], [37, '0.0'], [40, f(vh)], [41, '1.5'], [42, '50.0'], [43, '0.0'], [44, '0.0'], [50, '0.0'], [51, '0.0'], [71, 0], [72, 100], [73, 1], [74, 3], [75, 0], [76, 0], [77, 0], [78, 0]].forEach(q => g(q[0], q[1])); });
    bang('LTYPE', 3, () => { for (const n of ['ByBlock', 'ByLayer', 'Continuous']) { dg('LTYPE', 'AcDbLinetypeTableRecord'); g(2, n); g(70, 0); g(3, ''); g(72, 65); g(73, 0); g(40, '0.0'); } });
    bang('LAYER', ten.size, () => { for (const [n, m] of ten) { dg('LAYER', 'AcDbLayerTableRecord'); g(2, n); g(70, 0); g(62, m); g(6, 'Continuous'); g(370, -3); g(390, 'F'); } });
    bang('STYLE', 1, () => { dg('STYLE', 'AcDbTextStyleTableRecord'); g(2, 'Standard'); g(70, 0); g(40, '0.0'); g(41, '1.0'); g(50, '0.0'); g(71, 0); g(42, '1.0'); g(3, 'arial.ttf'); g(4, ''); });
    bang('VIEW', 0, () => { }); bang('UCS', 0, () => { }); bang('APPID', 1, () => { dg('APPID', 'AcDbRegAppTableRecord'); g(2, 'ACAD'); g(70, 0); });
    chu = h(); g(0, 'TABLE'); g(2, 'DIMSTYLE'); g(5, chu); g(330, 0); g(100, 'AcDbSymbolTable'); g(70, 1); g(100, 'AcDbDimStyleTable'); dg('DIMSTYLE', 'AcDbDimStyleTableRecord'); g(2, 'Standard'); g(70, 0); g(0, 'ENDTAB');
    let ms, ps; bang('BLOCK_RECORD', 2, () => { ms = dg('BLOCK_RECORD', 'AcDbBlockTableRecord'); g(2, '*Model_Space'); ps = dg('BLOCK_RECORD', 'AcDbBlockTableRecord'); g(2, '*Paper_Space'); }); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'BLOCKS'); for (const [n, r] of [['*Model_Space', ms], ['*Paper_Space', ps]]) { g(0, 'BLOCK'); g(5, h()); g(330, r); g(100, 'AcDbEntity'); if (r === ps) g(67, 1); g(8, 0); g(100, 'AcDbBlockBegin'); g(2, n); g(70, 0); g(10, '0.0'); g(20, '0.0'); g(30, '0.0'); g(3, n); g(1, ''); g(0, 'ENDBLK'); g(5, h()); g(330, r); g(100, 'AcDbEntity'); if (r === ps) g(67, 1); g(8, 0); g(100, 'AcDbBlockEnd'); } g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'ENTITIES');
    const dau = (t, l, m) => { g(0, t); g(5, h()); g(330, ms); g(100, 'AcDbEntity'); g(8, l); if (m) g(62, m); };
    const chuV = (l, e, n, z, c, s, gc, m) => { if (s === '' || s == null) return; dau('TEXT', l, m); g(100, 'AcDbText'); g(10, f(e)); g(20, f(n)); g(30, f(z || 0)); g(40, f(c)); g(1, ma(s)); if (gc) g(50, f(gc * 180 / Math.PI)); g(100, 'AcDbText'); };
    for (const x of ds) {
      const l = L(x.lv);
      if (x.k === 'P') { dau('POINT', l, x.mau); g(100, 'AcDbPoint'); g(10, f(x.e)); g(20, f(x.n)); g(30, f(x.z || 0)); const d = cao * .35; chuV(phu.so, x.e + d, x.n + d, 0, cao, x.so); chuV(phu.ma, x.e + d, x.n - d - cao, 0, cao * .8, x.ma); if (x.z != null) chuV(phu.z, x.e + d, x.n - d - cao * 2.1, 0, cao * .8, x.z.toFixed(2)); }
      else if (x.k === 'L') { if (x.d.length < 2) continue; if (x.d.length === 2 && !x.kin) { dau('LINE', l, x.mau); g(100, 'AcDbLine'); g(10, f(x.d[0][0])); g(20, f(x.d[0][1])); g(30, f(x.d[0][2] || 0)); g(11, f(x.d[1][0])); g(21, f(x.d[1][1])); g(31, f(x.d[1][2] || 0)); } else { dau('LWPOLYLINE', l, x.mau); g(100, 'AcDbPolyline'); g(90, x.d.length); g(70, x.kin ? 1 : 0); for (const p of x.d) { g(10, f(p[0])); g(20, f(p[1])); } } }
      else if (x.k === 'C') { dau('CIRCLE', l, x.mau); g(100, 'AcDbCircle'); g(10, f(x.e)); g(20, f(x.n)); g(30, '0.0'); g(40, f(x.r)); }
      else if (x.k === 'T') chuV(l, x.e, x.n, 0, x.h, x.s, x.g, x.mau);
      else if (x.k === 'N') { const t = x.o.map(q => ma(String(q || 'a').replace(/[\\{}]/g, ' '))).join('\\P'); dau('MTEXT', l, x.mau); g(100, 'AcDbMText'); g(10, f(x.e)); g(20, f(x.n)); g(30, '0.0'); g(40, f(x.h || .3)); g(41, '0.0'); g(71, 5); g(72, 1); for (let i = 0; i < t.length; i += 240) g(i + 240 < t.length ? 3 : 1, t.slice(i, i + 240)); g(7, 'Standard'); }
    }
    g(0, 'ENDSEC');
    // MicroStation V8i (RealDWG) bat buoc moi level co ma 390 tro toi kieu in -> phai co phan OBJECTS nay, thieu la "Unable to open design file"
    [[0, 'SECTION'], [2, 'OBJECTS'], [0, 'DICTIONARY'], [5, 'C'], [330, 0], [100, 'AcDbDictionary'], [281, 1], [3, 'ACAD_GROUP'], [350, 'D'], [3, 'ACAD_PLOTSTYLENAME'], [350, 'E'], [0, 'DICTIONARY'], [5, 'D'], [330, 'C'], [100, 'AcDbDictionary'], [281, 1], [0, 'ACDBDICTIONARYWDFLT'], [5, 'E'], [330, 'C'], [100, 'AcDbDictionary'], [281, 1], [3, 'Normal'], [350, 'F'], [100, 'AcDbDictionaryWithDefault'], [340, 'F'], [0, 'ACDBPLACEHOLDER'], [5, 'F'], [330, 'E'], [0, 'ENDSEC'], [0, 'EOF']].forEach(q => g(q[0], q[1]));
    let kq = ''; for (let j = 0; j < o.length; j += 2) kq += String(o[j]).padStart(3) + '\r\n' + o[j + 1] + '\r\n'; return kq;
  }
  // txt: thu tu 'PXYZC' (X = Bac) | 'PYXZC'
  function ghiTxt(ds, thuTu = 'PXYZC', cach = ',') {
    const v = x => ({ P: x.so, X: x.n.toFixed(3), Y: x.e.toFixed(3), Z: x.z == null ? (cach === ' ' ? '0.000' : '') : x.z.toFixed(3), C: cach === ' ' ? String(x.ma || '').trim() : String(x.ma || '').replace(/[,;\t]/g, ' ') });
    return ds.filter(x => x.k === 'P').map(x => { const q = v(x); return [...thuTu].map(c => q[c]).join(cach).replace(/\s+$/, ''); }).join('\r\n') + '\r\n';
  }

  // ---------- hinh hoc
  function hop1(x) { if (x.k === 'L') { let a = 1e99, b = 1e99, c = -1e99, d = -1e99; for (const p of x.d) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; } if (x.k === 'C') return [x.e - x.r, x.n - x.r, x.e + x.r, x.n + x.r]; if (x.k === 'T') { const w = x.s.length * x.h * .85, c = Math.cos(x.g || 0), s = Math.sin(x.g || 0), q = [[0, 0], [w, 0], [w, x.h], [0, x.h]].map(p => [x.e + p[0] * c - p[1] * s, x.n + p[0] * s + p[1] * c]); return [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))]; } return [x.e, x.n, x.e, x.n]; }
  function hop(ds) { let r = null; for (const x of ds) { const b = hop1(x); if (!isFinite(b[0])) continue; r = r ? [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])] : b.slice(); } return r; }
  const dienTich = d => { let s = 0; for (let i = 0; i < d.length; i++) { const p = d[i], q = d[(i + 1) % d.length]; s += (p[0] - d[0][0]) * (q[1] - d[0][1]) - (q[0] - d[0][0]) * (p[1] - d[0][1]); } return Math.abs(s / 2); };
  const dai = (d, kin) => { let s = 0; for (let i = 0; i + 1 < d.length; i++) s += kc(d[i], d[i + 1]); return kin && d.length > 2 ? s + kc(d[d.length - 1], d[0]) : s; };
  const doan = x => { const r = []; for (let i = 0; i + 1 < x.d.length; i++) r.push([x.d[i], x.d[i + 1]]); if (x.kin && x.d.length > 2) r.push([x.d[x.d.length - 1], x.d[0]]); return r; };
  const chieu = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; return l < 1e-18 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; };
  const tai = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const kcDoan = (p, a, b) => kc(p, tai(a, b, Math.max(0, Math.min(1, chieu(p, a, b)))));
  function giao(a, b, c, d) { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], m = x1 * y2 - x2 * y1; if (Math.abs(m) < 1e-12) return null; const t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / m, u = ((c[0] - a[0]) * y1 - (c[1] - a[1]) * x1) / m; return t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? tai(a, b, t) : null; }
  // phuong vi (do, tinh tu Bac theo chieu kim dong ho)
  const phuongVi = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360;
  const dms = v => { let s = Math.round(v * 3600) % 1296000; return Math.floor(s / 3600) + '°' + String(Math.floor(s / 60) % 60).padStart(2, '0') + "'" + String(s % 60).padStart(2, '0') + '"'; };
  // "45.3015" = 45°30'15" (kieu may toan dac) | "45 30 15" | "45°30'15" | co chu d cuoi = do thap phan
  function docGoc(s) { s = String(s).trim().replace(',', '.'); if (/d$/i.test(s)) return parseFloat(s); const c = s.split(/[^\d.+-]+/).filter(x => x !== ''); if (c.length > 1) return (+c[0]) + (+c[1]) / 60 + (+(c[2] || 0)) / 3600; const m = /^(-?)(\d+)(?:\.(\d{1,2})(\d{0,2})(\d*))?$/.exec(c[0] || ''); if (!m) return NaN; const p = +((m[3] || '0').padEnd(2, '0')), g = +((m[4] || '0').padEnd(2, '0') + (m[5] ? '.' + m[5] : '')); if (p >= 60 || g >= 60) return NaN; return (m[1] ? -1 : 1) * (+m[2] + p / 60 + g / 3600); }
  // giao hoi 2 canh: ben trai / phai cua huong A -> B
  function giaoHoi(a, b, ra, rb) { const d = kc(a, b); if (d < 1e-6 || d > ra + rb + 1e-9 || d < Math.abs(ra - rb) - 1e-9) return null; const t = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - t * t)), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; return { trai: [a[0] + ux * t - uy * h, a[1] + uy * t + ux * h], phai: [a[0] + ux * t + uy * h, a[1] + uy * t - ux * h] }; }

  // ---------- bat diem. p = con tro, r = ban kinh (m), bat = {diem,dau,giua,giao,tam,vuong,gan}, truoc = diem vua dat (cho vuong goc)
  const TEN_BAT = { diem: 'Điểm đo', dau: 'Đỉnh', giua: 'Giữa cạnh', giao: 'Giao điểm', tam: 'Tâm tròn', vuong: 'Vuông góc', gan: 'Trên nét' };
  function batDiem(p, r, ds, bat, truoc) {
    let tot = null; const thu = (q, kieu, phat, x) => { const d = kc(p, q); if (d > r) return; const c = d + phat * r; if (!tot || c < tot.c) tot = { e: q[0], n: q[1], z: q[2], kieu, c, x }; };
    const gan = [];
    for (const x of ds) {
      if (x.k === 'P') { if (bat.diem) thu([x.e, x.n, x.z], 'diem', 0, x); continue; }
      if (x.k === 'T' || x.k === 'N') continue;
      if (x.k === 'C') { const d = kc(p, [x.e, x.n]); if (bat.tam) thu([x.e, x.n], 'tam', .15, x); if (bat.gan && d > 1e-9 && Math.abs(d - x.r) <= r) thu([x.e + (p[0] - x.e) * x.r / d, x.n + (p[1] - x.n) * x.r / d], 'gan', 2, x); continue; }
      const b = x.b || hop1(x); if (p[0] < b[0] - r || p[0] > b[2] + r || p[1] < b[1] - r || p[1] > b[3] + r) continue;
      for (const [a, c] of doan(x)) {
        if (Math.min(a[0], c[0]) - r > p[0] || Math.max(a[0], c[0]) + r < p[0] || Math.min(a[1], c[1]) - r > p[1] || Math.max(a[1], c[1]) + r < p[1]) continue;
        if (bat.dau) { thu(a, 'dau', .02, x); thu(c, 'dau', .02, x); }
        if (kcDoan(p, a, c) > r) continue; gan.push([a, c, x]);
        if (bat.giua) thu(tai(a, c, .5), 'giua', .2, x);
        if (bat.vuong && truoc) { const t = chieu(truoc, a, c); if (t >= 0 && t <= 1) thu(tai(a, c, t), 'vuong', .15, x); }
        if (bat.gan) thu(tai(a, c, Math.max(0, Math.min(1, chieu(p, a, c)))), 'gan', 2, x);
      }
    }
    if (bat.giao) for (let i = 0; i < gan.length && i < 60; i++) for (let j = i + 1; j < gan.length && j < 60; j++) { const q = giao(gan[i][0], gan[i][1], gan[j][0], gan[j][1]); if (q) thu(q, 'giao', .05, gan[i][2]); }
    return tot;
  }
  // phan tu gan con tro nhat (de chon)
  function timGan(p, r, ds) {
    let t = null, m = 1e99; for (const x of ds) { let d; if (x.k === 'P' || x.k === 'N') d = kc(p, [x.e, x.n]) * .6; else if (x.k === 'C') d = Math.abs(kc(p, [x.e, x.n]) - x.r); else if (x.k === 'T') { const b = x.b || hop1(x); d = p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] ? r * .3 : Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3])); } else { const b = x.b || hop1(x); if (p[0] < b[0] - r || p[0] > b[2] + r || p[1] < b[1] - r || p[1] > b[3] + r) continue; d = Math.min(...doan(x).map(q => kcDoan(p, q[0], q[1]))); } if (d <= r && d < m) { m = d; t = x; } }
    return t;
  }

  // ---------- lenh sua net kieu MicroStation. Vi tri tren net = tham so t: phan nguyen = canh, phan le = ti le tren canh
  const soCanh = x => x.kin && x.d.length > 2 ? x.d.length : x.d.length - 1;
  const dinhT = (x, t) => { const n = soCanh(x); if (x.kin) t = ((t % n) + n) % n; const i = Math.min(Math.floor(t), n - 1); return tai(x.d[i], x.d[(i + 1) % x.d.length], t - i); };
  function viTri(x, p) { let m = 1e99, t = 0; doan(x).forEach((q, i) => { const u = Math.max(0, Math.min(1, chieu(p, q[0], q[1]))), k = kc(p, tai(q[0], q[1], u)); if (k < m) { m = k; t = i + u; } }); return { t, kc: m, p: dinhT(x, t) }; }
  const sachDinh = d => d.filter((p, i) => !i || kc(p, d[i - 1]) > 1e-6);
  function phanNet(x, a, b) {   // net con tu a den b (a < b; vung kin: di vong qua dinh dau neu b < a)
    const n = soCanh(x), k = x.d.length; if (x.kin && b <= a) b += n; const d = [dinhT(x, a)]; for (let i = Math.floor(a + 1e-9) + 1; i < b - 1e-9; i++) d.push(x.d[i % k].slice()); d.push(x.kin ? dinhT(x, b) : b >= n ? x.d[k - 1].slice() : dinhT(x, b)); return sachDinh(d);
  }
  const netMoi = (x, d) => { const y = { ...x, d, kin: false }; return y; };
  const doanMoi = x => x.k === 'C' ? (() => { const d = cungTron(x.e, x.n, x.r, 0, 2 * Math.PI), r = []; for (let i = 0; i + 1 < d.length; i++) r.push([d[i], d[i + 1]]); return r; })() : x.k === 'L' ? doan(x) : [];
  function catVoi(x, ds) { const r = [], b = hop1(x), c = doan(x); for (const y of ds) { if (y === x || y.k !== 'L' && y.k !== 'C') continue; const h = y.b || hop1(y); if (h[2] < b[0] - .01 || h[0] > b[2] + .01 || h[3] < b[1] - .01 || h[1] > b[3] + .01) continue; for (const q of doanMoi(y)) { const l = kc(q[0], q[1]) || 1, k = .005 / l, u = tai(q[0], q[1], -k), w = tai(q[0], q[1], 1 + k); c.forEach((s, i) => { const g = giao(s[0], s[1], u, w); if (g) r.push(i + Math.max(0, Math.min(1, chieu(g, s[0], s[1])))); }); } } return r.sort((a, b2) => a - b2).filter((t, i, a) => !i || t - a[i - 1] > 1e-7); }
  // cat xen: bo khuc dang cham, giua hai net chan gan nhat. Tra { con:[net con lai], bo:[dinh khuc bo] }
  function xen(x, t, ds) {
    const c = catVoi(x, ds), n = soCanh(x); if (x.kin) { if (c.length < 2) return null; let a = c.filter(q => q <= t).pop(), b = c.find(q => q > t); if (a == null) a = c[c.length - 1]; if (b == null) b = c[0]; return { con: [netMoi(x, phanNet(x, b, a))], bo: phanNet(x, a, b) }; }
    const e = 1e-6, a = c.filter(q => q <= t && q > e).pop(), b = c.find(q => q > t && q < n - e); if (a == null && b == null) return null; const con = []; if (a != null) con.push(netMoi(x, phanNet(x, 0, a))); if (b != null) con.push(netMoi(x, phanNet(x, b, n))); return { con: con.filter(y => y.d.length > 1), bo: phanNet(x, a == null ? 0 : a, b == null ? n : b) };
  }
  // keo dai dau net gan cho cham toi net chan gan nhat
  function keoDai(x, t, ds) {
    if (x.kin) return null; const n = x.d.length, cuoi = t > (n - 1) / 2, p = cuoi ? x.d[n - 1] : x.d[0], q = cuoi ? x.d[n - 2] : x.d[1], l = kc(p, q), u = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], z = [p[0] + u[0] * 1e4, p[1] + u[1] * 1e4]; let m = 1e99, g = null;
    for (const y of ds) if (y !== x) for (const s of doanMoi(y)) { const r = giao(p, z, s[0], s[1]); if (r) { const k = kc(p, r); if (k > .0005 && k < m) { m = k; g = r; } } } if (!g) return null; const d = x.d.map(v => v.slice()); d[cuoi ? n - 1 : 0] = g; return { ...x, d, them: undefined, dai: m };
  }
  const catTai = (x, t) => { const n = soCanh(x); if (x.kin) return [netMoi(x, phanNet(x, t, t + n))]; if (t < 1e-6 || t > n - 1e-6) return null; return [netMoi(x, phanNet(x, 0, t)), netMoi(x, phanNet(x, t, n))]; };
  function boDoan(x, a, b) { const n = soCanh(x); if (Math.abs(a - b) < 1e-9) return null; if (x.kin) { const p = phanNet(x, a, b), q = phanNet(x, b, a); return [netMoi(x, dai(p) < dai(q) ? q : p)]; } if (a > b) [a, b] = [b, a]; const r = []; if (a > 1e-6) r.push(netMoi(x, phanNet(x, 0, a))); if (b < n - 1e-6) r.push(netMoi(x, phanNet(x, b, n))); return r; }
  // hai net cat / keo toi giao nhau, giu phia dang cham
  function gocGiao(x, t, y, v) {
    if (x.kin || y.kin) return null; const i = Math.min(Math.floor(t), x.d.length - 2), j = Math.min(Math.floor(v), y.d.length - 2), a = x.d[i], b = x.d[i + 1], c = y.d[j], e = y.d[j + 1], m = (b[0] - a[0]) * (e[1] - c[1]) - (e[0] - c[0]) * (b[1] - a[1]); if (Math.abs(m) < 1e-9 * kc(a, b) * kc(c, e) || Math.abs(m) < 1e-12) return null; const p = tai(a, b, ((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0])) / m);
    const f = (z, k, w) => { const s = chieu(p, z.d[k], z.d[k + 1]), d = s >= w - k ? z.d.slice(0, k + 1).concat([p]) : [p].concat(z.d.slice(k + 1)); return netMoi(z, sachDinh(d)); }; return [f(x, i, t), f(y, j, v)];
  }
  // song song: k > 0 ben trai chieu ve
  function songSong(x, k) {
    const c = doan(x).filter(q => kc(q[0], q[1]) > 1e-9), m = c.map(([a, b]) => { const l = kc(a, b), u = [-(b[1] - a[1]) / l * k, (b[0] - a[0]) / l * k]; return [[a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]]]; }), n = m.length, g = (s, r) => { const x1 = s[1][0] - s[0][0], y1 = s[1][1] - s[0][1], x2 = r[1][0] - r[0][0], y2 = r[1][1] - r[0][1], q = x1 * y2 - x2 * y1; if (Math.abs(q) < 1e-9 * Math.hypot(x1, y1) * Math.hypot(x2, y2)) return s[1]; return tai(s[0], s[1], ((r[0][0] - s[0][0]) * y2 - (r[0][1] - s[0][1]) * x2) / q); }; if (!n) return null; const d = []; if (!x.kin) d.push(m[0][0]); for (let i = 0; i + 1 < n; i++) d.push(g(m[i], m[i + 1])); if (x.kin) d.unshift(g(m[n - 1], m[0])); else d.push(m[n - 1][1]); return { ...x, d };
  }
  // noi cac net roi co dau trung nhau (<= sai) thanh net lien
  function noiNet(ds, sai = .02) {
    const con = ds.filter(x => x.k === 'L' && !x.kin && x.d.length > 1), kq = []; while (con.length) { const a = con.shift(); let d = a.d.map(p => p.slice()), them = true, so2 = 1; while (them) { them = false; for (let i = 0; i < con.length; i++) { const b = con[i].d, n = b.length - 1, dd = d[0], dc = d[d.length - 1]; let m = null; if (kc(dc, b[0]) <= sai) m = d.concat(b.slice(1)); else if (kc(dc, b[n]) <= sai) m = d.concat(b.slice(0, n).reverse()); else if (kc(dd, b[n]) <= sai) m = b.slice(0, n).concat(d); else if (kc(dd, b[0]) <= sai) m = b.slice(1).reverse().concat(d); if (m) { d = m; con.splice(i, 1); them = true; so2++; break; } } } const y = { ...a, d }; if (d.length > 3 && kc(d[0], d[d.length - 1]) <= sai) { y.d = d.slice(0, -1); y.kin = true; } kq.push({ net: y, so: so2 }); } return kq;
  }
  const trongVung = (d, p) => { let t = false; for (let i = 0, j = d.length - 1; i < d.length; j = i++) if ((d[i][1] > p[1]) !== (d[j][1] > p[1]) && p[0] < (d[j][0] - d[i][0]) * (p[1] - d[i][1]) / (d[j][1] - d[i][1]) + d[i][0]) t = !t; return t; };
  function diemTrong(d) { const b = hop1({ k: 'L', d }), v = { k: 'L', d, kin: true }, q = doan(v); let m = -1, r = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) { const p = [b[0] + (b[2] - b[0]) * i / 30, b[1] + (b[3] - b[1]) * j / 30]; if (!trongVung(d, p)) continue; const k = Math.min(...q.map(s => kcDoan(p, s[0], s[1]))); if (k > m) { m = k; r = p; } } return r; }
  // vung khep kin chua diem p (nhu Measure Area – Flood): cat moi net tai giao diem, bo canh cut, di vong ben trai, lay mat nho nhat chua p. Khe ho <= sai coi la kin
  function timVung(p, ds, sai = .02) {
    const S = []; for (const x of ds) for (const q of doanMoi(x)) if (kc(q[0], q[1]) > 1e-6) S.push({ a: [q[0][0] - p[0], q[0][1] - p[1]], b: [q[1][0] - p[0], q[1][1] - p[1]], t: [0, 1] });
    if (S.length > 12000) return { loi: 'nhieu' }; for (const s of S) { s.x1 = Math.min(s.a[0], s.b[0]) - sai; s.x2 = Math.max(s.a[0], s.b[0]) + sai; s.y1 = Math.min(s.a[1], s.b[1]) - sai; s.y2 = Math.max(s.a[1], s.b[1]) + sai; } S.sort((a, b) => a.x1 - b.x1);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length && S[j].x1 <= S[i].x2; j++) { const s = S[i], r = S[j]; if (s.y1 > r.y2 || s.y2 < r.y1) continue; const g = giao(s.a, s.b, r.a, r.b); if (g) { s.t.push(chieu(g, s.a, s.b)); r.t.push(chieu(g, r.a, r.b)); } for (const [u, w] of [[s, r], [r, s]]) for (const q of [u.a, u.b]) { const t = chieu(q, w.a, w.b); if (t > 0 && t < 1 && kc(q, tai(w.a, w.b, t)) <= sai) w.t.push(t); } }
    const N = [], o = new Map(), nut = q => { const i = Math.floor(q[0] / sai), j = Math.floor(q[1] / sai); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const k of o.get((i + a) + ',' + (j + b)) || []) if (kc(N[k].p, q) <= sai) return k; const k = N.length; N.push({ p: q, k: new Set() }); const m = i + ',' + j; if (!o.has(m)) o.set(m, []); o.get(m).push(k); return k; };
    for (const s of S) { const t = s.t.map(v => Math.max(0, Math.min(1, v))).sort((a, b) => a - b); let tr = nut(s.a); for (const v of t) { const k = nut(tai(s.a, s.b, v)); if (k !== tr) { N[k].k.add(tr); N[tr].k.add(k); tr = k; } } }
    const cut = N.map((_, i) => i).filter(i => N[i].k.size === 1); while (cut.length) { const i = cut.pop(); for (const j of N[i].k) { N[j].k.delete(i); if (N[j].k.size === 1) cut.push(j); } N[i].k.clear(); }
    for (const n of N) n.v = [...n.k].sort((a, b) => Math.atan2(N[a].p[1] - n.p[1], N[a].p[0] - n.p[0]) - Math.atan2(N[b].p[1] - n.p[1], N[b].p[0] - n.p[0]));
    const da = new Set(); let tot = null, dt = 1e99; for (let i = 0; i < N.length; i++) for (const j of N[i].v) { if (da.has(i * 1e6 + j)) continue; const v = []; let a = i, b = j, d = 0; while (!da.has(a * 1e6 + b) && d++ < 1e5) { da.add(a * 1e6 + b); v.push(N[a].p); const w = N[b].v, k = w[(w.indexOf(a) - 1 + w.length) % w.length]; a = b; b = k; } let s = 0; for (let k = 0; k < v.length; k++) { const q = v[(k + 1) % v.length]; s += v[k][0] * q[1] - q[0] * v[k][1]; } s /= 2; if (s > 1e-6 && s < dt && trongVung(v, [0, 0])) { dt = s; tot = v; } }
    if (!tot) return { loi: 'ho' }; let d = tot.map(q => [q[0] + p[0], q[1] + p[1]]); d = d.filter((q, i) => { const a = d[(i - 1 + d.length) % d.length], b = d[(i + 1) % d.length]; return kc(a, b) < 1e-6 || kcDoan(q, a, b) > .0005; }); return { d, dt };
  }
  // "1-5,8,12" / "1 2 3" -> danh sach so diem
  function docDay(s, co) { const r = []; for (const c of String(s).split(/[,;\s]+/).filter(Boolean)) { const m = /^(\d+)\s*-\s*(\d+)$/.exec(c); if (m && !co.has(c)) { const a = +m[1], b = +m[2], k = a <= b ? 1 : -1; if (Math.abs(a - b) > 5000) return { loi: c }; for (let i = a; ; i += k) { if (co.has(String(i))) r.push(String(i)); if (i === b) break; } } else if (co.has(c)) r.push(c); else return { loi: c }; } return { ds: r }; }

  // ---------- WGS84 (GPS iPhone) -> VN-2000, mui chieu 3 do (k0 = 0,9999) – cung cong thuc HoSoThua VtGoogle.cs
  function vn2000(lat, lon, ktt) {
    const a = 6378137, F = 1 / 298.257223563, e2 = F * (2 - F), R = Math.PI / 180, B = lat * R, L = lon * R, nu = a / Math.sqrt(1 - e2 * Math.sin(B) ** 2), X = nu * Math.cos(B) * Math.cos(L), Y = nu * Math.cos(B) * Math.sin(L), Z = nu * (1 - e2) * Math.sin(B);
    const s = R / 3600, rx = .00928836 * s, ry = -.01975479 * s, rz = .00427372 * s, k = -.252906278e-6, X2 = 191.90441429 + (1 + k) * (X - rz * Y + ry * Z), Y2 = 39.30318279 + (1 + k) * (rz * X + Y - rx * Z), Z2 = 111.45032835 + (1 + k) * (-ry * X + rx * Y + Z);
    const p = Math.hypot(X2, Y2), L2 = Math.atan2(Y2, X2); let b = Math.atan2(Z2, p * (1 - e2)); for (let i = 0; i < 10; i++) { const n = a / Math.sqrt(1 - e2 * Math.sin(b) ** 2), h = p / Math.cos(b) - n; b = Math.atan2(Z2, p * (1 - e2 * n / (n + h))); }
    const k0 = .9999, ep = e2 / (1 - e2), sB = Math.sin(b), cB = Math.cos(b), tB = Math.tan(b), N = a / Math.sqrt(1 - e2 * sB * sB), T = tB * tB, C = ep * cB * cB, A = (L2 - ktt * R) * cB;
    const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * b - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * b) + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * b) - (35 * e2 ** 3 / 3072) * Math.sin(6 * b));
    return { e: 500000 + k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), n: k0 * (M + N * tB * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720)) };
  }
  // VN-2000 -> lat, long: giai nguoc bang lap tren chinh ham xuoi nen di - ve khop tuyet doi
  function wgs84(e, n, ktt) {
    let lat = n / 110574, lon = ktt + (e - 500000) / (111320 * Math.cos(lat * Math.PI / 180));
    for (let i = 0; i < 8; i++) { const q = vn2000(lat, lon, ktt), h = 1e-5, a = vn2000(lat + h, lon, ktt), b = vn2000(lat, lon + h, ktt), a1 = (a.e - q.e) / h, a2 = (b.e - q.e) / h, b1 = (a.n - q.n) / h, b2 = (b.n - q.n) / h, m = a1 * b2 - a2 * b1, de = e - q.e, dn = n - q.n; lat += (de * b2 - a2 * dn) / m; lon += (a1 * dn - de * b1) / m; if (Math.hypot(de, dn) < 1e-5) break; }
    return { lat, lon };
  }
  // lay lat, long tu link Google Maps hoac chu: ghim !3d..!4d.. > q= / query= / destination= / ll= > @lat,lon > "21.30,106.40" > 21°18'05.1"N 106°24'…"E
  const trongVn = (la, lo) => la > 7.5 && la < 24 && lo > 101.5 && lo < 118;
  function docLatLon(s) {
    s = String(s || '').trim(); let t = s; try { t = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (_) { }
    const v = m => { if (!m) return null; const a = parseFloat(m[1]), b = parseFloat(m[2]); return trongVn(a, b) ? { lat: a, lon: b } : trongVn(b, a) ? { lat: b, lon: a } : null; };
    const S = '(-?\\d{1,3}\\.\\d+)', ghim = [...t.matchAll(new RegExp('!3d' + S + '!4d' + S, 'g'))].pop();
    let r = v(ghim) || v(new RegExp('[?&](?:q|query|destination|daddr|ll|center|sll)=(?:loc:)?\\s*' + S + '\\s*,\\s*' + S).exec(t)) || v(new RegExp('/(?:search|place|dir)/(?:[^@]*/)?' + S + '\\s*,\\s*' + S).exec(t)) || v(new RegExp('@' + S + ',' + S).exec(t)); if (r) return r;
    const g = [...t.matchAll(/(\d{1,3})\s*[°ºd]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:["”″]|'')\s*([NSEWBĐT]?)/gi)]; if (g.length >= 2) { const q = g.slice(0, 2).map(m => +m[1] + m[2] / 60 + so(m[3]) / 3600); return v([0, q[0], q[1]]); }
    if (/^https?:/i.test(s)) return null; const c = /(-?\d{1,3}[.,]\d{3,})\s*[,;\s]\s*(-?\d{1,3}[.,]\d{3,})/.exec(t); return c ? v([0, so(c[1]), so(c[2])]) : null;
  }
  const laLinkNgan = s => /(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)/i.test(s);
  const linkGg = (la, lo) => 'https://www.google.com/maps/search/?api=1&query=' + la.toFixed(7) + ',' + lo.toFixed(7);
  const linkDi = (la, lo) => 'https://www.google.com/maps/dir/?api=1&destination=' + la.toFixed(7) + ',' + lo.toFixed(7);
  // KML cho Google Earth / Google My Maps
  function ghiKml(ten, ds, ktt) {
    const x = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), t = (e, n, z) => { const q = wgs84(e, n, ktt); return q.lon.toFixed(8) + ',' + q.lat.toFixed(8) + ',' + (z || 0); };
    const nh = {}; for (const o of ds) (nh[o.lv] = nh[o.lv] || []).push(o); let r = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + x(ten) + '</name>\n';
    for (const l in nh) { r += '<Folder><name>' + x(l) + '</name>\n'; for (const o of nh[l]) { if (o.k === 'P') r += '<Placemark><name>' + x(o.so) + (o.ma ? ' ' + x(o.ma) : '') + '</name><Point><coordinates>' + t(o.e, o.n, o.z) + '</coordinates></Point></Placemark>\n'; else if (o.k === 'T') r += '<Placemark><name>' + x(o.s) + '</name><Point><coordinates>' + t(o.e, o.n) + '</coordinates></Point></Placemark>\n'; else if (o.k === 'N') r += '<Placemark><name>Thửa ' + x(o.o[2]) + ' tờ ' + x(o.o[0]) + '</name><Point><coordinates>' + t(o.e, o.n) + '</coordinates></Point></Placemark>\n'; else if (o.k === 'L') r += '<Placemark><name>' + x(l) + '</name><LineString><tessellate>1</tessellate><coordinates>' + (o.kin ? o.d.concat([o.d[0]]) : o.d).map(p => t(p[0], p[1])).join(' ') + '</coordinates></LineString></Placemark>\n'; } r += '</Folder>\n'; } return r + '</Document></kml>\n';
  }
  const khongDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  return { so, laSo, kc, docDiem, aci, aciGan, tcvn3, giaiMa, docDxf, ghiDxf, ghiTxt, hop1, hop, dienTich, dai, doan, chieu, tai, kcDoan, giao, phuongVi, dms, docGoc, giaoHoi, batDiem, timGan, vn2000, wgs84, docLatLon, laLinkNgan, linkGg, linkDi, ghiKml, viTri, xen, keoDai, catTai, boDoan, gocGiao, songSong, noiNet, timVung, diemTrong, docDay, khongDau, TEN_BAT };
})();
if (typeof module !== 'undefined') module.exports = Loi;
