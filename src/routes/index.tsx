import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '../auth/RequireAuth'
import { RequireAplikasi, RequirePeran } from '../auth/RequirePeran'
import type { Peran } from '../auth/types'
import { AppLayout } from '../components/layout/AppLayout'
import { NAV_ITEMS } from '../config/navigation'
import { DaftarAkunPage } from '../pages/auth/DaftarAkunPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { LayananPage } from '../pages/master/layanan/LayananPage'
import { ProdukPage } from '../pages/master/produk/ProdukPage'
import { KaryawanPage } from '../pages/master/karyawan/KaryawanPage'
import { OutletPage } from '../pages/master/outlet/OutletPage'
import { KasirPage } from '../pages/transaksi/kasir/KasirPage'
import { RiwayatPage } from '../pages/transaksi/riwayat/RiwayatPage'
import { PelangganPage } from '../pages/pelanggan/PelangganPage'
import { PayrollPage } from '../pages/payroll/PayrollPage'
import { LaporanPage } from '../pages/laporan/LaporanPage'
import { PengeluaranPage } from '../pages/pengeluaran/PengeluaranPage'
import { TutupKasPage } from '../pages/pengeluaran/TutupKasPage'
import { PromoPage } from '../pages/promo/PromoPage'
import { SetelanPage } from '../pages/setelan/SetelanPage'

function AuthShell() {
  return (
    <RequireAuth>
      <RequireAplikasi>
        <Outlet />
      </RequireAplikasi>
    </RequireAuth>
  )
}

function Guard({
  id,
  children,
}: {
  id: string
  children: React.ReactNode
}) {
  const nav = NAV_ITEMS.find((n) => n.id === id)
  if (!nav) throw new Error(`Nav item tidak ditemukan: ${id}`)
  const allowed: Peran[] = nav.peran
  return <RequirePeran allowed={allowed}>{children}</RequirePeran>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/daftar" element={<DaftarAkunPage />} />
      <Route element={<AuthShell />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/dashboard"
            element={
              <Guard id="dashboard">
                <DashboardPage />
              </Guard>
            }
          />
          <Route
            path="/transaksi/baru"
            element={
              <Guard id="transaksi">
                <KasirPage />
              </Guard>
            }
          />
          <Route
            path="/riwayat"
            element={
              <Guard id="riwayat">
                <RiwayatPage />
              </Guard>
            }
          />
          <Route
            path="/pelanggan"
            element={
              <Guard id="pelanggan">
                <PelangganPage />
              </Guard>
            }
          />
          <Route
            path="/layanan"
            element={
              <Guard id="layanan">
                <LayananPage />
              </Guard>
            }
          />
          <Route
            path="/produk-stok"
            element={
              <Guard id="produk-stok">
                <ProdukPage />
              </Guard>
            }
          />
          <Route
            path="/karyawan"
            element={
              <Guard id="karyawan">
                <KaryawanPage />
              </Guard>
            }
          />
          <Route
            path="/payroll-komisi"
            element={
              <Guard id="payroll-komisi">
                <PayrollPage />
              </Guard>
            }
          />
          <Route
            path="/laporan"
            element={
              <Guard id="laporan">
                <LaporanPage />
              </Guard>
            }
          />
          <Route
            path="/tutup-kas"
            element={
              <Guard id="tutup-kas">
                <TutupKasPage />
              </Guard>
            }
          />
          <Route
            path="/pengeluaran"
            element={
              <Guard id="pengeluaran">
                <PengeluaranPage />
              </Guard>
            }
          />
          <Route
            path="/promo"
            element={
              <Guard id="promo">
                <PromoPage />
              </Guard>
            }
          />
          <Route
            path="/setelan"
            element={
              <Guard id="setelan">
                <SetelanPage />
              </Guard>
            }
          />
          <Route
            path="/outlet"
            element={
              <Guard id="outlet">
                <OutletPage />
              </Guard>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
