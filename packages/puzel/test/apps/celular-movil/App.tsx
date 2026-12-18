import * as Linking from 'expo-linking'
import { useEffect } from 'react'
import { sincronizar } from './sincronizar'

const rutasPermitidas = ['/nota/', '/cuenta']
/** Solo abre direcciones de esta app. */
export function rutaDe(url: string): string | null {
  const u = Linking.parse(url)
  const r = `/${u.path ?? ''}`
  return (u.scheme === 'notas' || u.hostname === 'notas.ejemplo.cl') && rutasPermitidas.some((p) => r.startsWith(p)) ? r : null
}
export default function App() {
  const url = Linking.useURL()
  useEffect(() => void sincronizar(), [])
  useEffect(() => {
    if (url) rutaDe(url)
  }, [url])
  return null
}
