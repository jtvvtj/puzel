/** next/error: la página de error de Next, en simple. */
export default function ErrorDeNext({ statusCode, title }: { statusCode?: number; title?: string }) {
  return <main style={{ padding: 48 }}><h1>{statusCode ?? "Error"}</h1><p>{title ?? (statusCode === 404 ? "Esta página no existe" : "Algo falló")}</p></main>
}
