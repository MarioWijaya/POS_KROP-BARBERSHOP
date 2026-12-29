import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { useOutletEfektif } from '../../auth/useOutletEfektif'
import { Alert } from '../../components/ui/Alert'
import { StatusPill } from '../../components/ui/StatusPill'
import { pesanError } from '../../lib/errors'
import {
  formatRupiahF2,
  formatTanggalRingkasan,
  hariIniWita,
} from '../../lib/format'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import {
  filterPeriodeDashboard,
  linkKeRiwayat,
  muatDashboard,
  muatLaporanItem,
  muatRingkasanMetodeBayar,
  muatRingkasanPenjualan,
  muatTrenPendapatan,
  type PeriodeDashboard,
  type TitikTren,
} from '../../lib/ringkasan'
import { GrafikTrenPendapatan } from './components/GrafikTrenPendapatan'
import { MetricCard } from './components/MetricCard'
import { PanelTopBarberLayanan } from './components/PanelTopBarberLayanan'
import { RecentTransactionsF2 } from './components/RecentTransactionsF2'
import { SegmenPeriode } from './components/SegmenPeriode'

function namaDepan(user: ReturnType<typeof useAuth>['user']): string {
  const meta = (user?.user_metadata as { nama?: string } | undefined)?.nama
  if (meta?.trim()) return meta.trim().split(/\s+/)[0] ?? meta
  const email = user?.email?.split('@')[0]
  return email ?? 'Tim'
}

function deltaBadge(sekarang: number, lalu: number): string | null {
  if (lalu === 0) return sekarang > 0 ? null : '—'
  const pct = Math.round(((sekarang - lalu) / lalu) * 100)
  if (pct === 0) return '±0% vs periode sebelumnya'
  return `${pct > 0 ? '+' : ''}${pct}% vs periode sebelumnya`
}

function IkonKunciKomisi() {
  return (
    <span
      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3f4f6] text-neutral-600"
      aria-hidden
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <rect
          x="3.5"
          y="7"
          width="9"
          height="7"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M5.5 7V5a2.5 2.5 0 015 0v2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  )
}

function IkonTransaksi() {
  return (
    <span
      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3f4f6] text-neutral-600"
      aria-hidden
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path
          d="M4 3h8l1 2v8H3V3z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M3 5h10" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    </span>
  )
}

function IkonKas() {
  return (
    <span
      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3f4f6] text-neutral-600"
      aria-hidden
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <rect
          x="2"
          y="4"
          width="12"
          height="9"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path d="M2 7h12" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    </span>
  )
}

export function DashboardPage() {
  const { isPemilik, user } = useAuth()
  const {
    outletId,
    outlet,
    loading: outletLoading,
    belumTerikat,
    error: outletError,
    isPemilik: isOwner,
  } = useOutletEfektif()
  const hariIni = hariIniWita()
  const [periode, setPeriode] = useState<PeriodeDashboard>('hari')

  const filter = useMemo(
    () => filterPeriodeDashboard(periode, outletId ?? '', hariIni),
    [periode, outletId, hariIni],
  )

  const modeTren = periode === '30' ? 'mingguan' : 'harian'

  const loaderDash = useCallback(async () => {
    if (!outletId) return null
    const [dash, tren, item] = await Promise.all([
      muatDashboard({
        outletId,
        tanggalDari: filter.tanggalDari,
        tanggalSampai: filter.tanggalSampai,
        bandingkan: true,
        muatKomisi: isPemilik,
      }),
      muatTrenPendapatan(outletId, filter, modeTren),
      muatLaporanItem(filter),
    ])
    return { dash, tren, item }
  }, [outletId, filter, isPemilik, modeTren])

  const { data: bundle, loading, error } = useAsyncData(loaderDash, null)
  const data = bundle?.dash

  const [titikAktif, setTitikAktif] = useState<TitikTren | null>(null)
  const [ringkasanHari, setRingkasanHari] = useState<{
    metode: { tunai: number; qris: number; total: number }
    jumlahPelanggan: number
  } | null>(null)
  const [memuatRingkasanHari, setMemuatRingkasanHari] = useState(false)

  useEffect(() => {
    if (!bundle?.tren?.length) {
      setTitikAktif(null)
      return
    }
    setTitikAktif((prev) => {
      if (prev && bundle.tren.some((t) => t.key === prev.key)) {
        return bundle.tren.find((t) => t.key === prev.key) ?? null
      }
      return bundle.tren[bundle.tren.length - 1] ?? null
    })
  }, [bundle?.tren])

  useEffect(() => {
    if (!outletId || !titikAktif?.dari) {
      setRingkasanHari(null)
      return
    }
    let batal = false
    setMemuatRingkasanHari(true)
    const filterHari = {
      tanggalDari: titikAktif.dari,
      tanggalSampai: titikAktif.sampai,
      outletId,
    }
    void Promise.all([
      muatRingkasanMetodeBayar(filterHari),
      muatRingkasanPenjualan(filterHari),
    ])
      .then(([metode, penjualan]) => {
        if (batal) return
        setRingkasanHari({
          metode,
          jumlahPelanggan: penjualan.jumlahPelanggan,
        })
      })
      .catch(() => {
        if (!batal) setRingkasanHari(null)
      })
      .finally(() => {
        if (!batal) setMemuatRingkasanHari(false)
      })
    return () => {
      batal = true
    }
  }, [outletId, titikAktif?.dari, titikAktif?.sampai])

  const linkPeriode = useMemo(
    () =>
      linkKeRiwayat({
        tanggalDari: filter.tanggalDari,
        tanggalSampai: filter.tanggalSampai,
        outletId: outletId ?? undefined,
        status: 'selesai',
      }),
    [filter, outletId],
  )

  const delta =
    data?.pembanding != null
      ? deltaBadge(data.penjualan.pendapatan, data.pembanding.pendapatan)
      : null

  const kursi = Math.max(1, outlet?.jumlah_kursi ?? 1)
  const perKursi =
    data && data.penjualan.jumlahTransaksi > 0
      ? Math.round(data.penjualan.pendapatan / kursi)
      : 0

  const footnotePendapatan = data
    ? `${formatRupiahF2(perKursi)} / kursi · ${data.penjualan.jumlahTransaksi} transaksi lunas`
    : '—'

  const subRingkasan = outlet?.nama
    ? `Ringkasan operasional ${outlet.nama} · ${formatTanggalRingkasan(filter.tanggalSampai)}`
    : ''

  if (outletError) {
    return <Alert tone="error">{outletError}</Alert>
  }

  if (belumTerikat && !outletLoading) {
    return (
      <Alert tone="info">
        {isOwner ? (
          <>
            Belum ada cabang di database. Buka menu{' '}
            <Link to="/outlet" className="font-semibold underline">
              Outlet
            </Link>{' '}
            untuk menambahkan cabang, lalu muat ulang halaman ini.
          </>
        ) : (
          'Akun belum terhubung ke cabang. Hubungi pemilik untuk menetapkan outlet.'
        )}
      </Alert>
    )
  }

  const rataRata =
    data && data.penjualan.jumlahTransaksi > 0
      ? Math.round(data.penjualan.pendapatan / data.penjualan.jumlahTransaksi)
      : 0

  const jumlahKepala =
    bundle?.item.barber.reduce((acc, b) => acc + b.qty, 0) ?? 0
  const jumlahProdukTerjual =
    bundle?.item.layanan.reduce((acc, l) => acc + l.qty, 0) ?? 0

  return (
    <div className="dashboard w-full">
      <header className="dashboard-header">
        <div className="dashboard-title-block">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="m-0 text-[24px] font-semibold leading-[30px] text-[#171717]">
              Halo, {namaDepan(user)}!
            </h1>
            {outlet ? (
              <StatusPill
                label={`Outlet ${outlet.aktif ? 'Buka' : 'Tutup'} · ${outlet.jumlah_kursi} Kursi`}
                variant={outlet.aktif ? 'success' : 'neutral'}
              />
            ) : null}
          </div>
          <p className="m-0 mt-1 text-[12px] leading-[17px] text-neutral-500">
            {subRingkasan}
          </p>
        </div>

        <div className="dashboard-toolbar">
          <Link
            to={linkPeriode}
            data-ui="search"
            className="dashboard-search flex items-center gap-2 rounded-full border border-[#d4d4d4] bg-white px-3 text-[12px] text-neutral-500 hover:border-neutral-400"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden
              className="shrink-0 opacity-60"
            >
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
              <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            Cari transaksi...
          </Link>
          <SegmenPeriode value={periode} onChange={setPeriode} />
          <Link
            to="/transaksi/baru"
            data-ui="create"
            className="dashboard-create inline-flex items-center justify-center gap-1 rounded-full bg-[#171717] font-semibold text-white hover:bg-neutral-800"
          >
            <span aria-hidden>+</span> Transaksi Baru
          </Link>
        </div>
      </header>

      {error ? <Alert tone="error">{pesanError(error)}</Alert> : null}

      {outletLoading || loading || !data || !bundle ? (
        <p className="text-sm text-neutral-600">Memuat ringkasan…</p>
      ) : (
        <>
          <div className="kpi-grid">
            <MetricCard
              dataUi="revenue"
              primary
              title="Pendapatan Hari Ini"
              amount={formatRupiahF2(data.penjualan.pendapatan)}
              note={footnotePendapatan}
              accessory={
                delta ? (
                  <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold leading-4 text-[#166534]">
                    {delta}
                  </span>
                ) : null
              }
            />
            {isPemilik && data.komisiHariIni !== null ? (
              <MetricCard
                dataUi="commission"
                title="Komisi Terkunci"
                amount={formatRupiahF2(data.komisiHariIni)}
                note={
                  <>
                    {jumlahKepala} kepala · {jumlahProdukTerjual} produk · Payroll
                    &amp; Komisi
                  </>
                }
                accessory={<IkonKunciKomisi />}
              />
            ) : (
              <MetricCard
                dataUi="commission"
                title="Transaksi selesai"
                amount={String(data.penjualan.jumlahTransaksi)}
                note="Pada periode terpilih"
                accessory={<IkonTransaksi />}
              />
            )}
            <MetricCard
              dataUi="cash"
              title="Kas Laci (Tunai)"
              amount={
                data.kasIndikatif
                  ? formatRupiahF2(data.kasIndikatif.indikatif)
                  : '—'
              }
              note={
                data.kasIndikatif ? (
                  <>
                    Tunai {formatRupiahF2(data.kasIndikatif.tunaiTransaksi)} − keluar{' '}
                    {formatRupiahF2(data.kasIndikatif.pengeluaran)} ·{' '}
                    <Link to="/tutup-kas" className="underline">
                      Tutup Kas
                    </Link>
                  </>
                ) : (
                  'Perkiraan shift hari ini'
                )
              }
              accessory={<IkonKas />}
            />
          </div>

          <div className="insight-grid">
            <section data-ui="trend" className="panel">
              <GrafikTrenPendapatan
                titik={bundle.tren}
                titikAktifKey={titikAktif?.key ?? null}
                onPilihTitik={setTitikAktif}
                ringkasanMetode={ringkasanHari?.metode}
                jumlahPelanggan={ringkasanHari?.jumlahPelanggan}
                memuatRingkasan={memuatRingkasanHari}
                labelTerpilih={
                  modeTren === 'mingguan' ? 'periode terpilih' : 'hari terpilih'
                }
                petunjuk={
                  modeTren === 'mingguan'
                    ? 'Ketuk minggu untuk rincian'
                    : 'Ketuk hari untuk rincian'
                }
              />
            </section>
            <section data-ui="ranking" className="panel">
              <PanelTopBarberLayanan
                barber={bundle.item.barber}
                layanan={bundle.item.layanan}
              />
            </section>
          </div>

          <RecentTransactionsF2
            rows={data.aktivitas}
            linkSemua={linkPeriode}
            jumlahHariIni={data.penjualan.jumlahTransaksi}
            rataRata={rataRata}
          />
        </>
      )}
    </div>
  )
}
