# Bot Jya
Bot pencarian WhatsApp menggunakan WhatsApp Cloud API. Endpoint webhook berada di backend (`/webhooks/whatsapp`).

Perintah awal: `!search nama audio` atau kirim ID langsung. Bot membaca database Boombox yang sama.
Sebelum produksi, implementasikan verifikasi signature `X-Hub-Signature-256`, retry/queue, idempotency, opt-in pengguna, dan aturan template/pesan Meta.
