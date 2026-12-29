import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiah } from '../../../lib/format'
import {
  kePayloadItems,
  perkirakanTotal,
  promoSedangBerlaku,
  validasiKeranjang,
  type ItemKeranjang,
  type MetodeBayar,
  type Promo,
} from '../../../lib/transaksi'
import type { Database } from '../../../types/database'
import {
  sebarkanTransaksiBaru,
  tandaiTransaksiSendiri,
} from '../../../lib/notifikasi'
import { useAuth } from '../../../auth/useAuth'
import { Alert } from '../../../components/ui/Alert'
import './transaksi-page.css'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { KasirKatalog } from './components/KasirKatalog'
import { KasirRingkasan } from './components/KasirRingkasan'
import { KasirModalBayar } from './components/KasirModalBayar'
import { KasirModalSukses } from './components/KasirModalSukses'

type Layanan = Database['public']['Tables']['layanan']['Row'] & { harga: number }
type Produk = Database['public']['Tables']['produk']['Row']
type Barber = Database['public']['Tables']['barber']['Row']
type Outlet = Database['public']['Tables']['outlet']['Row']
type StokOutlet = Database['public']['Tables']['stok_outlet']['Row']
type Pelanggan = Database['public']['Tables']['pelanggan']['Row']
type PromoLayanan = Database['public']['Tables']['promo_layanan']['Row']
type Transaksi = Database['public']['Tables']['transaksi']['Row']

type DataKasir = {
  layanan: Layanan[]
  produk: Produk[]
  stok: StokOutlet[]
  barber: Barber[]
  outlet: Outlet[]
  promo: Promo[]
  promo_layanan: PromoLayanan[]
  pelanggan: Pelanggan[]
  batasDiskonKasir: number | null
}

type SnapshotSukses = {
  items: ItemKeranjang[]
  namaPelanggan: string
  promoNama: string | null
  potonganPromo: number
  diskonManual: number
}

async function muatKasir(outletDiminta: string): Promise<DataKasir> {
  const outletRes0 = await supabase.from('outlet').select('*').eq('aktif', true).order('nama')
  if (outletRes0.error) throw outletRes0.error
  const outletAktif = outletDiminta || outletRes0.data?.[0]?.id || ''

  const [
    layananRes,
    produkRes,
    stokRes,
    barberRes,
    promoRes,
    promoLayananRes,
    pelangganRes,
    setelanRes,
  ] = await Promise.all([
    supabase.from('layanan').select('*').eq('aktif', true).order('nama'),
    supabase.from('produk').select('*').eq('aktif', true).order('nama'),
    supabase.from('stok_outlet').select('*'),
    supabase.from('barber').select('*').eq('aktif', true).order('nama'),
    supabase.from('promo').select('*').eq('aktif', true),
    supabase.from('promo_layanan').select('*'),
    supabase.from('pelanggan').select('*').order('nama').limit(200),
    supabase.from('setelan').select('batas_diskon_kasir').eq('id', 1).single(),
  ])

  for (const res of [
    layananRes,
    produkRes,
    stokRes,
    barberRes,
    promoRes,
    promoLayananRes,
    pelangganRes,
    setelanRes,
  ]) {
    if (res.error) throw res.error
  }

  const layananDasar = layananRes.data ?? []

  // Harga per cabang lewat RPC resmi: harga khusus cabang -> harga dasar.
  const layanan: Layanan[] = await Promise.all(
    layananDasar.map(async (row) => {
      if (!outletAktif) return { ...row, harga: row.harga_dasar }
      const { data, error } = await supabase.rpc('fn_harga_layanan', {
        p_layanan: row.id,
        p_outlet: outletAktif,
      })
      if (error) throw error
      return {
        ...row,
        harga: typeof data === 'number' ? data : row.harga_dasar,
      }
    }),
  )

  const setelan = setelanRes.data

  return {
    layanan,
    produk: produkRes.data ?? [],
    stok: stokRes.data ?? [],
    barber: barberRes.data ?? [],
    outlet: outletRes0.data ?? [],
    promo: promoRes.data ?? [],
    promo_layanan: promoLayananRes.data ?? [],
    pelanggan: pelangganRes.data ?? [],
    batasDiskonKasir: setelan?.batas_diskon_kasir ?? null,
  }
}

const dataKosong: DataKasir = {
  layanan: [],
  produk: [],
  stok: [],
  barber: [],
  outlet: [],
  promo: [],
  promo_layanan: [],
  pelanggan: [],
  batasDiskonKasir: null,
}

export function KasirPage() {
  const { peran, outletId } = useAuth()
  const isPemilik = peran === 'pemilik'

  const [pemilikOutletId, setPemilikOutletId] = useState('')
  const outletMuat = isPemilik ? pemilikOutletId : outletId ?? ''

  const loader = useCallback(() => muatKasir(outletMuat), [outletMuat])
  const { data, loading, error, reload } = useAsyncData(loader, dataKosong, {
    keepStale: true,
  })
  const katalogKosong =
    data.layanan.length === 0 &&
    data.produk.length === 0 &&
    data.barber.length === 0
  const muatKatalogPenuh = loading && katalogKosong

  const outletAktif = isPemilik
    ? pemilikOutletId || data.outlet[0]?.id || ''
    : outletId ?? ''

  const [items, setItems] = useState<ItemKeranjang[]>([])
  const [pelangganId, setPelangganId] = useState('')
  const [promoId, setPromoId] = useState<string | null>(null)
  const [promoKode, setPromoKode] = useState('')
  const [promoKodeError, setPromoKodeError] = useState<string | null>(null)
  const [diskonMode, setDiskonMode] = useState<'rp' | 'persen'>('rp')
  const [diskonTeks, setDiskonTeks] = useState('')
  const [diskonPersenTeks, setDiskonPersenTeks] = useState('')
  const [alasanDiskon, setAlasanDiskon] = useState('')
  const [metode, setMetode] = useState<MetodeBayar>('tunai')
  const [grupMetode, setGrupMetode] = useState<'tunai' | 'digital'>('tunai')
  const [uangTeks, setUangTeks] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sukses, setSukses] = useState<Transaksi | null>(null)
  const [snapshot, setSnapshot] = useState<SnapshotSukses | null>(null)
  const [modalBayarOpen, setModalBayarOpen] = useState(false)
  const [modalSuksesOpen, setModalSuksesOpen] = useState(false)
  const [barberPilihan, setBarberPilihan] = useState('')
  const barberId = data.barber.find((b) => b.id === barberPilihan)?.id ?? data.barber[0]?.id ?? ''
  const [tabAktif, setTabAktif] = useState('')

  const idempotencyRef = useRef<string | null>(null)

  useEffect(() => {
    if (!barberId) return
    setItems((prev) =>
      prev.map((i) =>
        i.jenis === 'layanan' ? { ...i, barber_id: barberId } : i,
      ),
    )
  }, [barberId])

  useEffect(() => {
    idempotencyRef.current = null
  }, [
    items,
    pelangganId,
    promoId,
    diskonTeks,
    diskonPersenTeks,
    alasanDiskon,
    metode,
    uangTeks,
  ])

  const kategoriLayanan = useMemo(() => {
    const set = new Set<string>()
    for (const l of data.layanan) {
      set.add(l.kategori?.trim() || 'Lainnya')
    }
    return Array.from(set)
  }, [data.layanan])

  const tabEfektif = tabAktif || kategoriLayanan[0] || 'Produk'

  const promoAktif = useMemo(
    () =>
      data.promo.filter((p) =>
        promoSedangBerlaku(p, outletAktif || null, new Date()),
      ),
    [data.promo, outletAktif],
  )
  const promoPreset = promoAktif.filter(
    (p) => p.jalur === 'preset' || p.jalur === 'keduanya',
  )
  const promo = promoAktif.find((p) => p.id === promoId) ?? null

  const layananPromoIds = useMemo(() => {
    if (!promo) return new Set<string>()
    return new Set(
      data.promo_layanan
        .filter((pl) => pl.promo_id === promo.id)
        .map((pl) => pl.layanan_id),
    )
  }, [data.promo_layanan, promo])

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.harga_satuan * i.jumlah, 0),
    [items],
  )

  const diskonRpParsed = diskonTeks.trim() === '' ? 0 : Number(diskonTeks)
  const diskonRpValid = Number.isInteger(diskonRpParsed) && diskonRpParsed >= 0
  const diskonPersenParsed =
    diskonPersenTeks.trim() === '' ? 0 : Number(diskonPersenTeks)
  const diskonPersenValid =
    Number.isFinite(diskonPersenParsed) &&
    diskonPersenParsed >= 0 &&
    diskonPersenParsed <= 100

  const diskonManual =
    diskonMode === 'rp'
      ? diskonRpValid
        ? diskonRpParsed
        : 0
      : diskonPersenValid
        ? Math.floor((subtotal * diskonPersenParsed) / 100)
        : 0

  const perkiraan = useMemo(
    () => perkirakanTotal(items, diskonManual, promo, layananPromoIds),
    [items, diskonManual, promo, layananPromoIds],
  )

  const uangDiterima = uangTeks.trim() === '' ? null : Number(uangTeks)
  const uangValid =
    uangDiterima !== null && Number.isInteger(uangDiterima) ? uangDiterima : null
  const kembalian =
    metode === 'tunai' && uangValid !== null
      ? Math.max(0, uangValid - perkiraan.total)
      : null

  function stokProduk(produkId: string): number {
    return (
      data.stok.find(
        (s) => s.produk_id === produkId && s.outlet_id === outletAktif,
      )?.jumlah ?? 0
    )
  }

  function jumlahDiKeranjang(jenis: 'layanan' | 'produk', id: string): number {
    return items.reduce(
      (total, i) => total + (i.jenis === jenis && i.id === id ? i.jumlah : 0),
      0,
    )
  }

  function tambahLayanan(row: Pick<Layanan, 'id' | 'nama' | 'harga'>) {
    setFormError(null)
    const key = `layanan:${row.id}:${crypto.randomUUID()}`
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.jenis === 'layanan' && i.id === row.id && i.barber_id === (barberId || null),
      )
      if (existing) {
        return prev.map((i) =>
          i.key === existing.key ? { ...i, jumlah: i.jumlah + 1 } : i,
        )
      }
      return [
        ...prev,
        {
          key,
          jenis: 'layanan',
          id: row.id,
          nama: row.nama,
          harga_satuan: row.harga,
          jumlah: 1,
          barber_id: barberId || null,
        },
      ]
    })
  }

  function tambahProduk(row: Pick<Produk, 'id' | 'nama' | 'harga_jual'>) {
    setFormError(null)
    const tersedia = stokProduk(row.id)
    const key = `produk:${row.id}`
    const existing = items.find((i) => i.key === key)
    const jumlahBaru = (existing?.jumlah ?? 0) + 1
    if (jumlahBaru > tersedia) {
      setFormError(`Stok ${row.nama} tidak cukup (tersedia ${tersedia}).`)
      return
    }
    setItems((prev) => {
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, jumlah: jumlahBaru } : i,
        )
      }
      return [
        ...prev,
        {
          key,
          jenis: 'produk',
          id: row.id,
          nama: row.nama,
          harga_satuan: row.harga_jual,
          jumlah: 1,
          barber_id: null,
          stok_tersedia: tersedia,
        },
      ]
    })
  }

  function ubahJumlah(key: string, jumlah: number) {
    setFormError(null)
    const target = items.find((i) => i.key === key)
    if (!target) return
    if (
      target.jenis === 'produk' &&
      target.stok_tersedia !== undefined &&
      jumlah > target.stok_tersedia
    ) {
      setFormError(
        `Stok ${target.nama} tidak cukup (tersedia ${target.stok_tersedia}).`,
      )
      return
    }
    setItems((prev) =>
      prev
        .map((i) =>
          i.key === key ? { ...i, jumlah: Math.max(0, jumlah) } : i,
        )
        .filter((i) => i.jumlah > 0),
    )
  }

  function resetDiskon() {
    setDiskonTeks('')
    setDiskonPersenTeks('')
    setAlasanDiskon('')
    setDiskonMode('rp')
  }

  const potonganUntukPromo = useCallback(
    (p: Promo) => {
      const ids = new Set(
        data.promo_layanan
          .filter((pl) => pl.promo_id === p.id)
          .map((pl) => pl.layanan_id),
      )
      return perkirakanTotal(items, diskonManual, p, ids).potonganPromo
    },
    [data.promo_layanan, diskonManual, items],
  )

  function itemDataUi(
    index: number,
    _jenis: 'layanan' | 'produk',
    _id: string,
  ): string | undefined {
    if (index === 0) return 'item1'
    if (index === 5) return 'item6'
    return undefined
  }

  function pilihPromo(id: string | null) {
    setPromoKodeError(null)
    setPromoId(id)
    if (id) setPromoKode('')
  }

  function pakaiKodePromo() {
    setPromoKodeError(null)
    const kode = promoKode.trim().toUpperCase()
    if (!kode) return
    const found = promoAktif.find(
      (p) =>
        p.kode?.toUpperCase() === kode &&
        (p.jalur === 'kode' || p.jalur === 'keduanya'),
    )
    if (!found) {
      setPromoKodeError('Kode promo tidak valid atau tidak aktif.')
      return
    }
    setPromoId(found.id)
  }

  function ubahGrupMetode(g: 'tunai' | 'digital') {
    setGrupMetode(g)
    setMetode(g === 'tunai' ? 'tunai' : 'qris')
  }

  function resetForm() {
    setItems([])
    setPelangganId('')
    setPromoId(null)
    setPromoKode('')
    setPromoKodeError(null)
    setDiskonMode('rp')
    setDiskonTeks('')
    setDiskonPersenTeks('')
    setAlasanDiskon('')
    setMetode('tunai')
    setGrupMetode('tunai')
    setUangTeks('')
    setFormError(null)
    setModalError(null)
  }

  function validasiDasar(): string | null {
    if (!outletAktif) {
      return isPemilik
        ? 'Pilih cabang terlebih dahulu.'
        : 'Akun Anda belum terikat pada cabang.'
    }
    if (diskonMode === 'rp' && diskonTeks.trim() !== '' && !diskonRpValid) {
      return 'Diskon manual harus angka bulat rupiah ≥ 0.'
    }
    if (
      diskonMode === 'persen' &&
      diskonPersenTeks.trim() !== '' &&
      !diskonPersenValid
    ) {
      return 'Diskon manual persen harus angka 0–100.'
    }
    return validasiKeranjang({
      items,
      diskonManual,
      alasanDiskon,
      batasDiskonKasir: data.batasDiskonKasir,
      isKasir: !isPemilik,
      metode,
      uangDiterima: null,
      totalPerkiraan: perkiraan.total,
      abaikanUangTunai: true,
    })
  }

  function bukaModalBayar() {
    setFormError(null)
    const err = validasiDasar()
    if (err) {
      setFormError(err)
      return
    }
    setModalError(null)
    setModalBayarOpen(true)
  }

  async function konfirmasiBayar() {
    setModalError(null)

    if (metode === 'tunai') {
      if (uangTeks.trim() === '') {
        setModalError('Uang diterima wajib diisi untuk pembayaran tunai.')
        return
      }
      if (uangValid === null) {
        setModalError('Uang diterima harus angka bulat rupiah.')
        return
      }
    }

    const validasiError = validasiKeranjang({
      items,
      diskonManual,
      alasanDiskon,
      batasDiskonKasir: data.batasDiskonKasir,
      isKasir: !isPemilik,
      metode,
      uangDiterima: metode === 'tunai' ? uangValid : null,
      totalPerkiraan: perkiraan.total,
    })
    if (validasiError) {
      setModalError(validasiError)
      return
    }

    if (!idempotencyRef.current) {
      idempotencyRef.current = crypto.randomUUID()
    }

    const snap: SnapshotSukses = {
      items,
      namaPelanggan:
        data.pelanggan.find((p) => p.id === pelangganId)?.nama ?? 'Walk-in',
      promoNama: promo?.nama ?? null,
      potonganPromo: perkiraan.potonganPromo,
      diskonManual,
    }

    setSubmitting(true)
    const { data: trx, error: rpcError } = await supabase.rpc(
      'fn_simpan_transaksi',
      {
        p_items: kePayloadItems(items),
        p_metode: metode,
        p_idempotency_key: idempotencyRef.current,
        p_diskon_manual: diskonManual,
        ...(diskonManual > 0 ? { p_alasan_diskon: alasanDiskon.trim() } : {}),
        ...(pelangganId ? { p_pelanggan_id: pelangganId } : {}),
        ...(promo ? { p_promo_id: promo.id } : {}),
        ...(metode === 'tunai' && uangValid !== null
          ? { p_uang_diterima: uangValid }
          : {}),
        ...(isPemilik ? { p_outlet_id: outletAktif } : {}),
      },
    )
    setSubmitting(false)

    if (rpcError) {
      setModalError(pesanError(rpcError))
      return
    }

    setSukses(trx)
    setSnapshot(snap)
    idempotencyRef.current = null
    setModalBayarOpen(false)
    setModalSuksesOpen(true)
    // Beri tahu perangkat lain (tanpa menotifikasi perangkat ini sendiri).
    tandaiTransaksiSendiri(trx.id)
    sebarkanTransaksiBaru({
      id: trx.id,
      kode: trx.kode,
      total: trx.total,
      metode_bayar: trx.metode_bayar,
      outlet_id: trx.outlet_id,
      waktu: trx.waktu,
      kasir_id: trx.kasir_id,
    })
    resetForm()
    void reload()
  }

  function selesaiSukses() {
    setModalSuksesOpen(false)
    setSukses(null)
    setSnapshot(null)
  }

  const namaOutlet = data.outlet.find((o) => o.id === outletAktif)?.nama ?? 'KROP Barbershop'

  return (
    <>
      {isPemilik ? (
        <div className="sr-only">
          <Label htmlFor="tx-outlet-pemilik">Cabang aktif</Label>
          <Select
            value={outletAktif}
            onValueChange={(v) => {
              if (!v) return
              setPemilikOutletId(v)
              setItems([])
              setPromoId(null)
              setSukses(null)
              setSnapshot(null)
            }}
          >
            <SelectTrigger id="tx-outlet-pemilik">
              <SelectValue placeholder="Pilih cabang" />
            </SelectTrigger>
            <SelectContent>
              {data.outlet.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {error ? (
        <div className="px-6 pt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {muatKatalogPenuh ? (
        <p className="px-6 py-8 text-sm text-neutral-500">Memuat katalog…</p>
      ) : (
        <div className="tx-page">
          <KasirKatalog
            tabAktif={tabEfektif}
            onTab={setTabAktif}
            kategoriLayanan={kategoriLayanan}
            layanan={data.layanan}
            produk={data.produk}
            stokProduk={stokProduk}
            jumlahDiKeranjang={jumlahDiKeranjang}
            onTambahLayanan={tambahLayanan}
            onTambahProduk={tambahProduk}
            itemDataUi={itemDataUi}
          />

          <KasirRingkasan
            items={items}
            barber={data.barber}
            barberId={barberId}
            onBarberId={setBarberPilihan}
            pelanggan={data.pelanggan}
            pelangganId={pelangganId}
            onPelanggan={setPelangganId}
            promoPreset={promoPreset}
            promoId={promoId}
            onPromo={pilihPromo}
            promoKode={promoKode}
            onPromoKode={setPromoKode}
            onPakaiKode={pakaiKodePromo}
            promoKodeError={promoKodeError}
            promoAktif={promo}
            potonganUntukPromo={potonganUntukPromo}
            diskonMode={diskonMode}
            onDiskonMode={setDiskonMode}
            diskonTeks={diskonTeks}
            onDiskonTeks={setDiskonTeks}
            diskonPersenTeks={diskonPersenTeks}
            onDiskonPersenTeks={setDiskonPersenTeks}
            alasanDiskon={alasanDiskon}
            onAlasanDiskon={setAlasanDiskon}
            subtotal={perkiraan.subtotal}
            diskonManual={diskonManual}
            potonganPromo={perkiraan.potonganPromo}
            total={perkiraan.total}
            grupMetode={grupMetode}
            onGrupMetode={ubahGrupMetode}
            formError={formError}
            onUbahJumlah={ubahJumlah}
            onBayar={bukaModalBayar}
            onResetDiskon={resetDiskon}
            submitting={submitting}
          />
        </div>
      )}

      <KasirModalBayar
        open={modalBayarOpen}
        onOpenChange={(open) => {
          setModalBayarOpen(open)
          if (!open) setModalError(null)
        }}
        metode={metode}
        onMetode={setMetode}
        grupDigital={grupMetode === 'digital'}
        uangTeks={uangTeks}
        onUangTeks={setUangTeks}
        items={items}
        subtotal={perkiraan.subtotal}
        diskonManual={diskonManual}
        potonganPromo={perkiraan.potonganPromo}
        promoNama={promo?.nama ?? null}
        total={perkiraan.total}
        kembalian={kembalian}
        namaPelanggan={
          data.pelanggan.find((p) => p.id === pelangganId)?.nama ?? 'Walk-in'
        }
        barberNama={
          data.barber.find((b) => b.id === barberId)?.nama ?? '—'
        }
        error={modalError}
        submitting={submitting}
        onKonfirmasi={konfirmasiBayar}
      />

      {sukses && snapshot ? (
        <KasirModalSukses
          open={modalSuksesOpen}
          onOpenChange={(open) => {
            if (!open) selesaiSukses()
          }}
          trx={sukses}
          items={snapshot.items}
          namaOutlet={namaOutlet}
          namaPelanggan={snapshot.namaPelanggan}
          promoNama={snapshot.promoNama}
          potonganPromo={snapshot.potonganPromo}
          diskonManual={snapshot.diskonManual}
          barberNama={(id) =>
            data.barber.find((b) => b.id === id)?.nama ?? '—'
          }
          onSelesai={selesaiSukses}
          onTransaksiBaru={selesaiSukses}
        />
      ) : null}

      {sukses && snapshot ? (
        <p className="sr-only" aria-live="polite">
          Transaksi {sukses.kode} tersimpan. Total {formatRupiah(sukses.total)}.
        </p>
      ) : null}
    </>
  )
}