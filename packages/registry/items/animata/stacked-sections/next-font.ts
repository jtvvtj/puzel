/* Stub de next/font/google para el registry (sin Next.js): devuelve clases vacías y la fuente del sistema. */
type FontOptions = { weight?: string | string[]; subsets?: string[]; variable?: string; display?: string; style?: string | string[] }
const stub = (_opts?: FontOptions) => ({ className: '', variable: '', style: { fontFamily: 'inherit' } })
export const Inter = stub
export const Space_Grotesk = stub
