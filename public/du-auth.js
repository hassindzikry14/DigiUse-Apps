/* =====================================================================
   DigiUse — login, sesi, dan pemanggil API untuk halaman statis.
   Disajikan dari akar domain sebagai /du-auth.js.

   Script biasa, BUKAN type="module", dengan sengaja: dengan script biasa, DUAuth
   dan fungsi-fungsinya terjangkau dari konsol, dan itulah yang membuat pengujian
   di belakang gerbang mungkin tanpa mengetik kata sandi sungguhan.

   Tidak ada SDK Supabase di sini — semuanya REST.

   KUNCI localStorage. Skill web-systems menyarankan satu sesi per app
   (<brand>-<app>-auth). Di sini sesinya SATU untuk seluruh brand
   ('digiuse-auth'), karena /admin dan /cuankasir ada di satu domain dan satu
   project Supabase: dua kunci berarti pemilik harus masuk dua kali untuk
   memindahkan satu pembeli dari antrean ke akses. Yang tetap PER APP adalah
   catatan hasil pemeriksaan akses ('digiuse-<app>-akses'), karena itu memang
   jawaban yang berbeda per produk.
   ===================================================================== */
(function () {
  'use strict';

  var SB  = window.DU.SB;
  var SBK = window.DU.SBK;
  var AUTH_KEY = 'digiuse-auth';

  var AUTH = null;
  try { AUTH = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) {}

  function simpanSesi(d) {
    AUTH = {
      email: (d.user && d.user.email) || (AUTH && AUTH.email) || '',
      uid:   (d.user && d.user.id)    || (AUTH && AUTH.uid)   || '',
      access: d.access_token, refresh: d.refresh_token,
      /* expires_at absolut kalau ada; kalau tidak, hitung dari expires_in. */
      exp: +d.expires_at || Math.floor(Date.now() / 1e3) + (+d.expires_in || 3600)
    };
    try { localStorage.setItem(AUTH_KEY, JSON.stringify(AUTH)); } catch (e) {}
    DUAuth.AUTH = AUTH;
  }
  function lupakanSesi() {
    AUTH = null;
    DUAuth.AUTH = null;
    try { localStorage.removeItem(AUTH_KEY); } catch (e) {}
  }

  /* Satu janji bersama, bukan satu refresh per pemanggil: saat halaman membuka
     sepuluh permintaan sekaligus dan tokennya baru kedaluwarsa, tanpa ini
     sepuluh refresh berjalan bersamaan dan sembilan di antaranya memakai refresh
     token yang sudah dibatalkan oleh yang pertama — gejalanya orang terlempar
     keluar acak-acakan. */
  var menyegarkan = null;
  function token() {
    if (!AUTH) return Promise.resolve(null);
    if (Date.now() / 1e3 < (AUTH.exp || 0) - 60) return Promise.resolve(AUTH.access);
    if (menyegarkan) return menyegarkan;
    menyegarkan = (async function () {
      try {
        var r = await fetch(SB + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST', headers: { apikey: SBK, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: AUTH.refresh })
        });
        var d = await r.json();
        if (r.ok && d.access_token) { simpanSesi(d); return AUTH.access; }
        lupakanSesi(); return null;
      } catch (e) {
        /* Gagal menghubungi server BUKAN sesi berakhir. Kalau sesinya dilupakan
           di sini, mati internet sepuluh detik akan melempar kasir keluar di
           tengah antrean. Token lama dipulangkan; biar permintaannya yang gagal. */
        return AUTH ? AUTH.access : null;
      } finally { menyegarkan = null; }
    })();
    return menyegarkan;
  }

  /* Dipasang halaman: dipanggil saat server menjawab 401. */
  var onSesiHabis = function () {};

  async function api(path, opt) {
    opt = opt || {};
    if (!window.DU.siap()) throw new Error('belum-dikonfigurasi');
    var tk = await token();
    if (!tk) { onSesiHabis('Sesi berakhir. Silakan masuk lagi.'); throw new Error('no-session'); }
    var r = await fetch(SB + '/rest/v1/' + path, Object.assign({}, opt, {
      headers: Object.assign({
        apikey: SBK, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'
      }, opt.headers || {})
    }));
    var teks = await r.text();
    var data = null;
    try { data = teks ? JSON.parse(teks) : null; } catch (e) { data = teks; }
    if (!r.ok) {
      if (r.status === 401) { lupakanSesi(); onSesiHabis('Sesi berakhir. Silakan masuk lagi.'); }
      throw new Error((data && (data.message || data.hint)) || ('Gagal (' + r.status + ')'));
    }
    return data;
  }
  function rpc(nama, body) {
    return api('rpc/' + nama, { method: 'POST', body: JSON.stringify(body || {}) });
  }

  /* ===================================================================
     Pesan galat auth — diterjemahkan, bukan diteruskan apa adanya. Pesan GoTrue
     berbahasa Inggris dan menyebut istilah teknis; orang yang salah ketik kata
     sandi tidak perlu membaca "invalid_credentials".
     =================================================================== */
  function pesanAuth(d) {
    var k = (d && (d.error_code || d.code)) || '', m = (d && (d.msg || d.message)) || '';
    if (k === 'invalid_credentials' || /invalid login/i.test(m)) return 'Email atau kata sandi salah.';
    if (k === 'email_not_confirmed') return 'Email belum dikonfirmasi. Periksa kotak masuk Anda.';
    if (k === 'user_already_exists' || /already registered/i.test(m))
      return 'Email itu sudah terdaftar. Coba masuk saja.';
    if (k === 'weak_password' || (/password/i.test(m) && /least/i.test(m)))
      return 'Kata sandi terlalu pendek. Minimal 6 karakter.';
    if (k === 'over_email_send_rate_limit' || /rate limit/i.test(m))
      return 'Terlalu sering mencoba. Tunggu satu menit, lalu coba lagi.';
    return m || 'Tidak bisa masuk. Coba lagi.';
  }

  async function masuk(email, sandi) {
    if (!window.DU.siap()) throw new Error('Aplikasi belum tersambung ke database. Hubungi admin.');
    var r = await fetch(SB + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { apikey: SBK, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email).trim(), password: sandi })
    });
    var d = await r.json();
    if (!r.ok || !d.access_token) throw new Error(pesanAuth(d));
    simpanSesi(d);
  }

  async function daftar(email, sandi) {
    if (!window.DU.siap()) throw new Error('Aplikasi belum tersambung ke database. Hubungi admin.');
    var r = await fetch(SB + '/auth/v1/signup', {
      method: 'POST', headers: { apikey: SBK, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email).trim(), password: sandi })
    });
    var d = await r.json();
    if (!r.ok) throw new Error(pesanAuth(d));
    /* Kalau konfirmasi email dinyalakan di Supabase, signup TIDAK memulangkan
       access_token. Bedakan kedua keadaan ini, jangan anggap keduanya sukses
       diam-diam: tanpa token, orangnya belum masuk dan harus membuka emailnya. */
    if (d.access_token) { simpanSesi(d); return 'masuk'; }
    return 'perlu-konfirmasi';
  }

  async function resetSandi(email) {
    if (!window.DU.siap()) throw new Error('Aplikasi belum tersambung ke database. Hubungi admin.');
    var r = await fetch(SB + '/auth/v1/recover', {
      method: 'POST', headers: { apikey: SBK, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email).trim() })
    });
    if (!r.ok) {
      var d = {}; try { d = await r.json(); } catch (e) {}
      throw new Error(pesanAuth(d));
    }
  }

  function keluar() { lupakanSesi(); location.reload(); }

  /* ===================================================================
     Catatan hasil pemeriksaan akses, per app DAN per akun.
     Per uid, bukan global: satu perangkat dipakai dua akun, dan catatan akun
     lain tidak boleh membuka app untuk akun ini.
     =================================================================== */
  function kunciAkses(app) { return 'digiuse-' + app + '-akses'; }

  function aksesTercatat(app) {
    try {
      var d = JSON.parse(localStorage.getItem(kunciAkses(app)) || 'null');
      return (d && AUTH && d.uid === AUTH.uid) ? !!d.ok : null;   /* null = belum pernah diperiksa */
    } catch (e) { return null; }
  }
  function catatAkses(app, ok) {
    try {
      localStorage.setItem(kunciAkses(app), JSON.stringify({
        uid: AUTH && AUTH.uid, ok: !!ok, at: Date.now()
      }));
    } catch (e) {}
  }

  /* Memulangkan { ok, peran } dari server, atau null kalau server tidak
     terjangkau. null BERBEDA dari { ok:false }: yang pertama berarti "belum tahu",
     yang kedua berarti "tidak punya" — dan jawaban "tidak punya" dari server
     selalu menang atas catatan lokal. */
  async function tanyaAkses(app) {
    try {
      var h = await rpc('du_akses', { p_product: app });
      return h && typeof h.ok === 'boolean' ? h : null;
    } catch (e) {
      if (e.message === 'no-session' || e.message === 'belum-dikonfigurasi') throw e;
      return null;
    }
  }

  window.DUAuth = {
    AUTH: AUTH,
    SB: SB, SBK: SBK,
    token: token, api: api, rpc: rpc,
    masuk: masuk, daftar: daftar, keluar: keluar, resetSandi: resetSandi,
    pesanAuth: pesanAuth,
    lupakanSesi: lupakanSesi,
    aksesTercatat: aksesTercatat, catatAkses: catatAkses, tanyaAkses: tanyaAkses,
    saatSesiHabis: function (fn) { onSesiHabis = fn; }
  };
})();

/* =====================================================================
   Pembantu tampilan yang dipakai semua halaman DigiUse.
   ===================================================================== */
var duEsc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var duRupiah = function (n) { return 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID'); };
var duAngka  = function (n) { return (+n || 0).toLocaleString('id-ID'); };
/* Kuantitas: 2 jadi "2", 0,25 jadi "0,25". NUMERIC(14,3) datang sebagai string. */
var duQty = function (n) {
  var v = +n || 0;
  return v.toLocaleString('id-ID', { maximumFractionDigits: 3 });
};
var duTanggal = function (iso, opt) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID',
    opt || { weekday: 'long', day: 'numeric', month: 'long' });
};
var duJam = function (iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

var _duT;
function duToast(msg, buruk) {
  var t = document.querySelector('.du-toast');
  if (!t) return;
  t.querySelector('span').textContent = msg;
  t.style.background = buruk ? 'var(--du-danger)' : '';
  t.classList.add('is-show');
  clearTimeout(_duT);
  _duT = setTimeout(function () { t.classList.remove('is-show'); }, 2400);
}

/* Ring gauge: lingkar r=42 adalah 263.89; busur 270° adalah 197.92. */
function duRing(el, v) {
  var f = el.querySelector('.du-ring__fill');
  if (f) f.style.strokeDasharray = (197.92 * Math.max(0, Math.min(1, v || 0))) + ' 263.89';
}
