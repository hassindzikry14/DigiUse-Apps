// Worker DigiUse: menyajikan situs statis + rute server kecil.
//
// Perilaku rute Cloudflare: berkas statis dilayani lebih dulu TANPA menjalankan
// kode ini. Worker ini hanya terpanggil untuk alamat yang TIDAK cocok dengan
// berkas mana pun — jadi /sehat sampai ke sini, sementara /cuankasir/index.html
// tidak. Karena itu nama rute di bawah tidak boleh sama dengan folder di public\.
//
// Akun pengguna dan datanya TIDAK melewati Worker ini; app di browser bicara
// langsung ke Supabase memakai kunci publishable, dan RLS yang menjaga datanya.
// Jangan memproksikan login atau pembacaan data lewat sini "supaya lebih aman":
// itu memindahkan kepercayaan ke tempat yang tidak punya identitas pengguna,
// menghilangkan RLS sebagai penjaga, dan membuat app mati kalau Worker-nya mati.

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    // Pemeriksaan hidup. Satu-satunya rute kode untuk sekarang; CuanKasir belum
    // butuh rahasia pihak ketiga. Saat nanti butuh (mis. kirim struk via
    // WhatsApp), kuncinya masuk sebagai secret Worker — tidak pernah di repo,
    // tidak pernah di kode klien.
    if (pathname === '/sehat') {
      if (request.method !== 'GET') {
        return new Response(JSON.stringify({ error: 'method-not-allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json', Allow: 'GET' },
        });
      }
      return new Response(JSON.stringify({ ok: true, brand: 'DigiUse' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // KasBuku sempat bernama CuanBuku selama beberapa jam pada 1 Des 2026.
    // Alamat lamanya dialihkan supaya tautan yang sudah terlanjur dibagikan
    // (dan pintasan layar utama yang sudah terlanjur dibuat) tidak berakhir di
    // 404 yang tidak menjelaskan apa-apa.
    //
    // 302, bukan 301, dengan sengaja: peramban menyimpan 301 nyaris selamanya,
    // dan alihan permanen yang salah hanya bisa diperbaiki dengan menyuruh
    // setiap orang mengosongkan cache-nya. Baris ini boleh dibuang setelah
    // beberapa bulan — tidak ada pembeli yang pernah memakai alamat lamanya.
    if (pathname === '/cuanbuku' || pathname.startsWith('/cuanbuku/')) {
      const tujuan = new URL(request.url);
      tujuan.pathname = '/kasbuku' + pathname.slice('/cuanbuku'.length);
      return Response.redirect(tujuan.toString(), 302);
    }

    // sisanya: serahkan kembali ke lapisan berkas statis (hasilnya 404 bila tidak ada)
    return env.ASSETS.fetch(request);
  },
};
