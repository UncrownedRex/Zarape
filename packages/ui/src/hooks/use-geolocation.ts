import { useCallback, useState } from "react"

export interface Position {
  latitude: number
  longitude: number
}

/** `idle`: aún no se pide · `asking` · `granted` · `denied`: sin permiso o sin señal. */
export type GeolocationStatus = "idle" | "asking" | "granted" | "denied"

/**
 * Ubicación del teléfono para ordenar las sucursales por cercanía (RF19).
 * No pide permiso sola: `request` va en un botón o al abrir la pantalla que la necesita.
 */
export function useGeolocation(): { position: Position | null; status: GeolocationStatus; request: () => void } {
  const [position, setPosition] = useState<Position | null>(null)
  const [status, setStatus] = useState<GeolocationStatus>("idle")

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("denied")
      return
    }
    setStatus("asking")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ latitude: coords.latitude, longitude: coords.longitude })
        setStatus("granted")
      },
      () => setStatus("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 }
    )
  }, [])

  return { position, status, request }
}
