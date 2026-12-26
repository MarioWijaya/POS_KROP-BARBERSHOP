import { useCallback, useEffect, useRef, useState } from 'react'
import { pesanError } from '../errors'

type Options = {
  /** Jangan kembali ke loading penuh saat `loader` berubah jika data sudah pernah dimuat. */
  keepStale?: boolean
}

/**
 * Memuat data async. `loader` harus referensi stabil (fungsi level-modul)
 * supaya tidak memicu muat ulang tanpa henti.
 */
export function useAsyncData<T>(
  loader: () => Promise<T>,
  initial: T,
  options?: Options,
) {
  const keepStale = options?.keepStale ?? false
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const pernahSukses = useRef(false)

  const reload = useCallback(async () => {
    const silent = keepStale && pernahSukses.current
    if (!silent) setLoading(true)
    setError(null)
    try {
      const result = await loader()
      setData(result)
      pernahSukses.current = true
      setLoading(false)
    } catch (err) {
      setError(pesanError(err))
      setLoading(false)
    }
  }, [loader, keepStale])

  useEffect(() => {
    let cancelled = false
    const silent = keepStale && pernahSukses.current
    if (!silent) setLoading(true)
    setError(null)
    void (async () => {
      try {
        const result = await loader()
        if (cancelled) return
        setData(result)
        pernahSukses.current = true
        setLoading(false)
      } catch (err) {
        if (cancelled) return
        setError(pesanError(err))
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loader, keepStale])

  return { data, loading, error, reload }
}