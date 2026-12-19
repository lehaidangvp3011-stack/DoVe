// rtk.js - nhan vi tri truc tiep tu may RTK GNSS: doc NMEA (GGA, GST) va noi toi TRAM CHUYEN tren laptop bang WebSocket. Khong dung giao dien.
'use strict';
const Rtk = (() => {
  const TEN = { 0: 'CHƯA CÓ', 1: 'ĐƠN', 2: 'DGPS', 4: 'FIX', 5: 'FLOAT', 6: 'ƯỚC', 9: 'SBAS' }, UOC = { 1: 3, 2: .8, 4: .02, 5: .4, 9: .8 };
  // ma kiem cua cau NMEA: XOR moi ky tu giua $ va *
  function dung(c) { const m = /^\$([^*]+)\*([0-9A-Fa-f]{2})\s*$/.exec(c); if (!m) return false; let x = 0; for (let i = 0; i < m[1].length; i++) x ^= m[1].charCodeAt(i); return x === parseInt(m[2], 16); }
  const do2 = (s, h) => { const v = parseFloat(s); if (!isFinite(v)) return NaN; const d = Math.floor(v / 100), r = d + (v - d * 100) / 60; return h === 'S' || h === 'W' ? -r : r; };
  // bo doc: nap tung dong, GGA cho ra 1 mau { lat, lon, z (cao tren geoid), fix, sat, hdop, tuoi, cx, uoc }. GST dung cho mau ke tiep (<= 3 giay)
  function boDoc() {
    let gst = null, sai = 0;
    return {
      get soSai() { return sai; },
      nap(c, gio = Date.now()) {
        c = String(c).trim(); if (c[0] !== '$') return null; if (!dung(c)) { sai++; return null; } const f = c.slice(1, c.indexOf('*')).split(','), k = f[0].slice(-3);
        if (k === 'GST') { const a = parseFloat(f[6]), b = parseFloat(f[7]), z = parseFloat(f[8]); gst = isFinite(a) && isFinite(b) ? { s: Math.hypot(a, b), z: isFinite(z) ? z : null, t: gio } : null; return null; }
        if (k !== 'GGA') return null; const fix = parseInt(f[6], 10) || 0, sat = parseInt(f[7], 10) || 0, tuoi = parseFloat(f[13]); if (!fix) return { fix: 0, sat, t: gio };
        const lat = do2(f[2], f[3]), lon = do2(f[4], f[5]), z = parseFloat(f[9]), hdop = parseFloat(f[8]); if (!isFinite(lat) || !isFinite(lon)) return null; const co = gst && gio - gst.t < 3000;
        return { lat, lon, z: isFinite(z) ? z : null, fix, sat, hdop, tuoi: isFinite(tuoi) ? tuoi : null, cx: co ? gst.s : (UOC[fix] || 5) * Math.max(1, isFinite(hdop) ? hdop : 1), uoc: !co, t: gio };
      }
    };
  }
  // dia chi nguoi dung go -> ws:// / wss://. Trang https (github.io) chi duoc noi toi wss
  function diaChi(s, trang = location) {
    s = String(s || '').trim().replace(/\/+$/, ''); if (!s) return { loi: 'Chưa có địa chỉ trạm.' }; const m = /^(?:(https?|wss?):\/\/)?([A-Za-z0-9.-]+)(?::(\d+))?$/i.exec(s); if (!m) return { loi: 'Địa chỉ trạm không đúng.' };
    const ten = m[2], rieng = /^(localhost|\d+\.\d+\.\d+\.\d+)$/i.test(ten) || /\.local$/i.test(ten), kin = m[1] ? /^(https|wss)$/i.test(m[1]) : !rieng && !m[3];
    if (trang.protocol === 'https:' && !kin && !/^(localhost|127\.0\.0\.1)$/i.test(ten)) return { loi: 'Bản trên mạng không nối thẳng tới ' + ten + ' được. Dùng địa chỉ https của trạm, hoặc mở app bằng http://' + ten + (m[3] ? ':' + m[3] : '') + ' ngay từ laptop.' };
    return { url: (kin ? 'wss://' : 'ws://') + ten + (m[3] ? ':' + m[3] : '') + '/rtk' };
  }
  // link tren cua so TramRtk (ma QR / Chép link): …/DoVe/#tram=<ten may>&ma=123456 hoac http://<ip>:8766/#ma=123456 -> { dc, ma }
  function docLink(s) { const m = /^\s*(https?):\/\/([^\/\s#]+)\/?[^#\s]*#(\S+)/i.exec(String(s || '')); if (!m) return null; const q = {}; for (const c of m[3].split('&')) { const i = c.indexOf('='); if (i > 0) q[c.slice(0, i)] = decodeURIComponent(c.slice(i + 1)); } const dc = q.tram || (q.ma ? m[2] : ''); return /^[A-Za-z0-9.:-]+$/.test(dc) && /^\d{4,8}$/.test(q.ma || '') ? { dc, ma: q.ma } : null; }
  // noi, tu noi lai khi dut. bao(trangThai, chu): 'noi' | 'ok' | 'dut' | 'ma'
  function noi(url, ma, mau, bao) {
    let w = null, dung1 = false, cho = 0, hen = 0, doc = boDoc(), im = 0; const mo = () => {
      if (dung1) return; clearTimeout(hen); bao('noi', ''); try { w = new WebSocket(url); } catch (_) { return lai('Không mở được kết nối.'); } const w1 = w; let ok = false, du = '';
      clearTimeout(im); im = setTimeout(() => { if (!ok) { try { w1.close(); } catch (_) { } } }, 9000);
      w.onopen = () => w1.send('MA ' + ma); w.onmessage = e => { if (w1 !== w || dung1) return; const s = String(e.data); if (!ok) { if (s.startsWith('OK')) { ok = true; cho = 0; clearTimeout(im); bao('ok', s.slice(3)); } else if (s.startsWith('SAI')) { dung1 = true; bao('ma', 'Sai mã nối.'); } return; } du += s; const d = du.split('\n'); du = s.endsWith('\n') ? '' : d.pop(); if (du.length > 400) du = ''; for (const c of d) { const r = doc.nap(c); if (r) mau(r); } };
      w.onclose = () => { clearTimeout(im); if (w1 === w && !dung1) lai(ok ? 'Mất nối với trạm, đang nối lại…' : 'Chưa thấy trạm, đang thử lại…'); };
    }; const lai = s => { bao('dut', s); clearTimeout(hen); hen = setTimeout(mo, Math.min(5000, 800 * 2 ** cho++)); }; mo();
    return { tat() { dung1 = true; clearTimeout(hen); clearTimeout(im); try { w.close(); } catch (_) { } }, day() { if (!dung1 && (!w || w.readyState > 1)) { cho = 0; mo(); } } };
  }
  // trung binh cac lan do: { e, n, z, xe = lech xa nhat, cx }
  function trungBinh(d) { const s = k => d.reduce((a, m) => a + m[k], 0) / d.length, e = s('e'), n = s('n'), z = d.every(m => m.z != null) ? s('z') : null; return { e, n, z, xe: Math.max(...d.map(m => Math.hypot(m.e - e, m.n - n))), cx: Math.max(...d.map(m => m.cx)) }; }
  return { TEN, dung, boDoc, diaChi, docLink, noi, trungBinh };
})();
if (typeof module !== 'undefined') module.exports = Rtk;
