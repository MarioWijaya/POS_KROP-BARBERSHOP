# Audit Transaksi Baru

Acuan revisi V2 designmdtransaksi.md, SUPERPROMPT dan PNG. Tidak ada PRD lengkap berversi, UIUX-POS-KROP, PDF, direktori Git, migration, policy atau implementasi RPC di workspace. Nomor bab berikut berasal dari komentar kode, belum terkonfirmasi. Server hanya dapat diperiksa dari src/types/database.ts. Tidak ada perubahan SQL.

|Aturan|React awal|Kontrak server yang terlihat|Kasus uji|
|---|---|---|---|
|PRD tabel 10b, peran dan outlet|navigation.ts, KasirPage pemilik memilih, kasir terikat|fn_peran_saya, fn_outlet_saya, p_outlet_id opsional, RLS belum diketahui|lintas outlet, nonaktif|
|Barber, pelanggan|barber per layanan, Walk-in, pelanggan 200 pertama|p_items JSON, p_pelanggan_id|tanpa barber, ganti pelanggan|
|Harga dan stok|fn_harga_layanan, stok_outlet, validasiKeranjang|p_items tanpa harga, kunci stok tidak terlihat|nol, pecahan, stok dan balapan|
|6.4–6.5 komisi|komisi.ts, kasirEstimasi.ts, aturan per sasaran tanpa rate barber|aturan_komisi, tanpa parameter komisi|nominal, persen, potongan manual dan promo|
|8.2 promo dan diskon|transaksi.ts, proporsi setelah diskon, kuota, alasan dan batas kasir|p_promo_id, p_diskon_manual dan p_alasan_diskon|kode salah, reset, periode dan kuota|
|Pembayaran|tunai, QRIS, cek cukup bayar|fn_simpan_transaksi satu metode, enum juga transfer dan kartu, tanpa split|kurang, pas, lebih, gagal, retry|
|Struk dan retry|snapshot draft, kunci per permintaan|idempotency_key, status selesai atau dibatalkan, subtotal, potongan, total, kembalian|klik ulang, status gagal, transaksi baru|

Kondisi awal Playwright 1280 × 1024 di localhost dengan simulasi Supabase menampilkan root kosong. KasirKatalog menerima barber undefined dan gagal pada filter sehingga kartu awal tidak bisa diukur. Shell 248 px, header dan gutter main 20 px serta panel operasional berasal dari source.
