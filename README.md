# DigiUse-Apps — folder rakitan, bukan sumber

Isi repo ini **dirakit oleh skrip**, bukan disunting tangan. Sumbernya ada di
`D:\Digitals\DigiUse\apps\` dan `D:\Digitals\DigiUse\cloudflare\` di komputer
pemilik; `tools\build.ps1` yang menyusunnya menjadi `public\`, `src\`, dan
`wrangler.jsonc` di sini. Setiap suntingan langsung di repo ini akan hilang pada
rakitan berikutnya.

Cloudflare Workers Builds menyambung ke repo ini dan men-deploy Worker
`digiuse-apps` setiap kali `main` menerima push. Tidak ada build step: tidak ada
Node, tidak ada npm, tidak ada bundler.

Yang tidak pernah ditimpa saat merakit ulang: `.git`, `.gitignore`, dan berkas
ini.
