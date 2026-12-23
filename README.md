# Quantum Infect

The quantum layer of **Base** (chain ID 8453, gas ETH). Every wallet is a qubit, every transfer is entanglement, and an AI agent (**Q-AGENT**) watches the lattice.
Situs statis (HTML/CSS/JS) + satu fungsi serverless opsional untuk agent. Deploy paling mudah ke **Vercel**.

## Halaman
| File | Isi |
|---|---|
| `index.html` | Hero qubit, statistik live Base, 4 prinsip kuantum, Q-Agent, Quantum Lab, cara bergabung |
| `agent.html` | **Q-AGENT**: chat AI dengan tool on-chain (`lattice_stats`, `measure_wallet`, `chain_head`, add network). Juga tersedia sebagai tombol mengambang di semua halaman |
| `lab.html` | Simulator 1 qubit sungguhan: gate H, X, Y, Z, S, T, Bloch sphere, measure, histogram 1000 shots, eksperimen siap jalan |
| `scan.html` | **Token Scanner**: tempel kontrak token (atau cari nama) di Base → Quantum Risk Score 0-100, cek honeypot/pajak/owner/mint/blacklist/proxy, konsentrasi holder, LP terkunci, data pasar. Sumber: GoPlus Security + DexScreener |
| `map.html` | Lattice map: koloni qubit, tooltip, filter, top entanglers |

`check.html`, `measure.html` dan `cure.html` hanya redirect ke `scan.html` / `lab.html`. File `js/check.js`, `js/cure.js` dan `js/measure.js` sudah tidak dipakai dan boleh dihapus.

## Q-AGENT: cara kerja (online only)
Setiap pesan: agent menjalankan tool on-chain dulu (alamat kontrak → `scan_token`, wallet → `measure_wallet`, kata kunci stats / block → `lattice_stats` / `chain_head`), lalu mengirim pertanyaan + hasil tool ke **`/api/agent`** (`api/agent.js`, serverless Vercel). Semua jawaban berasal dari AI; tidak ada jawaban offline/bawaan.

**Wajib:** isi salah satu environment variable di Vercel → Project → Settings → Environment Variables, lalu **Redeploy**:
- `GROQ_API_KEY` (gratis di console.groq.com; opsional `GROQ_MODEL`, default `llama-3.3-70b-versatile`)
- atau `OPENROUTER_API_KEY` (opsional `OPENROUTER_MODEL`)

Tanpa key, agent menampilkan "Q-AGENT is offline right now". Jangan pernah menaruh API key di file JS frontend.

## Saat token launch
Edit `js/config.js`: `token` (alamat kontrak), `chartUrl`, `x`, `telegram`. (`buyUrl` dan `eras` masih ada di config tapi tidak ditampilkan.)
Selama `token` kosong, situs hanya menampilkan data asli Base (blok, block time, transaksi, gas). Data token (market cap, holder, lattice) baru muncul setelah alamat kontrak diisi. Tidak ada data simulasi.

## Jalankan lokal
```bash
python3 -m http.server 8000
```
(`/api/agent` hanya jalan di Vercel atau `vercel dev`; secara lokal agent otomatis fallback.)

## Skor Token Scanner
Skor mulai dari 100 dan dikurangi untuk setiap masalah (daftar lengkap & bobotnya di `js/scanner-core.js`, fungsi `score`). 80+ = LOW RISK, 50-79 = CAUTION, <50 = HIGH RISK, honeypot = HONEYPOT. Skor adalah estimasi otomatis, bukan jaminan.

## Connect Wallet
Tombol **Connect Wallet** di kanan atas (`js/wallet.js`):
- Mendeteksi otomatis semua wallet yang terpasang lewat standar **EIP-6963** (MetaMask, Rabby, OKX, Coinbase, Phantom, Brave, dll.), ditandai "DETECTED".
- Wallet populer lain tetap ditampilkan: di desktop dengan link **Install**, di HP dengan link **Open app** (membuka situs di dalam browser aplikasi wallet).
- Setelah connect: otomatis meminta pindah / menambah Base, tombol menampilkan alamat (atau "Wrong network"), menu berisi saldo ETH, copy alamat, explorer, dan disconnect. Wallet terakhir tersambung lagi otomatis saat pindah halaman.
- **WalletConnect** (QR / wallet mobile) opsional: isi `walletConnectProjectId` di `js/config.js` (gratis di cloud.reown.com).

## Domain
Domain utama: **https://www.quantuminfect.xyz** (dipakai di canonical, Open Graph dan Twitter card setiap halaman).
Hubungkan di Vercel → Project → Settings → **Domains**: tambahkan `www.quantuminfect.xyz` dan `quantuminfect.xyz` (redirect ke www), lalu isi DNS di registrar persis seperti nilai yang ditampilkan Vercel.

## Jaringan: Base
Situs berjalan di **Base** (chain ID 8453, RPC `https://mainnet.base.org`, explorer BaseScan). Semua pengaturan jaringan ada di `CONFIG.chain` di `js/config.js`.
**$INFECT di Base:** `0x742EC5Df0FF640052E6Afe157afd69f6Eb4BcCcC` (diatur di `token` dan `chartUrl` di `js/config.js`).
Data dibaca lewat `readRpcs` (publicnode dulu, lalu RPC resmi Base); RPC resmi `mainnet.base.org` menolak `eth_getLogs`, jadi Lattice membaca transfer lewat publicnode (maks 50.000 blok per permintaan).
