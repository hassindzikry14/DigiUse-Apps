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
  /* DIISI setelah project Supabase "DigiUse Apps" dibuat. Selama masih berisi
     tanda kurung sudut, halaman akan menolak menghubungi server dan memberi
     pesan yang jelas alih-alih gagal diam-diam. */
  SB:  '<https://xxxx.supabase.co>',
  SBK: '<sb_publishable_...>',

  BRAND: 'DigiUse',
  /* Daftar produk brand ini. Harus sama dengan CHECK constraint
     du_entitlements.product dan du_pending_access.product di supabase\akses.sql. */
  PRODUK: {
    cuankasir: { nama: 'CuanKasir', jalur: '/cuankasir/', ket: 'Kasir warung & koperasi' }
  }
};

window.DU.siap = function () {
  return !/^</.test(window.DU.SB) && !/^</.test(window.DU.SBK);
};
