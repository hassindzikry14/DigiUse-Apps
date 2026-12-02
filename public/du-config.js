/* =====================================================================
   DigiUse — satu tempat untuk alamat Supabase dan kunci publiknya.
   Disajikan dari akar domain sebagai /du-config.js dan dipakai oleh seluruh
   halaman brand, supaya kuncinya hanya perlu diubah di satu berkas.

   Kunci di bawah adalah kunci PUBLISHABLE. Ia MEMANG boleh ada di kode klien:
   yang menjaga data adalah RLS dan RPC di server, bukan kerahasiaan kunci ini.
   Yang tidak pernah boleh menyentuh berkas ini, repo, atau browser:
   service_role dan sb_secret.
   ===================================================================== */
window.DU = {
  /* Project "DigiUse Apps", region Singapore (ap-southeast-1), dibuat
     30 November 2026. Selama nilainya masih diapit tanda kurung sudut, halaman
     menolak menghubungi server dan memberi pesan yang jelas alih-alih gagal
     diam-diam — itulah gunanya DU.siap() di bawah. */
  SB:  'https://jwfawqobehgukdxvxmqf.supabase.co',
  SBK: 'sb_publishable_R_swUuc8gZERn7q5IwL_YQ_oL8nNOml',

  BRAND: 'DigiUse',
  /* Daftar produk brand ini. Harus sama dengan CHECK constraint
     du_entitlements.product dan du_pending_access.product di supabase\akses.sql. */
  PRODUK: {
    cuankasir: { nama: 'CuanKasir', jalur: '/cuankasir/', ket: 'Kasir warung & koperasi' },
    kasbuku:   { nama: 'KasBuku',   jalur: '/kasbuku/',   ket: 'Pembukuan usaha kecil' },
    siapnikah: { nama: 'SiapNikah', jalur: '/siapnikah/', ket: 'Perencanaan pernikahan' }
  }
};

window.DU.siap = function () {
  return !/^</.test(window.DU.SB) && !/^</.test(window.DU.SBK);
};
