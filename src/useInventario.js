import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchAll } from './api'

const REFRESH = (Number(import.meta.env.VITE_REFRESH_SECONDS) || 15) * 1000

// Lee las planillas periódicamente para mantener los datos sincronizados
// entre todos los dispositivos (casi en tiempo real).
export function useInventario() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const activo = useRef(true)

  const refrescar = useCallback(async () => {
    setCargando(true)
    try {
      const d = await fetchAll()
      if (activo.current) { setData(d); setError(null) }
    } catch (e) {
      if (activo.current) setError(e.message || String(e))
    } finally {
      if (activo.current) setCargando(false)
    }
  }, [])

  useEffect(() => {
    activo.current = true
    refrescar()
    const id = setInterval(() => { if (!document.hidden) refrescar() }, REFRESH)
    const onVis = () => { if (!document.hidden) refrescar() }
    document.addEventListener('visibilitychange', onVis)
    return () => { activo.current = false; clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [refrescar])

  return { data, setData, error, cargando, refrescar }
}
