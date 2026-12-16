# Quantum Infect ($QNFT)

Situs meme-virus bertema kuantum di **Robinhood Chain** (chain ID 4663, gas ETH).
Situs statis biasa (HTML/CSS/JS, tanpa build step). Bisa di-deploy ke Vercel, Netlify, atau GitHub Pages.

## Halaman
| File | Isi |
|---|---|
| `index.html` | Hero + animasi infeksi, statistik live, cara penyebaran, 4 strain (terbuka di milestone market cap), log infeksi, tokenomics, cara beli, ajakan "cure" |
| `check.html` | "Am I infected?": cek saldo $QNFT sebuah wallet + rantai infeksi (siapa yang mengirim ke siapa) |
| `cure.html` | Intro tahan-untuk-menyuntik, lalu dua pilihan: **Burn** (transfer token ke 0x…dEaD) atau **Vaksin** (post kode di X, healing 12 jam), diakhiri sertifikat imunitas |
| `map.html` | Petri dish: peta piksel koloni wallet, tooltip, filter per strain, top spreaders |

## Saat token launch
Edit `js/config.js`:
- `token`: alamat kontrak ERC-20 di Robinhood Chain. Selama kosong, situs berjalan dalam **mode DEMO** (data simulasi + badge "DEMO DATA").
- `buyUrl`, `chartUrl`, `x`, `telegram`
- `cureBurnAmount`, `healingHours`, dan daftar `strains` (nama, warna, milestone mcap)

Data live: blok & transfer dari RPC Robinhood Chain (`eth_getLogs`), market cap dari DexScreener, jumlah holder dari Blockscout.

Catatan: status vaksin/imunitas disimpan di browser (localStorage). Untuk verifikasi post X dan whitelist yang sungguhan dibutuhkan backend.

## Jalankan lokal
ES modules tidak jalan lewat `file://`, jadi gunakan server lokal:

```bash
python3 -m http.server 8000
```
