function pesanDariObjek(error: object): string | null {
  if (
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return null
}

function pesanRpcBelumDipasang(message: string): string | null {
  const rpcHilang =
    message.includes('schema cache') ||
    message.includes('PGRST202') ||
    message.includes('Could not find the function')
  if (!rpcHilang) return null

  if (message.includes('fn_set_komisi_sasaran')) {
    return (
      'Komisi per produk gagal disimpan karena fungsi database ' +
      'fn_set_komisi_sasaran belum terpasang. Buka SQL Editor Supabase → ' +
      'jalankan isi supabase/migrations/20261227120000_fn_set_komisi_sasaran.sql, ' +
      'lalu muat ulang halaman.'
    )
  }

  return null
}

export function pesanError(error: unknown): string {
  if (error instanceof Error) {
    const custom = pesanRpcBelumDipasang(error.message)
    return custom ?? error.message
  }
  if (typeof error === 'object' && error !== null) {
    const message = pesanDariObjek(error)
    if (message) {
      const custom = pesanRpcBelumDipasang(message)
      return custom ?? message
    }
  }
  return 'Terjadi kesalahan. Silakan coba lagi.'
}
