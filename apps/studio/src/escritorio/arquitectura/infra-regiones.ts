/**
 * Dónde queda cada región de los proveedores y cada país, para dibujar las franjas del «Mapa global» y estimar la
 * latencia. Coordenadas aproximadas de la ciudad del centro de datos (dato público de cada proveedor) y de la capital o
 * ciudad principal de cada país. No se llama a ningún servicio: es una tabla fija.
 *
 * Latencia estimada (ida y vuelta): la luz en fibra recorre ~200 km por milisegundo y los cables no van en línea recta
 * (se multiplica la distancia por 1,5); se suman ~5 ms de equipos de red. Es un orden de magnitud, no una medición.
 */
import { t } from '@/lib/idioma'

export type Zona = 'na-este' | 'na-centro' | 'na-oeste' | 'mexico' | 'sudamerica' | 'europa' | 'asia' | 'oceania' | 'africa' | 'medio-oriente'
export interface Lugar { ciudad: string; zona: Zona; lat: number; lon: number }

const L = (ciudad: string, zona: Zona, lat: number, lon: number): Lugar => ({ ciudad, zona, lat, lon })
const VIRGINIA = L('Virginia', 'na-este', 38.95, -77.45)
const OHIO = L('Ohio', 'na-este', 40.0, -83.0)
const OREGON = L('Oregon', 'na-oeste', 45.6, -121.2)
const CALIFORNIA = L('California', 'na-oeste', 37.4, -121.9)
const SAO_PAULO = L('São Paulo', 'sudamerica', -23.55, -46.63)
const SANTIAGO = L('Santiago', 'sudamerica', -33.45, -70.67)
const IRLANDA = L('Dublín', 'europa', 53.35, -6.26)
const LONDRES = L('Londres', 'europa', 51.5, -0.12)
const PARIS = L('París', 'europa', 48.86, 2.35)
const FRANKFURT = L('Frankfurt', 'europa', 50.11, 8.68)
const AMSTERDAM = L('Ámsterdam', 'europa', 52.37, 4.9)
const ESTOCOLMO = L('Estocolmo', 'europa', 59.33, 18.07)
const SINGAPUR = L('Singapur', 'asia', 1.35, 103.8)
const SIDNEY = L('Sídney', 'oceania', -33.87, 151.2)
const TOKIO = L('Tokio', 'asia', 35.68, 139.7)
const OSAKA = L('Osaka', 'asia', 34.69, 135.5)
const SEUL = L('Seúl', 'asia', 37.56, 126.97)
const MUMBAI = L('Mumbai', 'asia', 19.07, 72.88)
const HONG_KONG = L('Hong Kong', 'asia', 22.3, 114.2)
const MONTREAL = L('Montreal', 'na-este', 45.5, -73.57)
const TORONTO = L('Toronto', 'na-este', 43.65, -79.38)
const CHICAGO = L('Chicago', 'na-centro', 41.88, -87.63)
const DALLAS = L('Dallas', 'na-centro', 32.78, -96.8)
const IOWA = L('Iowa', 'na-centro', 41.26, -95.86)
const QUERETARO = L('Querétaro', 'mexico', 20.59, -100.39)
const CIUDAD_DEL_CABO = L('Ciudad del Cabo', 'africa', -33.92, 18.42)

/** Región tal como la escribe cada proveedor (AWS, Vercel, Fly, Railway, Render, GCP, Neon, Supabase…). */
const REGIONES: Record<string, Lugar> = {
  // AWS (también Supabase y Neon, que corren en AWS)
  'us-east-1': VIRGINIA, 'us-east-2': OHIO, 'us-west-1': CALIFORNIA, 'us-west-2': OREGON, 'ca-central-1': MONTREAL,
  'sa-east-1': SAO_PAULO, 'mx-central-1': QUERETARO, 'eu-west-1': IRLANDA, 'eu-west-2': LONDRES, 'eu-west-3': PARIS,
  'eu-central-1': FRANKFURT, 'eu-north-1': ESTOCOLMO, 'ap-southeast-1': SINGAPUR, 'ap-southeast-2': SIDNEY,
  'ap-northeast-1': TOKIO, 'ap-northeast-2': SEUL, 'ap-northeast-3': OSAKA, 'ap-south-1': MUMBAI, 'ap-east-1': HONG_KONG,
  'af-south-1': CIUDAD_DEL_CABO,
  // Vercel
  iad1: VIRGINIA, cle1: OHIO, sfo1: CALIFORNIA, pdx1: OREGON, gru1: SAO_PAULO, fra1: FRANKFURT, cdg1: PARIS, lhr1: LONDRES,
  dub1: IRLANDA, arn1: ESTOCOLMO, hnd1: TOKIO, kix1: OSAKA, icn1: SEUL, sin1: SINGAPUR, syd1: SIDNEY, bom1: MUMBAI,
  hkg1: HONG_KONG, cpt1: CIUDAD_DEL_CABO,
  // Fly.io
  iad: VIRGINIA, ewr: L('Nueva Jersey', 'na-este', 40.7, -74.17), ord: CHICAGO, dfw: DALLAS, lax: L('Los Ángeles', 'na-oeste', 34.05, -118.24),
  sjc: CALIFORNIA, sea: L('Seattle', 'na-oeste', 47.6, -122.33), yyz: TORONTO, gru: SAO_PAULO, scl: SANTIAGO,
  bog: L('Bogotá', 'sudamerica', 4.71, -74.07), eze: L('Buenos Aires', 'sudamerica', -34.6, -58.38), qro: QUERETARO,
  gdl: L('Guadalajara', 'mexico', 20.67, -103.35), ams: AMSTERDAM, fra: FRANKFURT, lhr: LONDRES, cdg: PARIS,
  mad: L('Madrid', 'europa', 40.42, -3.7), waw: L('Varsovia', 'europa', 52.23, 21.01), arn: ESTOCOLMO, nrt: TOKIO,
  sin: SINGAPUR, syd: SIDNEY, hkg: HONG_KONG, bom: MUMBAI, jnb: L('Johannesburgo', 'africa', -26.2, 28.05),
  // Railway
  'us-west2': OREGON, 'us-east4': VIRGINIA, 'europe-west4': AMSTERDAM, 'asia-southeast1': SINGAPUR,
  // Render
  oregon: OREGON, ohio: OHIO, virginia: VIRGINIA, frankfurt: FRANKFURT, singapore: SINGAPUR,
  // Google Cloud
  'us-central1': IOWA, 'us-east1': L('Carolina del Sur', 'na-este', 33.2, -80.0), 'us-west1': OREGON,
  'southamerica-east1': SAO_PAULO, 'southamerica-west1': SANTIAGO, 'europe-west1': L('Bélgica', 'europa', 50.47, 3.82),
  'europe-west3': FRANKFURT, 'northamerica-northeast1': MONTREAL, 'asia-northeast1': TOKIO,
}

/** La ciudad en el idioma elegido: «Londres» → «London». */
const enIdioma = (ciudad: string) => t(`pantalla-barrido.ciudad.${ciudad.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ /g, '_')}`)

/** 'aws-us-east-1' (Neon), 'US East (N. Virginia)'… → la región conocida, o null. */
export function lugarDeRegion(region?: string | null): (Lugar & { id: string }) | null {
  if (!region) return null
  const r = region.trim().toLowerCase().replace(/^(aws|gcp|azure)-/, '')
  const x = REGIONES[r] ?? REGIONES[r.replace(/[a-z]$/, '')] // 'us-east-1a' (zona) → 'us-east-1'
  return x ? { ...x, ciudad: enIdioma(x.ciudad), id: region } : null
}

/** El borde (CDN) no está en una región: tiene nodos en casi todos los países. */
export const esGlobal = (region?: string | null) => !!region && /^(global|edge|borde|all|todas)$/i.test(region.trim())

/** Capital o ciudad principal de cada país (código ISO de 2 letras). */
const PAISES: Record<string, [number, number]> = {
  AR: [-34.6, -58.38], BO: [-16.5, -68.15], BR: [-23.55, -46.63], CL: [-33.45, -70.67], CO: [4.71, -74.07], CR: [9.93, -84.08],
  CU: [23.11, -82.37], DO: [18.49, -69.93], EC: [-0.18, -78.47], SV: [13.69, -89.22], GT: [14.63, -90.51], HN: [14.07, -87.19],
  MX: [19.43, -99.13], NI: [12.11, -86.24], PA: [8.98, -79.52], PY: [-25.26, -57.58], PE: [-12.05, -77.04], PR: [18.47, -66.1],
  UY: [-34.9, -56.16], VE: [10.48, -66.9], US: [39.0, -95.0], CA: [43.65, -79.38], ES: [40.42, -3.7], PT: [38.72, -9.14],
  FR: [48.86, 2.35], DE: [52.52, 13.4], IT: [41.9, 12.5], GB: [51.5, -0.12], IE: [53.35, -6.26], NL: [52.37, 4.9],
  BE: [50.85, 4.35], CH: [46.95, 7.45], AT: [48.21, 16.37], PL: [52.23, 21.01], SE: [59.33, 18.07], NO: [59.91, 10.75],
  DK: [55.68, 12.57], FI: [60.17, 24.94], RU: [55.75, 37.62], UA: [50.45, 30.52], TR: [41.01, 28.98], IL: [32.08, 34.78],
  AE: [25.2, 55.27], SA: [24.71, 46.68], EG: [30.04, 31.24], MA: [33.57, -7.59], NG: [6.52, 3.38], KE: [-1.29, 36.82],
  ZA: [-26.2, 28.05], IN: [19.07, 72.88], PK: [24.86, 67.0], CN: [31.23, 121.47], HK: [22.3, 114.2], TW: [25.03, 121.56],
  JP: [35.68, 139.7], KR: [37.56, 126.97], SG: [1.35, 103.8], ID: [-6.2, 106.85], MY: [3.14, 101.69], TH: [13.76, 100.5],
  VN: [10.82, 106.63], PH: [14.6, 120.98], AU: [-33.87, 151.2], NZ: [-36.85, 174.76],
}
export const PAISES_CONOCIDOS = Object.keys(PAISES)
export const lugarDePais = (pais: string): { lat: number; lon: number } | null => {
  const p = PAISES[pais.toUpperCase()]
  return p ? { lat: p[0], lon: p[1] } : null
}

/** Distancia en km sobre la Tierra (haversine). */
export function distanciaKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}
/** Distancia que se supone hasta el nodo de borde más cercano (las redes de borde tienen nodos en casi todos los países). */
export const KM_AL_BORDE = 500
/** Ida y vuelta estimada en ms entre dos puntos: 2 × distancia × 1,5 ÷ 200 km/ms + 5 ms. */
export const idaYVuelta = (km: number) => Math.round((2 * km * 1.5) / 200 + 5)
