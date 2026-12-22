// La app no declara infraestructura: solo conoce estas direcciones, configuradas a mano en cada panel.
export const API = 'https://tienda-api-production.up.railway.app'
export const SUPABASE_URL = 'https://abcdefghijklmnop.supabase.co'
export const FIREBASE_DB = 'https://tienda-demo-default-rtdb.firebaseio.com'
export const IMAGENES = 'https://d111111abcdef8.cloudfront.net'
export const REPORTES = 'https://a1b2c3d4e5.execute-api.us-east-1.amazonaws.com/prod/reportes'
export const ADMIN = 'https://tienda-admin.vercel.app'

export async function productos() {
  const r = await fetch(`${API}/productos`)
  return r.json()
}

export async function opiniones(producto) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/opiniones?producto=eq.${encodeURIComponent(producto)}`, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
  })
  return r.json()
}

export async function visitas() {
  const r = await fetch(`${FIREBASE_DB}/visitas.json`)
  return r.json()
}

export async function reporteDelDia() {
  const r = await fetch(REPORTES)
  return r.json()
}

export const foto = (clave) => `${IMAGENES}/${clave}.webp`
