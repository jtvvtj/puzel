/**
 * La Tienda de conexiones: lo que se le puede agregar a TU app (cobrar, mandar correos, enviar paquetes, IA…), al estilo
 * de la tienda de plugins de Shopify. Es distinta de «Conectar», que trata de las cuentas que usa Puzel y su IA (dónde
 * publicar, bases de datos). El catálogo lo entrega el motor (GET /conexiones, de data/conexiones/conexiones.yml) y
 * «Agregar a tu app» copia el adaptador a la app abierta (POST /conexiones/agregar; formato en docs/adaptadores.md).
 */
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Search } from '@/components/icons'
import { Dicho, entrada, Espera, Etiqueta, Hoja, useMiApp } from '@/components/piezas-ui'
import { Selector } from '@/components/Selector'
import { btn, Button, Dialog } from '@/components/ui'
import { enumerar, localeDe, useIdioma, useT } from '@/lib/idioma'
import { pedir, textoDe, useDatos } from '@/lib/taller'
import { IconoConexion } from './IconoConexion'
import { Bandera, IconoTipo } from './tienda-visual'
import { TusCuentas } from './TusCuentas'

interface Clave { nombre: string; obligatoria: boolean; secreta: boolean; explica: string; forma?: number | null }
export interface Conexion {
  id: string
  nombre: string
  categoria: string
  paises: string[]
  que_hace: string
  acceso: string[]
  gratis: 'si' | 'no' | 'sin_confirmar'
  como_probar: string
  requisitos: string
  condiciones: string
  docs: string | null
  mcp: { tipo: 'remoto' | 'local'; donde: string; fuente: string } | null
  verificado: 'si' | 'parcial' | 'no'
  logo: string
  /** ícono público de su sitio (archivo en data/conexiones/iconos) y si pide fondo; null = logo oficial o iniciales */
  icono?: string | null
  icono_tono?: 'oscuro' | 'claro' | null
  adaptador: { claves: Clave[]; formas?: number; uso: string } | null
  /** ids de otras conexiones del catálogo que sirven mientras tanto (agregadores, pasarelas, marketplaces) */
  alternativas?: string[]
}
interface Catalogo { revisado: string; aviso: string; categorias: string[]; paises: string[]; conexiones: Conexion[] }
interface Agregado { archivo: string; ejemplo: string; yaEstaba: boolean }

const abrirEnlace = (u: string) => (window.puzelEscritorio?.abrirEnlace ? window.puzelEscritorio.abrirEnlace(u) : void window.open(u, '_blank', 'noopener,noreferrer'))
const sinTilde = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** El país de la persona, por la región del idioma del sistema (es-CL → CL), sin preguntar. Vacío si no se sabe. */
export function paisDelSistema(langs: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]): string {
  for (const l of langs) {
    const r = /^[a-z]{2,3}[-_]([A-Za-z]{2})\b/.exec(l)?.[1]
    if (r) return r.toUpperCase()
  }
  return ''
}
/** Tiene que firmar contrato o pedir alta como empresa. */
export const conContrato = (c: Pick<Conexion, 'acceso'>) => c.acceso.includes('acuerdo_comercial')
/** Además, no tiene una conexión pública para probar por tu cuenta (ni clave, ni OAuth, ni MCP): se pide a la empresa. */
export const noPublica = (c: Pick<Conexion, 'acceso'>) => conContrato(c) && c.acceso.every((a) => a === 'acuerdo_comercial' || a === 'programa_oficial')

/** De a cuántas tarjetas se muestran (con cientos de conexiones, el resto aparece con «Ver más»). */
const TANDA = 60

/** Nombre del país en el idioma de la pantalla («global» = sirve en todas partes). */
function usePais() {
  const t = useT()
  const idioma = useIdioma((s) => s.idioma)
  return useMemo(() => {
    const dn = new Intl.DisplayNames([localeDe(idioma)], { type: 'region' })
    return (p: string) => (p === 'global' ? t('tienda.pais.global') : dn.of(p) ?? p)
  }, [idioma, t])
}

export function TiendaPage() {
  const t = useT()
  const pais = usePais()
  const { ver } = useSearch({ strict: false }) as { ver?: string }
  const ir = useNavigate()
  const { datos, error, otraVez } = useDatos<Catalogo>('/conexiones')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [donde, setDonde] = useState('')
  const [cuantas, setCuantas] = useState(TANDA)
  const mio = useMemo(() => paisDelSistema(), [])
  // sin país elegido, primero las del país de la persona; después las de todo el mundo; luego el resto
  const primero = donde || (datos?.paises.includes(mio) ? mio : '')
  const lista = useMemo(() => {
    if (!datos) return []
    const b = sinTilde(q.trim())
    const rango = (c: Conexion) => (primero && c.paises.includes(primero) ? 0 : c.paises.includes('global') ? 1 : 2)
    return datos.conexiones
      .filter((c) => (!cat || c.categoria === cat) && (!donde || c.paises.includes(donde) || (donde !== 'global' && c.paises.includes('global'))) && (!b || sinTilde(`${c.nombre} ${c.que_hace}`).includes(b)))
      // dentro de cada grupo, primero las que se agregan solas, y luego por nombre
      .sort((a, b) => rango(a) - rango(b) || Number(!!b.adaptador) - Number(!!a.adaptador) || a.nombre.localeCompare(b.nombre))
  }, [datos, q, cat, donde, primero])
  const filtrar = (f: () => void) => (f(), setCuantas(TANDA))
  const abierta = datos?.conexiones.find((c) => c.id === ver) ?? null
  const abrir = (id?: string) => void ir({ to: '/conexiones', search: id ? { ver: id } : {}, replace: true })
  return (
    <Hoja titulo={t('tienda.titulo')} bajada={t('tienda.bajada')}>
      <TusCuentas />
      <div>
        <h2 className="text-lg font-semibold">{t('correo.cuentas.para_tu_app')}</h2>
        <p className="text-muted-foreground">
          {t('tienda.distinta_de_conectar')} <Link to="/conectar" className="text-enlace underline-offset-2 hover:underline">{t('tienda.ir_a_conectar')}</Link>
        </p>
      </div>
      {error && <Dicho der={<Button size="md" onClick={otraVez}>{t('tienda.reintentar')}</Button>}>{error}</Dicho>}
      {!datos && !error && <Espera>{t('tienda.cargando')}</Espera>}
      {datos && (
        <>
          <div role="search" className="flex flex-wrap items-center gap-3">
            <label className="relative min-w-60 flex-[2_1_260px]">
              <span className="sr-only">{t('tienda.buscar_etiqueta')}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input type="search" value={q} onChange={(e) => filtrar(() => setQ(e.target.value))} placeholder={t('tienda.buscar_placeholder')} className={`${entrada} pl-9`} />
            </label>
            <Selector etiqueta={t('tienda.filtro.categoria')} valor={cat} onCambio={(v) => filtrar(() => setCat(v))} opciones={[{ valor: '', texto: t('tienda.filtro.todas_categorias'), icono: <IconoTipo tipo="" /> }, ...datos.categorias.map((k) => ({ valor: k, texto: t(`tienda.categoria.${k}`), icono: <IconoTipo tipo={k} /> }))]} anchoMenu={240} />
            <Selector etiqueta={t('tienda.filtro.pais')} valor={donde} onCambio={(v) => filtrar(() => setDonde(v))} opciones={[{ valor: '', texto: t('tienda.filtro.todos_paises'), icono: <Bandera pais="" /> }, ...datos.paises.map((p) => ({ valor: p, texto: pais(p), icono: <Bandera pais={p} /> })).sort((a, b) => Number(b.valor === 'global') - Number(a.valor === 'global') || Number(b.valor === mio) - Number(a.valor === mio) || a.texto.localeCompare(b.texto))]} anchoMenu={260} />
          </div>
          <p role="status" className="text-sm text-muted-foreground">{t('tienda.cuantas', { n: lista.length })}{primero && !donde ? ` · ${t('tienda.primero_de', { pais: pais(primero) })}` : ''}</p>
          {lista.length === 0 ? (
            <p className="rounded-xl bg-card p-6 text-muted-foreground">{t('tienda.ninguna')}</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lista.slice(0, cuantas).map((c) => (
                <li key={c.id}>
                  <Tarjeta c={c} alAbrir={() => abrir(c.id)} />
                </li>
              ))}
            </ul>
          )}
          {lista.length > cuantas && (
            <div className="flex justify-center">
              <Button size="md" onClick={() => setCuantas((n) => n + TANDA)}>{t('tienda.ver_mas', { n: Math.min(TANDA, lista.length - cuantas), total: lista.length - cuantas })}</Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t('tienda.revisado', { fecha: datos.revisado })} {datos.aviso}</p>
        </>
      )}
      <Detalle c={abierta} todas={datos?.conexiones ?? []} alAbrir={abrir} alCerrar={() => abrir()} />
    </Hoja>
  )
}

/** En la tarjeta, con muchos países solo dice cuántos; en la ficha (`completa`) los nombra todos. */
function Etiquetas({ c, completa = false }: { c: Conexion; completa?: boolean }) {
  const t = useT()
  const pais = usePais()
  return (
    <span className="flex flex-wrap gap-1.5">
      {c.adaptador && <Etiqueta azul>{t('tienda.etiqueta.se_agrega')}</Etiqueta>}
      {completa ? (
        // la lista entera de países se parte en renglones: en una ventana angosta no cabe en uno
        <span className="rounded-md bg-[var(--boton-gris)] px-2 py-0.5 text-[13px] text-muted-foreground">{enumerar(c.paises.map(pais))}</span>
      ) : (
        <Etiqueta>{c.paises.length > 3 ? t('tienda.etiqueta.paises', { n: c.paises.length }) : enumerar(c.paises.map(pais))}</Etiqueta>
      )}
      {c.gratis === 'si' && <Etiqueta>{t('tienda.etiqueta.gratis')}</Etiqueta>}
      {conContrato(c) && <Etiqueta>{t('tienda.etiqueta.contrato_empresa')}</Etiqueta>}
    </span>
  )
}

function Tarjeta({ c, alAbrir }: { c: Conexion; alAbrir: () => void }) {
  const t = useT()
  return (
    <button type="button" onClick={alAbrir} aria-label={t('tienda.ver_aria', { nombre: c.nombre })} className="flex h-full w-full flex-col gap-3 rounded-xl bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      <span className="flex items-center gap-3">
        <IconoConexion c={c} />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{c.nombre}</span>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><IconoTipo tipo={c.categoria} className="size-3.5" />{t(`tienda.categoria.${c.categoria}`)}</span>
        </span>
      </span>
      <span className="flex-1"><span className="line-clamp-3 text-[15px] text-foreground/85">{c.que_hace}</span></span>
      <Etiquetas c={c} />
    </button>
  )
}

function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="font-semibold">{titulo}</h3>
      <div className="text-foreground/85">{children}</div>
    </section>
  )
}

function Listo({ r }: { r: Agregado }) {
  const t = useT()
  return (
    <Dicho tono="azul" titulo={t(r.yaEstaba ? 'tienda.agregada.al_dia' : 'tienda.agregada.titulo')} der={<Link to="/mi/terminar" search={{ pestana: 'obligatorio' }} className={btn({ size: 'md' })}>{t('tienda.agregada.ver_terminar')}</Link>}>
      {t('tienda.agregada.texto', { archivo: r.archivo, ejemplo: r.ejemplo })}
    </Dicho>
  )
}

/** El recuadro de las que piden contrato de empresa: qué hay que pedir y, mientras tanto, por dónde usarla. */
function Contrato({ c, todas, alAbrir, agregar, yendo, hecho }: { c: Conexion; todas: Conexion[]; alAbrir: (id: string) => void; agregar: (id: string) => void; yendo: string; hecho: { id: string; r: Agregado } | null }) {
  const t = useT()
  const { app } = useMiApp()
  const privada = noPublica(c)
  const alts = (c.alternativas ?? []).map((id) => todas.find((x) => x.id === id)).filter((x): x is Conexion => !!x)
  return (
    <section aria-labelledby={`contrato-${c.id}`} className="space-y-3 rounded-xl bg-aviso/10 px-5 py-4">
      <h3 id={`contrato-${c.id}`} className="font-semibold">{t(privada ? 'tienda.contrato.titulo_privada' : 'tienda.contrato.titulo_mixta')}</h3>
      <p className="text-sm text-muted-foreground">{t(privada ? 'tienda.contrato.explica_privada' : 'tienda.contrato.explica_mixta')}</p>
      <div>
        <h4 className="text-sm font-semibold">{t('tienda.contrato.que_pedir')}</h4>
        <p className="text-foreground/85">{c.requisitos}</p>
      </div>
      {alts.length > 0 ? (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">{t('tienda.contrato.mientras_tanto')}</h4>
          <ul className="space-y-2">
            {alts.map((a) => (
              <li key={a.id} className="space-y-2">
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-fondo px-3 py-2">
                  <button type="button" onClick={() => alAbrir(a.id)} aria-label={t('tienda.ver_aria', { nombre: a.nombre })} className="flex min-w-0 flex-[1_1_220px] items-center gap-3 rounded-md text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    <IconoConexion c={a} tam="sm" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-enlace">{a.nombre}</span>
                      <span className="line-clamp-2 block text-sm text-muted-foreground">{a.que_hace}</span>
                    </span>
                  </button>
                  {a.adaptador && app && (
                    <Button size="md" variant="primary" disabled={!!yendo} onClick={() => agregar(a.id)}>{yendo === a.id ? t('tienda.agregando') : t('tienda.agregar_a', { nombre: app.nombre })}</Button>
                  )}
                </div>
                {hecho?.id === a.id && <Listo r={hecho.r} />}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        privada && <p className="text-sm text-muted-foreground">{t('tienda.contrato.sin_alternativas')}</p>
      )}
    </section>
  )
}

function Detalle({ c, todas, alAbrir, alCerrar }: { c: Conexion | null; todas: Conexion[]; alAbrir: (id: string) => void; alCerrar: () => void }) {
  const t = useT()
  const { app } = useMiApp()
  const [hecho, setHecho] = useState<{ id: string; r: Agregado } | null>(null)
  const [mal, setMal] = useState('')
  const [yendo, setYendo] = useState('')
  const listo = hecho && c && hecho.id === c.id ? hecho.r : null
  const agregar = (id: string) => {
    if (!app) return
    setMal('')
    setYendo(id)
    void pedir<Agregado>('/conexiones/agregar', { app: app.id, id }).then(
      (r) => (setHecho({ id, r }), setYendo('')),
      (e) => (setMal(textoDe(e)), setYendo('')),
    )
  }
  const cuerpo = useRef<HTMLDivElement>(null)
  const respuesta = useRef<HTMLDivElement>(null)
  // al pasar de una ficha a otra se parte desde arriba, y al agregar se muestra el resultado, que queda al final
  // (con llaves: en Chrome nuevo scrollTo devuelve una promesa y React la tomaría como limpieza)
  useEffect(() => {
    cuerpo.current?.parentElement?.scrollTo(0, 0)
  }, [c?.id])
  useEffect(() => {
    if (mal || listo) respuesta.current?.scrollIntoView({ block: 'nearest' })
  }, [mal, listo])
  const pie = c && (c.docs || c.adaptador) && (
    <>
      {c.docs && (
        <Button size="md" variant={c.adaptador ? 'ghost' : 'primary'} onClick={() => abrirEnlace(c.docs!)}>
          {c.adaptador ? t('tienda.docs_oficial') : t('tienda.ver_guia')} <ArrowUpRight />
        </Button>
      )}
      {c.adaptador && (app ? (
        <Button size="md" variant="primary" disabled={!!yendo} onClick={() => agregar(c.id)}>{yendo === c.id ? t('tienda.agregando') : t('tienda.agregar_a', { nombre: app.nombre })}</Button>
      ) : (
        <span className="text-sm text-muted-foreground">{t('tienda.sin_app')}</span>
      ))}
    </>
  )
  return (
    <Dialog open={!!c} onClose={() => (setMal(''), alCerrar())} title={c?.nombre ?? ''} className="max-w-2xl" footer={pie || undefined}>
      {c && (
        <div ref={cuerpo} className="space-y-5 px-6 pb-6 [overflow-wrap:anywhere]">
          <div className="flex items-start gap-3">
            <IconoConexion c={c} tam="lg" />
            <div className="min-w-0 space-y-2">
              <p className="text-[15px]">{c.que_hace}</p>
              <Etiquetas c={c} completa />
            </div>
          </div>
          {c.categoria === 'ia' && <Dicho tono="aviso">{t('tienda.aviso_ia')}</Dicho>}
          <Parte titulo={t('tienda.detalle.probar')}>{c.como_probar}</Parte>
          {conContrato(c) ? <Contrato c={c} todas={todas} alAbrir={alAbrir} agregar={agregar} yendo={yendo} hecho={hecho} /> : <Parte titulo={t('tienda.detalle.requisitos')}>{c.requisitos}</Parte>}
          <Parte titulo={t('tienda.detalle.condiciones')}>{c.condiciones}</Parte>
          {c.mcp && <Parte titulo={t('tienda.detalle.mcp')}>{t(c.mcp.tipo === 'remoto' ? 'tienda.detalle.mcp_remoto' : 'tienda.detalle.mcp_local', { donde: c.mcp.donde })}</Parte>}
          {c.adaptador && (
            <Parte titulo={t('tienda.detalle.claves')}>
              <p className="mb-2 text-sm text-muted-foreground">{t('tienda.detalle.claves_explica')}</p>
              {!!c.adaptador.formas && <p className="mb-2 text-sm">{t('tienda.detalle.formas', { total: c.adaptador.formas })}</p>}
              <ul className="space-y-2">
                {c.adaptador.claves.map((k) => (
                  <li key={k.nombre} className="rounded-lg bg-fondo px-3 py-2">
                    <span className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-[13px]">{k.nombre}</code>
                      {k.secreta && <Etiqueta>{t('tienda.detalle.secreta')}</Etiqueta>}
                      {k.forma ? <Etiqueta>{t('tienda.detalle.forma', { n: k.forma })}</Etiqueta> : !k.obligatoria && <Etiqueta>{t('tienda.detalle.opcional')}</Etiqueta>}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{k.explica}</span>
                  </li>
                ))}
              </ul>
            </Parte>
          )}
          {c.verificado !== 'si' && <p className="text-sm text-muted-foreground">{t('tienda.detalle.sin_confirmar')}</p>}
          {(mal || listo) && (
            <div ref={respuesta} className="space-y-5">
              {mal && <Dicho>{mal}</Dicho>}
              {listo && <Listo r={listo} />}
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
