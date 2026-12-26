import { useCallback, useEffect, useState } from 'react'
import { pesanError } from '../errors'

/**
 * Memuat data async. `loader` harus referensi stabil (fungsi level-modul)
 * supaya tidak memicu muat ulang tanpa henti.
 */
export function useAsyncData<T>(loader: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await loader()
      setData(result)
      setLoading(false)
    } catch (err) {
      setError(pesanError(err))
      setLoading(false)
    }
  }, [loader])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const result = await loader()
        if (cancelled) return
        setData(result)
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
  }, [loader])

  return { data, loading, error, reload }
}
