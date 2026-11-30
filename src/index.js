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

    // sisanya: serahkan kembali ke lapisan berkas statis (hasilnya 404 bila tidak ada)
    return env.ASSETS.fetch(request);
  },
};
