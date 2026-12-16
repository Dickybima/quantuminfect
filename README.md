# Quantum Infect

The quantum layer of **Robinhood Chain** (chain ID 4663, gas ETH). Every wallet is a qubit, every transfer is entanglement, and an AI agent (**Q-AGENT**) watches the lattice.
Situs statis (HTML/CSS/JS) + satu fungsi serverless opsional untuk agent. Deploy paling mudah ke **Vercel**.

## Halaman
| File | Isi |
|---|---|
| `index.html` | Hero qubit, statistik live, 4 prinsip kuantum, Q-Agent, log pengukuran, Quantum Lab, tokenomics, cara bergabung |
| `agent.html` | **Q-AGENT**: chat AI dengan tool on-chain (`lattice_stats`, `measure_wallet`, `chain_head`, add network). Juga tersedia sebagai tombol mengambang di semua halaman |
| `lab.html` | Simulator 1 qubit sungguhan: gate H, X, Y, Z, S, T, Bloch sphere, measure, histogram 1000 shots, eksperimen siap jalan |
| `measure.html` | Ukur wallet: \|0⟩ / \|1⟩, saldo token & ETH, rantai entanglement |
| `map.html` | Lattice map: koloni qubit, tooltip, filter, top entanglers |

`check.html` dan `cure.html` hanya redirect ke `measure.html` / `lab.html`. File `js/check.js` dan `js/cure.js` sudah tidak dipakai dan boleh dihapus.

## Q-AGENT: cara kerja
Setiap pesan: agent menjalankan tool on-chain dulu (deteksi alamat 0x / kata kunci stats / block), lalu mencoba backend secara berurutan:
1. **`/api/agent`** (`api/agent.js`, serverless Vercel): pakai API key dari environment variable, aman di server.
   Set salah satu di Vercel → Settings → Environment Variables:
   - `GROQ_API_KEY` (opsional `GROQ_MODEL`)
   - `OPENROUTER_API_KEY` (opsional `OPENROUTER_MODEL`)
2. **Pollinations** (gratis, tanpa key, tapi dibatasi ±1 balasan / 45 detik per pengunjung).
3. **Offline knowledge base** bawaan (EN + ID), jadi agent tidak pernah mati total.

Jangan pernah menaruh API key di file JS frontend.

## Saat token launch
Edit `js/config.js`: `token` (alamat kontrak), `chartUrl`, `x`, `telegram`. (`buyUrl` dan `eras` masih ada di config tapi tidak ditampilkan.)
Selama `token` kosong, situs hanya menampilkan data asli Robinhood Chain (blok, block time, transaksi, gas). Data token (market cap, holder, lattice) baru muncul setelah alamat kontrak diisi. Tidak ada data simulasi.

## Jalankan lokal
```bash
python3 -m http.server 8000
```
(`/api/agent` hanya jalan di Vercel atau `vercel dev`; secara lokal agent otomatis fallback.)
