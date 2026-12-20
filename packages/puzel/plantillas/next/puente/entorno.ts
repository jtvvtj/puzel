/**
 * Lo que la app original leía de process.env en el navegador. Aquí no hay claves: solo la dirección desde donde se abre,
 * con los nombres habituales. Se importa antes que todo lo demás en main.tsx.
 */
const aqui = window.location.origin
export const entorno: Record<string, string | undefined> = {
  NODE_ENV: import.meta.env.MODE === "development" ? "development" : "production",
  ...Object.fromEntries(["APP_URL", "NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_BASE_URL", "NEXT_PUBLIC_URL", "SITE_URL", "BASE_URL", "BETTER_AUTH_URL", "NEXTAUTH_URL", "AUTH_URL"].map((k) => [k, aqui])),
}
;(globalThis as unknown as { __puzelEntorno: typeof entorno }).__puzelEntorno = entorno
