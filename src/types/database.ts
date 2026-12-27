export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      aturan_komisi: {
        Row: {
          berlaku_mulai: string
          berlaku_sampai: string | null
          dibuat_pada: string
          dicatat_oleh: string | null
          id: string
          jenis: Database["public"]["Enums"]["jenis_komisi"]
          label: string | null
          mode: Database["public"]["Enums"]["mode_komisi"]
          nominal: number | null
          perlu_review: boolean
          persen: number | null
          sasaran_id: string | null
        }
        ComputedFields: never
        Insert: {
          berlaku_mulai: string
          berlaku_sampai?: string | null
          dibuat_pada?: string
          dicatat_oleh?: string | null
          id?: string
          jenis: Database["public"]["Enums"]["jenis_komisi"]
          label?: string | null
          mode: Database["public"]["Enums"]["mode_komisi"]
          nominal?: number | null
          perlu_review?: boolean
          persen?: number | null
          sasaran_id?: string | null
        }
        Update: {
          berlaku_mulai?: string
          berlaku_sampai?: string | null
          dibuat_pada?: string
          dicatat_oleh?: string | null
          id?: string
          jenis?: Database["public"]["Enums"]["jenis_komisi"]
          label?: string | null
          mode?: Database["public"]["Enums"]["mode_komisi"]
          nominal?: number | null
          perlu_review?: boolean
          persen?: number | null
          sasaran_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aturan_komisi_dicatat_oleh_fkey"
            columns: ["dicatat_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      barber: {
        Row: {
          aktif: boolean
          dibuat_pada: string
          id: string
          kontak: string | null
          nama: string
          outlet_id: string
          pengguna_id: string | null
          tanggal_mulai: string
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          dibuat_pada?: string
          id?: string
          kontak?: string | null
          nama: string
          outlet_id: string
          pengguna_id?: string | null
          tanggal_mulai?: string
        }
        Update: {
          aktif?: boolean
          dibuat_pada?: string
          id?: string
          kontak?: string | null
          nama?: string
          outlet_id?: string
          pengguna_id?: string | null
          tanggal_mulai?: string
        }
        Relationships: [
          {
            foreignKeyName: "barber_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barber_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      gerakan_stok: {
        Row: {
          alasan: Database["public"]["Enums"]["alasan_gerakan_stok"]
          catatan: string | null
          dibuat_oleh: string | null
          dibuat_pada: string
          id: string
          outlet_id: string
          perubahan: number
          produk_id: string
          rujukan_transaksi_id: string | null
          stok_setelah: number | null
        }
        ComputedFields: never
        Insert: {
          alasan: Database["public"]["Enums"]["alasan_gerakan_stok"]
          catatan?: string | null
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: string
          outlet_id: string
          perubahan: number
          produk_id: string
          rujukan_transaksi_id?: string | null
          stok_setelah?: number | null
        }
        Update: {
          alasan?: Database["public"]["Enums"]["alasan_gerakan_stok"]
          catatan?: string | null
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: string
          outlet_id?: string
          perubahan?: number
          produk_id?: string
          rujukan_transaksi_id?: string | null
          stok_setelah?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "gerakan_stok_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerakan_stok_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerakan_stok_produk_id_fkey"
            columns: ["produk_id"]
            isOneToOne: false
            referencedRelation: "produk"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerakan_stok_rujukan_transaksi_id_fkey"
            columns: ["rujukan_transaksi_id"]
            isOneToOne: false
            referencedRelation: "transaksi"
            referencedColumns: ["id"]
          },
        ]
      }
      harga_layanan_outlet: {
        Row: {
          harga: number
          layanan_id: string
          outlet_id: string
        }
        ComputedFields: never
        Insert: {
          harga: number
          layanan_id: string
          outlet_id: string
        }
        Update: {
          harga?: number
          layanan_id?: string
          outlet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "harga_layanan_outlet_layanan_id_fkey"
            columns: ["layanan_id"]
            isOneToOne: false
            referencedRelation: "layanan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "harga_layanan_outlet_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
      item_transaksi: {
        Row: {
          barber_id: string | null
          diskon: number
          harga_saat_itu: number
          id: string
          jenis: Database["public"]["Enums"]["jenis_item"]
          jumlah: number
          layanan_id: string | null
          nama_saat_itu: string
          nilai: number
          potongan_promo: number
          produk_id: string | null
          transaksi_id: string
          urutan: number
        }
        ComputedFields: never
        Insert: {
          barber_id?: string | null
          diskon?: number
          harga_saat_itu: number
          id?: string
          jenis: Database["public"]["Enums"]["jenis_item"]
          jumlah?: number
          layanan_id?: string | null
          nama_saat_itu: string
          nilai: number
          potongan_promo?: number
          produk_id?: string | null
          transaksi_id: string
          urutan?: number
        }
        Update: {
          barber_id?: string | null
          diskon?: number
          harga_saat_itu?: number
          id?: string
          jenis?: Database["public"]["Enums"]["jenis_item"]
          jumlah?: number
          layanan_id?: string | null
          nama_saat_itu?: string
          nilai?: number
          potongan_promo?: number
          produk_id?: string | null
          transaksi_id?: string
          urutan?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_transaksi_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_transaksi_layanan_id_fkey"
            columns: ["layanan_id"]
            isOneToOne: false
            referencedRelation: "layanan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_transaksi_produk_id_fkey"
            columns: ["produk_id"]
            isOneToOne: false
            referencedRelation: "produk"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_transaksi_transaksi_id_fkey"
            columns: ["transaksi_id"]
            isOneToOne: false
            referencedRelation: "transaksi"
            referencedColumns: ["id"]
          },
        ]
      }
      jejak_sensitif: {
        Row: {
          aksi: string
          baris_id: string
          dibuat_pada: string
          id: number
          pelaku: string | null
          ringkasan: Json | null
          tabel: string
        }
        ComputedFields: never
        Insert: {
          aksi: string
          baris_id: string
          dibuat_pada?: string
          id?: number
          pelaku?: string | null
          ringkasan?: Json | null
          tabel: string
        }
        Update: {
          aksi?: string
          baris_id?: string
          dibuat_pada?: string
          id?: number
          pelaku?: string | null
          ringkasan?: Json | null
          tabel?: string
        }
        Relationships: [
          {
            foreignKeyName: "jejak_sensitif_pelaku_fkey"
            columns: ["pelaku"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      komisi_transaksi: {
        Row: {
          aturan_id: string | null
          barber_id: string
          basis: number
          dibatalkan: boolean
          dibuat_pada: string
          ditanggung_promo: number
          id: string
          jenis: Database["public"]["Enums"]["jenis_komisi"]
          jumlah_kepala: number
          jumlah_unit: number
          mode: Database["public"]["Enums"]["mode_komisi"]
          nilai_komisi: number
          produk_id: string | null
          tarif: number
          transaksi_id: string
        }
        ComputedFields: never
        Insert: {
          aturan_id?: string | null
          barber_id: string
          basis?: number
          dibatalkan?: boolean
          dibuat_pada?: string
          ditanggung_promo?: number
          id?: string
          jenis: Database["public"]["Enums"]["jenis_komisi"]
          jumlah_kepala?: number
          jumlah_unit?: number
          mode: Database["public"]["Enums"]["mode_komisi"]
          nilai_komisi: number
          produk_id?: string | null
          tarif: number
          transaksi_id: string
        }
        Update: {
          aturan_id?: string | null
          barber_id?: string
          basis?: number
          dibatalkan?: boolean
          dibuat_pada?: string
          ditanggung_promo?: number
          id?: string
          jenis?: Database["public"]["Enums"]["jenis_komisi"]
          jumlah_kepala?: number
          jumlah_unit?: number
          mode?: Database["public"]["Enums"]["mode_komisi"]
          nilai_komisi?: number
          produk_id?: string | null
          tarif?: number
          transaksi_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "komisi_transaksi_aturan_id_fkey"
            columns: ["aturan_id"]
            isOneToOne: false
            referencedRelation: "aturan_komisi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "komisi_transaksi_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "komisi_transaksi_produk_id_fkey"
            columns: ["produk_id"]
            isOneToOne: false
            referencedRelation: "produk"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "komisi_transaksi_transaksi_id_fkey"
            columns: ["transaksi_id"]
            isOneToOne: false
            referencedRelation: "transaksi"
            referencedColumns: ["id"]
          },
        ]
      }
      layanan: {
        Row: {
          aktif: boolean
          dibuat_pada: string
          durasi_menit: number
          harga_dasar: number
          id: string
          kategori: string | null
          nama: string
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          dibuat_pada?: string
          durasi_menit?: number
          harga_dasar: number
          id?: string
          kategori?: string | null
          nama: string
        }
        Update: {
          aktif?: boolean
          dibuat_pada?: string
          durasi_menit?: number
          harga_dasar?: number
          id?: string
          kategori?: string | null
          nama?: string
        }
        Relationships: []
      }
      outlet: {
        Row: {
          aktif: boolean
          alamat: string | null
          dibuat_pada: string
          id: string
          jumlah_kursi: number
          nama: string
          telepon: string | null
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          alamat?: string | null
          dibuat_pada?: string
          id?: string
          jumlah_kursi?: number
          nama: string
          telepon?: string | null
        }
        Update: {
          aktif?: boolean
          alamat?: string | null
          dibuat_pada?: string
          id?: string
          jumlah_kursi?: number
          nama?: string
          telepon?: string | null
        }
        Relationships: []
      }
      pelanggan: {
        Row: {
          catatan_rambut: string | null
          dibuat_pada: string
          id: string
          nama: string
          telepon: string | null
        }
        ComputedFields: never
        Insert: {
          catatan_rambut?: string | null
          dibuat_pada?: string
          id?: string
          nama?: string
          telepon?: string | null
        }
        Update: {
          catatan_rambut?: string | null
          dibuat_pada?: string
          id?: string
          nama?: string
          telepon?: string | null
        }
        Relationships: []
      }
      pembayaran_komisi: {
        Row: {
          barber_id: string
          dibayar_oleh: string | null
          dibuat_pada: string
          gaji_pokok: number
          id: string
          komisi_layanan: number
          komisi_produk: number
          outlet_id: string
          periode: string
          periode_selesai: string
          status: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar: string | null
          total: number
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          dibayar_oleh?: string | null
          dibuat_pada?: string
          gaji_pokok?: number
          id?: string
          komisi_layanan?: number
          komisi_produk?: number
          outlet_id: string
          periode: string
          periode_selesai: string
          status?: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar?: string | null
          total?: number
        }
        Update: {
          barber_id?: string
          dibayar_oleh?: string | null
          dibuat_pada?: string
          gaji_pokok?: number
          id?: string
          komisi_layanan?: number
          komisi_produk?: number
          outlet_id?: string
          periode?: string
          periode_selesai?: string
          status?: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pembayaran_komisi_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pembayaran_komisi_dibayar_oleh_fkey"
            columns: ["dibayar_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pembayaran_komisi_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
      pengeluaran: {
        Row: {
          catatan: string | null
          dibuat_pada: string
          dicatat_oleh: string | null
          id: string
          kategori: string
          nominal: number
          outlet_id: string
          tanggal: string
        }
        ComputedFields: never
        Insert: {
          catatan?: string | null
          dibuat_pada?: string
          dicatat_oleh?: string | null
          id?: string
          kategori: string
          nominal: number
          outlet_id: string
          tanggal?: string
        }
        Update: {
          catatan?: string | null
          dibuat_pada?: string
          dicatat_oleh?: string | null
          id?: string
          kategori?: string
          nominal?: number
          outlet_id?: string
          tanggal?: string
        }
        Relationships: [
          {
            foreignKeyName: "pengeluaran_dicatat_oleh_fkey"
            columns: ["dicatat_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pengeluaran_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
      pengguna: {
        Row: {
          aktif: boolean
          dibuat_pada: string
          id: string
          nama: string
          outlet_id: string | null
          peran: Database["public"]["Enums"]["peran_pengguna"]
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          dibuat_pada?: string
          id: string
          nama: string
          outlet_id?: string | null
          peran?: Database["public"]["Enums"]["peran_pengguna"]
        }
        Update: {
          aktif?: boolean
          dibuat_pada?: string
          id?: string
          nama?: string
          outlet_id?: string | null
          peran?: Database["public"]["Enums"]["peran_pengguna"]
        }
        Relationships: [
          {
            foreignKeyName: "pengguna_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
      produk: {
        Row: {
          aktif: boolean
          batas_stok_minimum: number
          dibuat_pada: string
          harga_jual: number
          harga_modal: number
          id: string
          nama: string
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          batas_stok_minimum?: number
          dibuat_pada?: string
          harga_jual: number
          harga_modal?: number
          id?: string
          nama: string
        }
        Update: {
          aktif?: boolean
          batas_stok_minimum?: number
          dibuat_pada?: string
          harga_jual?: number
          harga_modal?: number
          id?: string
          nama?: string
        }
        Relationships: []
      }
      promo: {
        Row: {
          aktif: boolean
          berakhir: string | null
          besaran: number
          cakupan: Database["public"]["Enums"]["cakupan_promo"]
          dibuat_pada: string
          id: string
          jalur: Database["public"]["Enums"]["jalur_promo"]
          jenis_potongan: Database["public"]["Enums"]["jenis_potongan"]
          kode: string | null
          kuota: number | null
          mulai: string
          nama: string
          outlet_id: string | null
          terpakai: number
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          berakhir?: string | null
          besaran: number
          cakupan?: Database["public"]["Enums"]["cakupan_promo"]
          dibuat_pada?: string
          id?: string
          jalur?: Database["public"]["Enums"]["jalur_promo"]
          jenis_potongan: Database["public"]["Enums"]["jenis_potongan"]
          kode?: string | null
          kuota?: number | null
          mulai?: string
          nama: string
          outlet_id?: string | null
          terpakai?: number
        }
        Update: {
          aktif?: boolean
          berakhir?: string | null
          besaran?: number
          cakupan?: Database["public"]["Enums"]["cakupan_promo"]
          dibuat_pada?: string
          id?: string
          jalur?: Database["public"]["Enums"]["jalur_promo"]
          jenis_potongan?: Database["public"]["Enums"]["jenis_potongan"]
          kode?: string | null
          kuota?: number | null
          mulai?: string
          nama?: string
          outlet_id?: string | null
          terpakai?: number
        }
        Relationships: [
          {
            foreignKeyName: "promo_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_layanan: {
        Row: {
          layanan_id: string
          promo_id: string
        }
        ComputedFields: never
        Insert: {
          layanan_id: string
          promo_id: string
        }
        Update: {
          layanan_id?: string
          promo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_layanan_layanan_id_fkey"
            columns: ["layanan_id"]
            isOneToOne: false
            referencedRelation: "layanan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_layanan_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promo"
            referencedColumns: ["id"]
          },
        ]
      }
      riwayat_gaji: {
        Row: {
          barber_id: string
          berlaku_mulai: string
          dibuat_pada: string
          dicatat_oleh: string | null
          gaji_pokok: number
          id: string
        }
        ComputedFields: never
        Insert: {
          barber_id: string
          berlaku_mulai: string
          dibuat_pada?: string
          dicatat_oleh?: string | null
          gaji_pokok: number
          id?: string
        }
        Update: {
          barber_id?: string
          berlaku_mulai?: string
          dibuat_pada?: string
          dicatat_oleh?: string | null
          gaji_pokok?: number
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "riwayat_gaji_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_gaji_dicatat_oleh_fkey"
            columns: ["dicatat_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      setelan: {
        Row: {
          batas_diskon_kasir: number | null
          diperbarui_pada: string
          id: number
          nama_usaha: string
          pembulatan_komisi: number
          zona_waktu: string
        }
        ComputedFields: never
        Insert: {
          batas_diskon_kasir?: number | null
          diperbarui_pada?: string
          id?: number
          nama_usaha?: string
          pembulatan_komisi?: number
          zona_waktu?: string
        }
        Update: {
          batas_diskon_kasir?: number | null
          diperbarui_pada?: string
          id?: number
          nama_usaha?: string
          pembulatan_komisi?: number
          zona_waktu?: string
        }
        Relationships: []
      }
      stok_outlet: {
        Row: {
          jumlah: number
          outlet_id: string
          produk_id: string
        }
        ComputedFields: never
        Insert: {
          jumlah?: number
          outlet_id: string
          produk_id: string
        }
        Update: {
          jumlah?: number
          outlet_id?: string
          produk_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stok_outlet_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stok_outlet_produk_id_fkey"
            columns: ["produk_id"]
            isOneToOne: false
            referencedRelation: "produk"
            referencedColumns: ["id"]
          },
        ]
      }
      transaksi: {
        Row: {
          alasan_diskon: string | null
          dibuat_pada: string
          diskon_manual: number
          id: string
          idempotency_key: string
          kasir_id: string
          kembalian: number
          kode: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"]
          outlet_id: string
          pelanggan_id: string | null
          potongan_promo: number
          promo_id: string | null
          status: Database["public"]["Enums"]["status_transaksi"]
          subtotal: number
          tanggal: string
          total: number
          uang_diterima: number
          void_alasan: string | null
          void_oleh: string | null
          void_pada: string | null
          waktu: string
        }
        ComputedFields: never
        Insert: {
          alasan_diskon?: string | null
          dibuat_pada?: string
          diskon_manual?: number
          id?: string
          idempotency_key: string
          kasir_id: string
          kembalian?: number
          kode: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"]
          outlet_id: string
          pelanggan_id?: string | null
          potongan_promo?: number
          promo_id?: string | null
          status?: Database["public"]["Enums"]["status_transaksi"]
          subtotal: number
          tanggal?: never
          total: number
          uang_diterima?: number
          void_alasan?: string | null
          void_oleh?: string | null
          void_pada?: string | null
          waktu?: string
        }
        Update: {
          alasan_diskon?: string | null
          dibuat_pada?: string
          diskon_manual?: number
          id?: string
          idempotency_key?: string
          kasir_id?: string
          kembalian?: number
          kode?: string
          metode_bayar?: Database["public"]["Enums"]["metode_bayar"]
          outlet_id?: string
          pelanggan_id?: string | null
          potongan_promo?: number
          promo_id?: string | null
          status?: Database["public"]["Enums"]["status_transaksi"]
          subtotal?: number
          tanggal?: never
          total?: number
          uang_diterima?: number
          void_alasan?: string | null
          void_oleh?: string | null
          void_pada?: string | null
          waktu?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaksi_kasir_id_fkey"
            columns: ["kasir_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_pelanggan_id_fkey"
            columns: ["pelanggan_id"]
            isOneToOne: false
            referencedRelation: "pelanggan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaksi_void_oleh_fkey"
            columns: ["void_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      tutup_kas: {
        Row: {
          catatan: string | null
          ditutup_oleh: string | null
          ditutup_pada: string
          id: string
          outlet_id: string
          perkiraan_tunai: number
          selisih: number
          tanggal: string
          tunai_dihitung: number
        }
        ComputedFields: never
        Insert: {
          catatan?: string | null
          ditutup_oleh?: string | null
          ditutup_pada?: string
          id?: string
          outlet_id: string
          perkiraan_tunai?: number
          selisih?: never
          tanggal: string
          tunai_dihitung?: number
        }
        Update: {
          catatan?: string | null
          ditutup_oleh?: string | null
          ditutup_pada?: string
          id?: string
          outlet_id?: string
          perkiraan_tunai?: number
          selisih?: never
          tanggal?: string
          tunai_dihitung?: number
        }
        Relationships: [
          {
            foreignKeyName: "tutup_kas_ditutup_oleh_fkey"
            columns: ["ditutup_oleh"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutup_kas_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "outlet"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      fn_aturan_berlaku: {
        Args: {
          p_jenis: Database["public"]["Enums"]["jenis_komisi"]
          p_sasaran: string
          p_tanggal: string
        }
        Returns: {
          berlaku_mulai: string
          berlaku_sampai: string | null
          dibuat_pada: string
          dicatat_oleh: string | null
          id: string
          jenis: Database["public"]["Enums"]["jenis_komisi"]
          label: string | null
          mode: Database["public"]["Enums"]["mode_komisi"]
          nominal: number | null
          perlu_review: boolean
          persen: number | null
          sasaran_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "aturan_komisi"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_bulat_komisi: { Args: { p_nilai: number }; Returns: number }
      fn_daftar_pengguna: {
        Args: Record<PropertyKey, never>
        Returns: {
          aktif: boolean
          dibuat_pada: string
          email: string
          id: string
          nama: string
          outlet_id: string
          outlet_nama: string
          peran: Database["public"]["Enums"]["peran_pengguna"]
        }[]
      }
      fn_daftarkan_pengguna: {
        Args: {
          p_email: string
          p_nama: string
          p_outlet_id?: string
          p_password: string
          p_peran: Database["public"]["Enums"]["peran_pengguna"]
        }
        Returns: {
          aktif: boolean
          dibuat_pada: string
          id: string
          nama: string
          outlet_id: string | null
          peran: Database["public"]["Enums"]["peran_pengguna"]
        }
        SetofOptions: {
          from: "*"
          to: "pengguna"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_harga_layanan: {
        Args: { p_layanan: string; p_outlet: string }
        Returns: number
      }
      fn_is_pemilik: { Args: Record<PropertyKey, never>; Returns: boolean }
      fn_mode_aktif:
        | {
            Args: { p_jenis: Database["public"]["Enums"]["jenis_komisi"] }
            Returns: Database["public"]["Enums"]["mode_komisi"]
          }
        | {
            Args: {
              p_jenis: Database["public"]["Enums"]["jenis_komisi"]
              p_tanggal?: string
            }
            Returns: Database["public"]["Enums"]["mode_komisi"]
          }
      fn_outlet_saya: { Args: Record<PropertyKey, never>; Returns: string }
      fn_peran_saya: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["peran_pengguna"]
      }
      fn_perbarui_pengguna: {
        Args: {
          p_aktif?: boolean
          p_id: string
          p_nama?: string
          p_outlet_id?: string
          p_peran?: Database["public"]["Enums"]["peran_pengguna"]
        }
        Returns: {
          aktif: boolean
          dibuat_pada: string
          id: string
          nama: string
          outlet_id: string | null
          peran: Database["public"]["Enums"]["peran_pengguna"]
        }
        SetofOptions: {
          from: "*"
          to: "pengguna"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_pratinjau_dampak: {
        Args: {
          p_jenis: Database["public"]["Enums"]["jenis_komisi"]
          p_mode: Database["public"]["Enums"]["mode_komisi"]
          p_nilai: number
          p_periode: string
          p_sasaran: string
        }
        Returns: {
          barber_id: string
          komisi_baru: number
          komisi_lama: number
          nama: string
          selisih: number
        }[]
      }
      fn_rekap_payroll: {
        Args: { p_outlet: string; p_periode: string }
        Returns: {
          barber_id: string
          gaji_pokok: number
          komisi_layanan: number
          komisi_produk: number
          nama: string
          status: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar: string
          total: number
        }[]
      }
      fn_set_mode_komisi: {
        Args: {
          p_berlaku_mulai: string
          p_jenis: Database["public"]["Enums"]["jenis_komisi"]
          p_mode: Database["public"]["Enums"]["mode_komisi"]
          p_nilai_default: number
        }
        Returns: number
      }
      fn_set_komisi_sasaran: {
        Args: {
          p_berlaku_mulai: string
          p_jenis: Database["public"]["Enums"]["jenis_komisi"]
          p_label?: string | null
          p_mode: Database["public"]["Enums"]["mode_komisi"]
          p_nilai: number
          p_sasaran_id: string
        }
        Returns: number
      }
      fn_siapkan_pembayaran: {
        Args: { p_outlet: string; p_periode: string }
        Returns: {
          barber_id: string
          dibayar_oleh: string | null
          dibuat_pada: string
          gaji_pokok: number
          id: string
          komisi_layanan: number
          komisi_produk: number
          outlet_id: string
          periode: string
          periode_selesai: string
          status: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar: string | null
          total: number
        }[]
        SetofOptions: {
          from: "*"
          to: "pembayaran_komisi"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_simpan_transaksi: {
        Args: {
          p_alasan_diskon?: string
          p_diskon_manual?: number
          p_idempotency_key: string
          p_items: Json
          p_kasir_id?: string
          p_metode: Database["public"]["Enums"]["metode_bayar"]
          p_outlet_id?: string
          p_pelanggan_id?: string
          p_promo_id?: string
          p_uang_diterima?: number
          p_waktu?: string
        }
        Returns: {
          alasan_diskon: string | null
          dibuat_pada: string
          diskon_manual: number
          id: string
          idempotency_key: string
          kasir_id: string
          kembalian: number
          kode: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"]
          outlet_id: string
          pelanggan_id: string | null
          potongan_promo: number
          promo_id: string | null
          status: Database["public"]["Enums"]["status_transaksi"]
          subtotal: number
          tanggal: string
          total: number
          uang_diterima: number
          void_alasan: string | null
          void_oleh: string | null
          void_pada: string | null
          waktu: string
        }
        SetofOptions: {
          from: "*"
          to: "transaksi"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_tandai_dibayar: {
        Args: { p_barber: string; p_periode: string; p_tanggal?: string }
        Returns: {
          barber_id: string
          dibayar_oleh: string | null
          dibuat_pada: string
          gaji_pokok: number
          id: string
          komisi_layanan: number
          komisi_produk: number
          outlet_id: string
          periode: string
          periode_selesai: string
          status: Database["public"]["Enums"]["status_pembayaran"]
          tanggal_bayar: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "pembayaran_komisi"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_void_transaksi: {
        Args: { p_alasan: string; p_transaksi: string }
        Returns: {
          alasan_diskon: string | null
          dibuat_pada: string
          diskon_manual: number
          id: string
          idempotency_key: string
          kasir_id: string
          kembalian: number
          kode: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"]
          outlet_id: string
          pelanggan_id: string | null
          potongan_promo: number
          promo_id: string | null
          status: Database["public"]["Enums"]["status_transaksi"]
          subtotal: number
          tanggal: string
          total: number
          uang_diterima: number
          void_alasan: string | null
          void_oleh: string | null
          void_pada: string | null
          waktu: string
        }
        SetofOptions: {
          from: "*"
          to: "transaksi"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      alasan_gerakan_stok: "penjualan" | "penyesuaian" | "koreksi" | "void"
      cakupan_promo: "semua_layanan" | "layanan_tertentu" | "semua_produk"
      jalur_promo: "preset" | "kode" | "keduanya"
      jenis_item: "layanan" | "produk"
      jenis_komisi: "layanan" | "produk"
      jenis_potongan: "persen" | "nominal"
      metode_bayar: "tunai" | "qris" | "transfer" | "kartu"
      mode_komisi: "nominal" | "persen"
      peran_pengguna: "pemilik" | "kasir" | "barber"
      status_pembayaran: "belum_dibayar" | "dibayar"
      status_transaksi: "selesai" | "dibatalkan"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alasan_gerakan_stok: ["penjualan", "penyesuaian", "koreksi", "void"],
      cakupan_promo: ["semua_layanan", "layanan_tertentu", "semua_produk"],
      jalur_promo: ["preset", "kode", "keduanya"],
      jenis_item: ["layanan", "produk"],
      jenis_komisi: ["layanan", "produk"],
      jenis_potongan: ["persen", "nominal"],
      metode_bayar: ["tunai", "qris", "transfer", "kartu"],
      mode_komisi: ["nominal", "persen"],
      peran_pengguna: ["pemilik", "kasir", "barber"],
      status_pembayaran: ["belum_dibayar", "dibayar"],
      status_transaksi: ["selesai", "dibatalkan"],
    },
  },
} as const
