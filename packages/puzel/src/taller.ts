/**
 * El taller: crear una app sin saber programar. La página «Crear» del Studio le habla a este proceso (solo en esta
 * máquina) y él arma el pedido con las respuestas, lanza el agente que la persona ya tiene, cuenta el avance en palabras
 * simples, muestra la app andando con correos y pagos de mentira, y explica cómo publicarla. Publicar nunca lo hace él.
 *
 * Cada app es una carpeta normal en ~/Puzel (o PUZEL_TALLER). Su avance, su gasto, su conversación y sus versiones viven
 * aparte, en ~/Puzel/.puzel: el asistente escribe en la carpeta de la app y no debe poder cambiar lo que Puzel decide.
 */
import { dondeEnSimple } from './comprobar/pantalla'
import { ponerIdioma, t as tr } from './idioma'
import { anotarTiempo, avanceDe, type Proceso, type Tiempo } from './tiempos'
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { cp, rm } from 'node:fs/promises'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { safeTarget } from './add'
import { abrirPuente, ADMIN, App, cerradas, comando, entornoLimpio, puedeEncerrar, Servicios } from './comprobar/arnes'
import { codigoDe, enlacesDe, sinEnlaces } from './comprobar/codigo'
import { CIERRE, CONTRATOS, pedidoDe } from './contratos'
import { AGENT_INSTRUCTIONS } from './agent'
import { entradaCodex, entradaDeMentira, fallaCodex, modelosCodex, RED_CODEX } from './codex'
import { atenderCorte, leyoCorreo, quitarMarca } from './correo-leido'
import { configDe, encerrarAgente, noAisla, sePuedeAislar, sinEncerrar, UNA_VEZ, type Encerrado } from './encierro-agente'
import { conGit } from './git-encierro'
import { readEstado, updateEstado } from './estado'
import { explicarFalla, sinSecretos, sumarRegistro } from './falla-asistente'
import { fold } from './lexicon'
import { CLAUDE, modelosOpencode, type Modelo } from './modelos'
import { esLocal, iaLocalDe, modelosLocales } from './ia-local'
import { AGENT_LABEL, detectAgents, prepareProject, type AgentName } from './open'
import { diagnosticar, enSimple, presupuestar, soloRasgos, type Diagnostico } from './diagnostico'
import { anotarMedida, arreglos, avisoDurante, avisoInicial, cobroDe, esperado, GASTO_CERO, pagaPorUso, preguntaTope, QUE_ES_EL_COBRO, resumen, TOPE, type Gasto } from './gasto'
import type { Preparada, TipoBase } from './partir'
import { aceptarCambio, esqueleto, guardarInventario, leerInventario, loPerdido, type Falta } from './partir/inventario'
import { ARCHIVO_TEXTOS, ARCHIVO_TRADUCIDOS, pedidoTextos, ponerTextos, sacarTextos } from './partir/textos'
import { comprobar, reglas, tipoDe, TIPOS } from './reglas'
import { anotarCopia, copiarAGitHub, cuentas, leerCopia, NoCopia } from './copia'
import { revisar as revisarComputador, type Revision } from './doctor'
import { ponerLetra } from './pintar'
import { fotoDeSitio, hecha, hechas, imagenDelReadme } from './hechas'
import { Puzel } from './index'
import { mapaDe, queFalta, revisarApp } from './pantallas'
import { buscar as buscarArchivos, escribir, huellaDe, leer as leerArchivo, listar, portada } from './archivos'
import { abiertaDe, abiertas, anotar, conversacionesDe, quitar } from './abiertas'
import { paquetesDeclarados, paqueteQueFalta, paquetesSinInstalar } from './paquetes-app'
import { Vigia } from './vigia'
import { correr as correrGit, GitError } from './git'
import * as L from './linea-tiempo'
import { fijasQueVolvieron } from './ciber/repetir'
import { conMisReglas, NoSeGuarda, olvidarApp, RESERVADOS } from './mis-reglas/datos'
import { archivosDeVersion, archivosEntre, asegurarRepo, borrarVersiones, guardarCopia, cambiados, cambio, deshacerSolo, diferenciaEntre, renglonesNuevos, reponerPunto, fotoDe, guardarVersion, versiones, volverA, type CambioConfigIA } from './versiones'
import type { IA } from './equipo/cuaderno'
import { carpetaCuidado, cuidar, retomarCuidado, type Cuidado } from './equipo/cuidado'
import type { FinTurno, Manos, MotorEquipo } from './equipo/motor'

type Tipo = (typeof TIPOS)[number] | 'pagina' | 'otra'
export const QUE_HACER: Record<Exclude<Tipo, 'otra'>, { titulo: string; ejemplo: string; frase: string }> = {
  pagina: { get titulo() { return tr('taller.que_hacer.pagina.titulo') }, get ejemplo() { return tr('taller.que_hacer.pagina.ejemplo') }, frase: 'página web de presentación' },
  tienda: { get titulo() { return tr('taller.que_hacer.tienda.titulo') }, get ejemplo() { return tr('taller.que_hacer.tienda.ejemplo') }, frase: 'tienda en línea' },
  reservas: { get titulo() { return tr('taller.que_hacer.reservas.titulo') }, get ejemplo() { return tr('taller.que_hacer.reservas.ejemplo') }, frase: 'reservas de horas y entradas para eventos, en Santiago de Chile' },
  aprendizaje: { get titulo() { return tr('taller.que_hacer.aprendizaje.titulo') }, get ejemplo() { return tr('taller.que_hacer.aprendizaje.ejemplo') }, frase: 'aprender con cursos, tarjetas, pruebas y certificados' },
  contenido: { get titulo() { return tr('taller.que_hacer.contenido.titulo') }, get ejemplo() { return tr('taller.que_hacer.contenido.ejemplo') }, frase: 'diario digital con artículos y boletín por correo' },
  chat: { get titulo() { return tr('taller.que_hacer.chat.titulo') }, get ejemplo() { return tr('taller.que_hacer.chat.ejemplo') }, frase: 'red social con chat' },
  suscripciones: { get titulo() { return tr('taller.que_hacer.suscripciones.titulo') }, get ejemplo() { return tr('taller.que_hacer.suscripciones.ejemplo') }, frase: 'servicio por suscripción para ordenar los proyectos de una empresa' },
  archivos: { get titulo() { return tr('taller.que_hacer.archivos.titulo') }, get ejemplo() { return tr('taller.que_hacer.archivos.ejemplo') }, frase: 'guardar archivos y fotos, y compartirlos' },
  ia: { get titulo() { return tr('taller.que_hacer.ia.titulo') }, get ejemplo() { return tr('taller.que_hacer.ia.ejemplo') }, frase: 'asistente con IA para atender a la clientela' },
  salud: { get titulo() { return tr('taller.que_hacer.salud.titulo') }, get ejemplo() { return tr('taller.que_hacer.salud.ejemplo') }, frase: 'fichas de pacientes para una clínica' },
  contabilidad: { get titulo() { return tr('taller.que_hacer.contabilidad.titulo') }, get ejemplo() { return tr('taller.que_hacer.contabilidad.ejemplo') }, frase: 'contabilidad con pagos a proveedores, en pesos chilenos' },
  delivery: { get titulo() { return tr('taller.que_hacer.delivery.titulo') }, get ejemplo() { return tr('taller.que_hacer.delivery.ejemplo') }, frase: 'delivery de comida a domicilio con mapa, en Santiago de Chile' },
  juego: { get titulo() { return tr('taller.que_hacer.juego.titulo') }, get ejemplo() { return tr('taller.que_hacer.juego.ejemplo') }, frase: 'juego de batalla naval por turnos entre dos personas' },
  video: { get titulo() { return tr('taller.que_hacer.video.titulo') }, get ejemplo() { return tr('taller.que_hacer.video.ejemplo') }, frase: 'videos: subirlos, verlos y compartirlos' },
  celular: { get titulo() { return tr('taller.que_hacer.celular.titulo') }, get ejemplo() { return tr('taller.que_hacer.celular.ejemplo') }, frase: 'app de celular para tomar notas con fotos, con su servidor y una página web para crear la cuenta' },
}
export const ESTILOS = {
  claro: { get titulo() { return tr('taller.estilos.claro.titulo') }, pedido: 'Estilo claro y tranquilo: fondo claro, mucho aire, un solo color de acento.' },
  alegre: { get titulo() { return tr('taller.estilos.alegre.titulo') }, pedido: 'Estilo alegre y colorido, con buen contraste y letra grande.' },
  elegante: { get titulo() { return tr('taller.estilos.elegante.titulo') }, pedido: 'Estilo elegante, con fondo oscuro, letra clara y detalles finos.' },
} as const

/**
 * Modelos que se ofrecen: gratis primero, después los del plan OpenCode Go, los de Claude (src/modelos.ts) y los de la
 * cuenta de ChatGPT (codex.ts). Los de este computador (ia-local) van por OpenCode, al final de los suyos. La lista de OpenCode sale del propio programa y se recuerda unos minutos; solo se acepta un modelo que esté en ella.
 */
const MODELOS: Partial<Record<AgentName, Modelo[]>> = {
  get opencode() {
    return [...modelosOpencode(() => entornoAgente()), ...modelosLocales()]
  },
  claude: CLAUDE,
  get codex() {
    return modelosCodex()
  },
}
/** En qué orden se ofrecen: Codex al final, para que nunca quede elegido solo si hay otra IA. */
const ORDEN: AgentName[] = ['opencode', 'claude', 'codex']

const listaPasos = (...claves: string[]): string[] => {
  const a: string[] = []
  claves.forEach((clave, i) => Object.defineProperty(a, i, { get: () => tr(clave), enumerable: true }))
  a.length = claves.length
  return a
}
export const PASOS = listaPasos('taller.pasos.preparo_base', 'taller.pasos.escribo_servidor', 'taller.pasos.hago_paginas', 'taller.pasos.reviso_funcione', 'taller.pasos.pruebo_mucha_gente')
/** Los mismos cinco, cuando se parte de una app que ya existe. */
export const PASOS_BASE = listaPasos('taller.pasos_base.copio_original', 'taller.pasos_base.paso_textos', 'taller.ahora.conecto_datos', 'taller.pasos_base.reviso_falte', 'taller.pasos.pruebo_mucha_gente')
/**
 * Los pasos que ve la persona, con su índice: una sola fuente para la lista y la tarjeta de «Tu app», la barra de abajo
 * («paso 1 de 5») y el cálculo de lo que falta. Una página sola no tiene servidor.
 */
export function etapasDe(p: { base?: unknown; origen?: unknown; tipo: string }): { texto: string; paso: number }[] {
  const l = p.base || p.origen ? PASOS_BASE : PASOS
  return l.map((texto, paso) => ({ texto, paso })).filter((x) => p.tipo !== 'pagina' || x.paso !== 1)
}
/** Qué está haciendo la IA en este turno. */
type Etapa = 'crear' | 'cambiar' | 'textos' | 'conectar' | 'arreglar' | 'equipo'
/** Un turno de dos IA en equipo (equipo/motor.ts): qué IA, si solo mira, y a quién se le cuenta cómo terminó. */
interface Turno { ia: IA; soloLeer: boolean; /** lo de la app que ve y no puede cambiar */ noTocar: string[]; alPartir: (pid: number) => void; alDecir: (linea: string) => void; fin: (f: FinTurno) => void }
export interface Mensaje { de: 'tu' | 'puzel'; texto: string; cuando: string; /** versión con que quedó la app después de este mensaje */ version?: string }
export type Fase = 'trabajando' | 'probando' | 'lista' | 'con_pendientes' | 'detenida' | 'fallo'
export interface Proyecto {
  /** la app terminada se parece poco a la copia que eligió: cuánto (0 a 100) y a qué versión volver */
  distinta?: { parecido: number; copia: string } | null
  /** una carpeta tuya, abierta donde está: Puzel no la hizo */
  abierta?: boolean
  id: string
  nombre: string
  tipo: Tipo
  agente: AgentName
  modelo: string
  creado: string
  fase: Fase
  /** último paso empezado (índice de PASOS) */
  paso: number
  /** qué está haciendo, en una frase */
  ahora: string
  reglas: { cumple: number; total: number } | null
  costo: number
  tokens: number
  cambios: string[]
  error: string
  /** lo técnico de la última vez que falló el asistente, sin claves ni rutas y acotado (falla-asistente.ts) */
  falla?: string
  /** alguna vez compiló: se puede abrir y cambiar aunque el último cambio haya quedado a medias */
  hecha: boolean
  /** el cambio pedido que todavía no termina bien */
  aMedias: string
  /** el asistente lleva rato sin dar señales */
  lento: boolean
  /** la app abierta de la que partió */
  base?: Preparada
  /** lo que eligió la persona, aunque la copia todavía no resulte: reintentar es repetir esto, nunca otra cosa */
  origen?: { repo: string; pista: string; idioma: 'suyo' | 'es' }
  /** ya se hizo el primer guardado de Git de la copia («Copia de dueño/repo») */
  copiaGuardada?: boolean
  etapa?: Etapa
  gasto: Gasto
  /** lo normal para una app así (null: todavía no se sabe) y hasta dónde llega sin preguntar, en dólares */
  esperado: number | null
  tope: number
  /** se detuvo para preguntar si sigue gastando */
  /** gasto: llegó al tope. copia: la copia sin IA está hecha y la persona tiene que decir si es la que quería */
  pausa?: 'gasto' | 'copia' | ''
  /** lo que se dice del uso antes de empezar */
  alEmpezar?: string
  /** cómo quedó la copia sin IA: lo que se ve, lo que falta y los errores; con eso se calcula el presupuesto */
  diagnostico?: Diagnostico | null
  /** cuándo dijo «Arreglarla» (ms): al terminar se anota lo que tardó y costó de verdad */
  arregloDesde?: number
  /** lo que faltó o se ve mal en la última revisión */
  detalles: Falta[]
  /** cuántas veces seguidas se mandó a arreglar sola */
  vueltas: number
  /** un cambio hecho que la persona todavía no acepta: cómo estaba antes y cómo queda */
  porAceptar?: { antes: string; ahora: string } | null
  /** versión de antes del cambio en curso */
  antesDe?: string
  /** es una copia para probar un cambio en esta app: no sale en la lista y se borra al decidir */
  pruebaDe?: string
  /** qué está haciendo (copiar, crear, arreglar, cambiar, volver), y cuándo empezó y terminó cada paso: con eso se estima cuánto falta */
  proceso?: Proceso
  tiempos?: Tiempo[]
}
export interface NuevaApp {
  tipo: Exclude<Tipo, 'otra'>
  nombre: string
  descripcion: string
  estilo: keyof typeof ESTILOS
  funciones: string[]
  agente: AgentName
  modelo: string
}

/** Como limpio, pero conserva los saltos de línea (para el detalle plegado). */
const limpioVarias = (x: unknown, largo = 4000) => String(x ?? '').replace(/\x1b\[[0-9;]*m/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(-largo)
const limpio = (x: unknown, largo: number) => String(x ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, largo)
export const slug = (nombre: string) => fold(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mi-app'

/** De qué cupo gasta. Las de este computador no tienen: dos modelos distintos no se estorban. Claude y Codex: uno por cuenta, con cualquier modelo. En OpenCode depende del servicio y de si es gratis. */
export const cupoDe = (x: IA) => (esLocal(x.modelo) ? x.modelo : x.agente === 'opencode' ? `${x.modelo.split('/')[0]} ${cobroDe(x.agente, x.modelo)}` : x.agente)

export class Aviso extends Error {
  /** lo técnico (lo que dijo el programa), para quien quiera verlo: la pantalla lo muestra plegado */
  constructor(mensaje: string, readonly detalle = '') {
    super(mensaje)
  }
}
export function validar(x: Record<string, unknown>): NuevaApp {
  const tipo = x.tipo as NuevaApp['tipo']
  if (!Object.hasOwn(QUE_HACER, tipo)) throw new Aviso(tr('taller.validar.elige_que_hacer'))
  const nombre = limpio(x.nombre, 60).replace(/[«»`$\n]/g, '')
  if (!nombre) throw new Aviso(tr('taller.validar.ponle_nombre'))
  const agente = x.agente as AgentName
  const modelo = String(x.modelo ?? '')
  if (!Object.hasOwn(MODELOS, agente) || !MODELOS[agente]!.some((m) => m.id === modelo)) throw new Aviso(tr('taller.validar.elige_quien'))
  return {
    tipo,
    nombre,
    agente,
    modelo,
    descripcion: limpio(x.descripcion, 2000),
    estilo: Object.hasOwn(ESTILOS, String(x.estilo)) ? (x.estilo as keyof typeof ESTILOS) : 'claro',
    funciones: (Array.isArray(x.funciones) ? x.funciones : []).slice(0, 12).map((f) => limpio(f, 80)).filter(Boolean),
  }
}
/** El pedido completo que recibe el agente. */
export function armarPedido(n: NuevaApp): string {
  const suyo = [
    n.descripcion && `En palabras de quien la pide: ${n.descripcion}`,
    n.funciones.length && `Además tiene que tener: ${n.funciones.join(', ')}.`,
    ESTILOS[n.estilo].pedido,
  ].filter(Boolean).join('\n')
  if (n.tipo === 'pagina') {
    return `Crea ${QUE_HACER.pagina.frase} «${n.nombre}» en esta carpeta (está vacía). Una sola página, sin backend ni base de datos, con textos en español que se puedan cambiar fácil, que se vea bien en el celular y en el computador. Sin bajar la pantalla se tiene que entender qué ofrece y cómo contactar; sin grandes espacios vacíos ni cosas encimadas, y con un mismo color para todos los botones. Si falta un dato (teléfono, precio, dirección), no lo inventes: deja un texto que diga qué poner ahí.\n${suyo}\n${CIERRE.trim()}`
  }
  return pedidoDe(n.tipo, `${QUE_HACER[n.tipo].frase}, «${n.nombre}».`).replace(CIERRE, `${suyo}\n${CIERRE}`)
}
const pedidoCambio = (texto: string, antes = '', base = false, charla: Mensaje[] = []) => `La app de esta carpeta ya existe y funciona. ${charla.length ? `Vienes conversando con la persona dueña, que no sabe programar:\n${charla.map((m) => `${m.de === 'tu' ? 'Persona' : 'Tú'}: ${m.texto.slice(0, 500)}`).join('\n')}\n\nAhora te` : 'La persona dueña, que no sabe programar, te'} dice:\n${texto}\n\nSi es una pregunta o no se entiende qué quiere, responde sin cambiar ningún archivo. Si pide un cambio, haz solo ese, sin rehacer lo demás. Si ese cambio obliga a sacar otra cosa, no lo hagas: explica qué se perdería y pregunta. Termina siempre con un mensaje corto para la persona (una a tres frases, en español simple, sin nombres de archivos ni términos técnicos): qué hiciste o qué respondes.\n\n${base ? 'Eligió esta app con todo lo que trae: no quites ni simplifiques nada que no haya pedido sacar.\n\n' : ''}${antes && `Antes quedó a medias otro cambio, que ya no se pide. Si dejó algo roto o sin terminar, arréglalo o quítalo: ${antes}\n\n`}Si cambiaste algo: cuando compile (npm run build), si la app tiene servidor llama puzel_reglas con comprobar: true y corrige lo que falle.`
/** Palabras con que se pide sacar algo. */
const SACAR = /\b(saca\w*|quita\w*|elimina\w*|borra\w*|remueve\w*|sin|ya no|no quiero|no necesito|esconde\w*|oculta\w*)\b/i
const pedidoArreglar = (ds: Falta[], reglasFaltan: number, base: boolean, cambio: string) => `La app de esta carpeta ya funciona${cambio ? ` y acaba de recibir este cambio: ${cambio}` : ''}. Puzel la revisó y encontró lo de abajo. Arregla solo eso, sin rehacer ni quitar nada${base ? ': la persona eligió esta app entera' : ''}.\n${ds.slice(0, 25).map((x) => `- ${x.donde}: ${x.que}`).join('\n')}${ds.length > 25 ? `\n- y ${ds.length - 25} cosas más parecidas.` : ''}${reglasFaltan ? `\n- ${reglasFaltan} reglas de calidad no se cumplen: llama puzel_reglas con comprobar: true para verlas.` : ''}\n\n${ds.some((x) => /partida/.test(x.que)) ? 'Una palabra partida se arregla achicando la letra según el espacio (clamp, o el cálculo que ya tenga la app), nunca cortando la palabra.\n' : ''}${ds.some((x) => /por conectar|falta conectar/.test(x.que)) ? 'Los archivos por conectar dicen adentro quién los usa y dónde está cómo eran; se escriben con los mismos nombres, pidiendo los datos a /api.\n' : ''}Al final tiene que compilar (npm run build)${reglasFaltan ? ' y cumplir todas las reglas' : ''}.`
const CONTINUAR = 'La app de esta carpeta quedó a medias. Mira qué falta de lo pedido (puzel_mapa), termínalo, haz que compile (npm run build) y, si tiene servidor, llama puzel_reglas con comprobar: true y corrige hasta que cumpla todas.'

const terminarCambio = (texto: string) => `La app de esta carpeta ya existía y funcionaba, y quedó un cambio a medias. Mira qué alcanzó a hacerse y termina solo este cambio, sin rehacer lo demás:\n${texto}\n\nCuando compile (npm run build), si la app tiene servidor llama puzel_reglas con comprobar: true y corrige lo que falle.`

/**
 * ¿Se acabó el uso del asistente (gratis, del plan o de la cuenta)? OpenCode lo reintenta sin fin y solo lo anota en sus
 * registros. Un «espera un momento» (rate limit, 429, sobrecarga) no cuenta: ese se pasa solo. Tampoco el del modelo
 * chico que le pone título a la conversación (small=true).
 */
export const limiteAgotado = (linea: string): boolean =>
  !/\bsmall=true\b/.test(linea) && /\b(Go|Free)UsageLimitError\b|usage limit (has been )?(reached|exceeded)|(hit|reached) your (\w+[ -]){0,2}limit|insufficient (balance|credits?|quota)|out of credits|credit balance is too low|exceeded your current quota/i.test(linea)
function avisoLimite(agente: AgentName, modelo: string): string {
  if (agente === 'codex') return tr('taller.aviso_limite.codex')
  const nombre = MODELOS[agente]?.find((m) => m.id === modelo)?.titulo.split(/[,，]/)[0] ?? modelo
  const que = agente === 'claude' ? tr('taller.aviso_limite.claude') : modelo.endsWith('-free') ? tr('taller.aviso_limite.gratis', { nombre }) : tr('taller.aviso_limite.plan')
  return tr('taller.aviso_limite.final', { que, extra: modelo.endsWith('-free') ? tr('taller.aviso_limite.comparten') : '' })
}

/**
 * Un evento del agente → qué paso es y una frase que entiende cualquiera. Los de Codex llegan como los de OpenCode
 * (comprobar/codex-una-vez.mjs). `carpeta`: la de la app, para que su propia ruta no se confunda con lo que se escribe en
 * ella. `agotado`: se acabó el uso, dicho por el programa con una clave y no con palabras.
 */
export function traducir(linea: string, carpeta = ''): { agotado?: true; dice?: string; paso?: number; ahora?: string; costo?: number; tokens?: number; reglas?: { cumple: number; total: number }; error?: string; ref?: string } {
  let ev: any
  try {
    ev = JSON.parse(linea)
  } catch {
    return {}
  }
  if (!ev || typeof ev !== 'object') return {}
  if (ev.type === 'error' && ev.error?.data?.codexErrorInfo) {
    const suya = fallaCodex(ev.error.data)
    if (suya) return { error: suya, ...(suya === tr('chat.codex.sin_cupo') ? { agotado: true } : {}) }
  }
  if (ev.type === 'error') return { error: limpio(ev.error?.data?.message ?? ev.error?.message ?? ev.error?.name, 300), ...(ev.error?.data?.ref ? { ref: String(ev.error.data.ref) } : {}) }
  if (ev.type === 'step_finish') {
    const t = ev.part?.tokens ?? {}
    return { costo: Number(ev.part?.cost) || 0, tokens: [t.input, t.output, t.reasoning, t.cache?.read, t.cache?.write].reduce((a, x) => a + (Number(x) || 0), 0) }
  }
  if (ev.type === 'text') return { dice: String(ev.part?.text ?? '') }
  if (ev.type === 'result') return { ...(typeof ev.result === 'string' && !ev.is_error ? { dice: ev.result } : {}), costo: Number(ev.total_cost_usd) || 0, ...(ev.is_error ? { error: limpio(ev.result, 300) } : {}) }
  const usos: { nombre: string; entrada: any; salida: string }[] = []
  if (ev.type === 'tool_use') usos.push({ nombre: String(ev.part?.tool ?? ''), entrada: ev.part?.state?.input ?? {}, salida: String(ev.part?.state?.output ?? '') })
  for (const b of Array.isArray(ev.message?.content) ? ev.message.content : []) {
    if (b?.type === 'tool_use') usos.push({ nombre: String(b.name), entrada: b.input ?? {}, salida: '' })
    if (b?.type === 'tool_result') usos.push({ nombre: '', entrada: {}, salida: typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? '') })
  }
  const r: ReturnType<typeof traducir> = {}
  for (const u of usos) {
    const ruta = String(u.entrada.filePath ?? u.entrada.file_path ?? '')
    const archivo = carpeta && ruta.startsWith(`${carpeta}/`) ? ruta.slice(carpeta.length + 1) : ruta
    // sin lo que se escribe con «cat > archivo <<EOF»: un package.json nombra «build» y no por eso se está compilando
    const orden = String(u.entrada.command ?? '').replace(/<<-?[\s\\'"]*(\w+)[\s\S]*?(?:\n[ \t]*\1\b|$)/g, '')
    const escrito = />\s*["']?([^\s"'<>|&;]+)/.exec(orden)?.[1] ?? ''
    const destino = archivo || (carpeta && escrito.startsWith(`${carpeta}/`) ? escrito.slice(carpeta.length + 1) : escrito)
    const todas = /Cumple las (\d+) reglas/.exec(u.salida)
    const parte = /(\d+) de (\d+) reglas cumplen/.exec(u.salida)
    if (todas) r.reglas = { cumple: Number(todas[1]), total: Number(todas[1]) }
    else if (parte) r.reglas = { cumple: Number(parte[1]), total: Number(parte[2]) }
    if (/puzel_reglas$/.test(u.nombre)) Object.assign(r, { paso: 4, ahora: tr('taller.traducir.pagos') })
    else if (/puzel_(plan|add|base)$/.test(u.nombre)) Object.assign(r, { paso: 0, ahora: tr('taller.traducir.preparo_carpeta') })
    else if (/\bbuild\b|\btsc\b/.test(orden)) Object.assign(r, { paso: 3, ahora: tr('taller.traducir.calce') })
    else if (/(^|\/)(servidor|server)\//.test(destino)) Object.assign(r, { paso: 1, ahora: tr('taller.traducir.guardo_datos') })
    else if (/\.(tsx|css|html)$/.test(destino)) Object.assign(r, { paso: 2, ahora: tr('taller.traducir.dibujo_paginas') })
  }
  return r
}

/** Qué buscar en las piezas para algo que le falta a la app. */
const BUSCA: Record<string, string> = { resenas: 'reviews rating stars testimonials', buscador: 'search input command', filtros: 'filter sidebar', favoritos: 'wishlist heart button', recomendados: 'product card', tallas: 'size selector', cupones: 'coupon', seguimiento: 'order tracking timeline', notificaciones: 'notification', calendario: 'calendar', chat: 'chat message', mapa: 'map', comentarios: 'comments', galeria: 'image gallery', preguntas: 'faq accordion', boletin: 'newsletter', compartir: 'share button', estadisticas: 'chart dashboard' }

interface Vista {
  app: App | null
  proceso: ChildProcess | null
  serv: Servicios | null
  url: string
}

export class Taller {
  private trabajos = new Map<string, ChildProcess>()
  private vistas = new Map<string, Vista>()
  /** sin el programa de escritorio: cómo dejar de esperar que la app se marque (correo-leido.ts) */
  private cortes = new Map<string, () => void>()
  private ocupados = new Set<string>()
  /** el ataque de ciberseguridad que corre en segundo plano dentro de este proceso (ciber/rutas.ts), si hay uno */
  vivo: { id: string; parar: () => void; hecho: Promise<unknown> } | null = null
  /** dos IA en equipo (equipo/): quien las lleva, y las apps que ahora solo cambia él */
  equipo: MotorEquipo | null = null
  private enEquipo = new Set<string>()
  readonly raiz: string
  constructor(
    raiz = process.env.PUZEL_TALLER ?? join(homedir(), 'Puzel'),
    private readonly mcp: string[] = [],
    /** sin señales del asistente: cuándo se avisa y cuándo se detiene. En 28 apps reales, el silencio más largo fue de 4 minutos */
    private readonly espera = { avisa: 5 * 60_000, corta: 10 * 60_000, cada: 5000 },
  ) {
    this.raiz = resolve(raiz)
    iaLocalDe(this.raiz)
    // la lista de modelos de OpenCode se pide al partir, para que esté lista cuando se abra «Crear» o el chat
    void MODELOS.opencode
    if (this.ofrecidas().includes('codex')) void MODELOS.codex
  }
  /** Las IA que se pueden elegir: instaladas y no apagadas en Ajustes. */
  private ofrecidas(): AgentName[] {
    const { apagadas } = this.ajustes()
    const hay = detectAgents()
    return ORDEN.filter((a) => hay.includes(a) && !apagadas.includes(a))
  }
  /** Una app nueva se arma con paquetes de npm, y la IA de este computador trabaja sin internet salvo que se le permita eso. */
  private exigePaquetes() {
    if (!iaLocalDe(this.raiz).conPaquetes) throw new Aviso(tr('ia-local.falla.sin_paquetes'))
  }
  private exige(a: AgentName) {
    if (!this.ofrecidas().includes(a)) throw new Aviso(tr(detectAgents().includes(a) ? 'taller.aviso.apagada' : 'taller.aviso.no_instalado', { agente: AGENT_LABEL[a] }))
  }

  /** Un modelo de este computador trabaja por OpenCode: tiene que estar instalado y encendido en Puzel. */
  hayOpencode() {
    return this.ofrecidas().includes('opencode')
  }
  exigeOpencode() {
    this.exige('opencode')
    if (!sePuedeAislar()) throw new Aviso(noAisla())
  }

  opciones() {
    return {
      tipos: Object.entries(QUE_HACER).map(([id, t]) => ({ id, titulo: t.titulo, ejemplo: t.ejemplo, funciones: FUNCIONES()[id]?.funciones.map(([n]) => n) ?? [], grandes: FUNCIONES()[id]?.apps.map(([n]) => n) ?? [] })),
      estilos: Object.entries(ESTILOS).map(([id, e]) => ({ id, titulo: e.titulo })),
      // primero lo gratis: es lo que queda elegido si la persona solo aprieta «Crear»
      constructores: this.ofrecidas().flatMap((a) => MODELOS[a]!.map((m) => ({ agente: a, programa: AGENT_LABEL[a], modelo: m.id, titulo: m.titulo, cupo: cupoDe({ agente: a, modelo: m.id }) }))),
      tope: this.ajustes().tope,
      pasos: PASOS,
      carpeta: this.raiz,
      // sin aislar no se lanza: la página lo dice antes de que la persona responda todo
      impedimento: sePuedeAislar() ? '' : noAisla(),
    }
  }

  private dir(id: string): string {
    if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(id)) throw new Aviso(tr('taller.aviso.app_no_existe'))
    // una carpeta tuya abierta en Puzel: está donde la dejaste
    const ab = abiertaDe(this.raiz, id)
    if (ab) {
      if (!existsSync(ab.ruta) || lstatSync(ab.ruta).isSymbolicLink() || !statSync(ab.ruta).isDirectory()) throw new Aviso(tr('taller.aviso.carpeta_no_encontrada'))
      return ab.ruta
    }
    const d = join(this.raiz, id)
    if (!existsSync(join(d, '.puzel', 'taller.json')) || lstatSync(d).isSymbolicLink()) throw new Aviso(tr('taller.aviso.app_no_existe'))
    return d
  }
  /** Lo que Puzel sabe de la app, fuera del alcance del asistente. */
  private ficha = (id: string) => join(this.raiz, '.puzel', `${id}.json`)
  /** Lo que se guarda de la original para comparar. */
  private aparte = (id: string) => join(this.raiz, '.puzel', 'base', id)
  private leer(id: string): Proyecto {
    const d = this.dir(id)
    const f = this.ficha(id)
    let p = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Proyecto) : null
    if (!p?.creado) {
      // app de una versión anterior: su avance estaba en su carpeta, que no es de fiar. Sirve para mostrarla, no para
      // decidir: sigue con el modelo anotado aparte, o con uno gratis
      const gratis = MODELOS.opencode!.filter((m) => m.id.endsWith('-free'))
      sinEnlaces(d)
      const viejo = JSON.parse(readFileSync(join(d, '.puzel', 'taller.json'), 'utf8')) as Proyecto
      const { agente, modelo } = p ?? { agente: 'opencode' as AgentName, modelo: (gratis.find((m) => m.id === viejo.modelo) ?? gratis[0]!).id }
      const num = (x: unknown, max: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : 0)
      const fases: Fase[] = ['lista', 'con_pendientes', 'detenida', 'fallo']
      p = {
        id, agente, modelo,
        nombre: limpio(viejo.nombre, 60) || id,
        tipo: Object.hasOwn(QUE_HACER, String(viejo.tipo)) ? viejo.tipo : 'otra',
        creado: limpio(viejo.creado, 40) || new Date().toISOString(),
        fase: fases.includes(viejo.fase) ? viejo.fase : 'detenida',
        paso: num(viejo.paso, 4), ahora: '', error: limpio(viejo.error, 400),
        reglas: viejo.reglas ? { cumple: num(viejo.reglas.cumple, 1000), total: num(viejo.reglas.total, 1000) } : null,
        costo: num(viejo.costo, 100), tokens: num(viejo.tokens, 1e12),
        cambios: Array.isArray(viejo.cambios) ? viejo.cambios.map((c) => limpio(c, 2000)).slice(-50) : [],
        ...(typeof viejo.hecha === 'boolean' ? { hecha: viejo.hecha } : {}),
        aMedias: limpio(viejo.aMedias, 2000), lento: false,
      } as Proyecto
      this.escribir(id, p)
    }
    p.id = id
    // si el computador se apagó a mitad de camino, no hay nadie trabajando
    if ((p.fase === 'trabajando' || p.fase === 'probando') && !this.trabajos.has(id) && !this.ocupados.has(id)) Object.assign(p, { fase: 'detenida', lento: false })
    // apps de una versión anterior
    p.hecha ??= existsSync(join(this.dir(id), 'dist'))
    p.aMedias ??= ''
    p.lento ??= false
    p.gasto ??= { ...GASTO_CERO, armar: p.costo }
    p.esperado ??= null
    p.tope ??= this.ajustes().tope + p.costo
    p.detalles ??= []
    p.vueltas ??= 0
    return p
  }
  private escribir(id: string, p: Proyecto) {
    const f = this.ficha(id)
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(`${f}.tmp`, JSON.stringify(p, null, 2))
    renameSync(`${f}.tmp`, f)
  }
  /** La persona elige otro asistente para seguir. Solo de la lista, y solo desde la página. */
  private elegir(id: string, x: Record<string, unknown>) {
    if (x.modelo === undefined) return
    const agente = x.agente as AgentName
    const modelo = String(x.modelo)
    if (!Object.hasOwn(MODELOS, agente) || !MODELOS[agente]!.some((m) => m.id === modelo)) throw new Aviso(tr('taller.validar.elige_quien'))
    this.exige(agente)
    this.leer(id)
    this.guardar(id, { agente, modelo })
  }
  private guardar(id: string, cambio: Partial<Proyecto>): Proyecto {
    const antes = this.leer(id)
    const p = { ...antes, ...cambio }
    if (cambio.fase !== undefined || cambio.paso !== undefined || cambio.proceso) {
      try {
        p.tiempos = anotarTiempo(antes.tiempos, cambio, { fase: p.fase, paso: p.paso, proceso: p.proceso, tam: p.diagnostico?.paginas || p.base?.paginas || undefined })
      } catch {}
    }
    this.escribir(id, p)
    return p
  }
  lista(): Proyecto[] {
    if (!existsSync(this.raiz)) return []
    return [...readdirSync(this.raiz), ...abiertas(this.raiz).map((a) => a.id)]
      .flatMap((id) => {
        try {
          return [this.leer(id)]
        } catch {
          return []
        }
      })
      .filter((p) => !p.pruebaDe)
      .sort((a, b) => b.creado.localeCompare(a.creado))
  }
  /** Los tramos medidos de todas las apps: de ahí sale cuánto falta. */
  private historia(ps: Proyecto[]): Tiempo[] {
    return ps.flatMap((p) => p.tiempos ?? [])
  }
  /** La lista para la pantalla: sin los tiempos, y con en qué paso va y cuánto falta a las que trabajan. */
  apps() {
    const ps = this.lista()
    const h = this.historia(ps)
    // entre dos IA no hay pasos fijos: lo que falta lo dice su lista de tareas
    return ps.map(({ tiempos, ...p }) => ({ ...this.aLaVista(p), avance: this.enEquipo.has(p.id) ? null : avanceDe({ ...p, tiempos }, h, etapasDe(p).map((e) => e.paso)) }))
  }
  ver(id: string) {
    const p = this.aLaVista(this.leer(id))
    this.mirarCarpeta(id)
    const v = this.vistas.get(id)
    const est = readEstado(this.dir(id))
    const porN = new Map(reglas().map((r) => [r.n, r.regla]))
    const faltan = p.reglas ? p.reglas.total - p.reglas.cumple : 0
    const andando = p.fase === 'trabajando' || p.fase === 'probando'
    return {
      ...p,
      carpeta: this.dir(id),
      pasos: p.base || p.origen ? PASOS_BASE : PASOS,
      etapas: etapasDe(p),
      avance: andando && !this.enEquipo.has(id) ? avanceDe(p, this.historia(this.lista()), etapasDe(p).map((e) => e.paso)) : null,
      cobro: cobroDe(p.agente, p.modelo),
      avisoGasto: p.pausa === 'gasto' ? preguntaTope({ costo: p.costo, faltan, perdidas: p.detalles.length }) : andando && p.agente !== 'codex' ? avisoDurante({ costo: p.costo, esperado: p.esperado, faltan, haciendo: p.ahora ? `${p.ahora}.` : '' }) : p.costo > 0 ? resumen(p.gasto, !!p.base) : '',
      conserva: p.base ? this.queConserva(id) : null,
      ...(p.pausa === 'copia' && p.diagnostico ? this.presupuesto(p.diagnostico) : {}),
      charla: this.charla(id),
      versiones: versiones(this.raiz, id).slice(0, 30),
      pendientes: Object.entries(est?.reglas ?? {}).filter(([, r]) => r.estado !== 'cumple').map(([n, r]) => ({ n: Number(n), regla: porN.get(Number(n)) ?? '', falta: r.estado === 'falta' })),
      vista: v && {
        url: v.url,
        admin: v.app ? ADMIN : null,
        correos: (v.serv?.correos ?? []).slice(-20).reverse(),
      },
    }
  }

  /** El diagnóstico de la copia en simple, y su presupuesto con cada modelo que se puede elegir. */
  private presupuesto(d: Diagnostico) {
    const hechos = arreglos(this.raiz)
    const ias = ORDEN.filter((a) => a !== 'codex' || this.ofrecidas().includes(a))
    // Codex informa lo que usó, no dinero: se dice de dónde se descuenta y cuánto tardaría
    return { enSimple: enSimple(d), presupuestos: Object.fromEntries(ias.flatMap((a) => MODELOS[a]!.map((m) => [m.id, presupuestar(d, m.id, hechos, ['gratis', 'local'].includes(cobroDe(a, m.id)), a === 'codex' ? QUE_ES_EL_COBRO.cuenta : '')]))) }
  }

  // ---- lo que muestran las pantallas de «Mi app» y de «Puzel»
  private pz?: Puzel
  falta(id: string) {
    const p = this.leer(id)
    // el «dónde» en simple también en el paso («La portada (la página de inicio), en la tablet», no «/ en la tablet»)
    const detalles = p.detalles.map((d) => ({ ...d, donde: dondeEnSimple(d.donde) }))
    return { pasos: queFalta(this.dir(id), { hecha: p.hecha, fase: p.fase, reglas: p.reglas, detalles, inv: leerInventario(this.aparte(id)), copia: leerCopia(this.raiz, id)?.url ?? this.remoto(id), pagina: p.tipo === 'pagina' }), detalles }
  }
  revision(id: string) {
    this.pz ??= new Puzel()
    const p = this.leer(id)
    return { ...revisarApp(this.dir(id), this.pz.finder, this.pz.libraries), reglas: p.reglas, pagina: p.tipo === 'pagina' }
  }
  private async pedidoDe(id: string) {
    const t = this.leer(id).tipo
    return /^(pagina|otra)$/.test(t) ? undefined : `${CONTRATOS[t as keyof typeof CONTRATOS].intro} servidor`
  }
  mapa = async (id: string) => ({ piezas: await mapaDe(this.dir(id), await this.pedidoDe(id)) })
  /** «Qué agregar»: lo que tienen las grandes y esta no, con una pieza para cada cosa si la hay. */
  async agregar(id: string) {
    const { comparar } = await import('./comparar')
    const d = this.dir(id)
    sinEnlaces(d)
    const pedido = await this.pedidoDe(id)
    if (!pedido) return { faltan: [], tienes: [], grandes: [], aMano: [] }
    const c = await comparar(d, pedido)
    this.pz ??= new Puzel()
    const pieza = (q: string) => {
      const h = this.pz!.finder.find(q, { limit: 1 })[0]?.piece
      return h ? { id: h.id, titulo: h.title, libreria: h.library } : null
    }
    return { faltan: c.faltan.map((f) => ({ nombre: f, pieza: BUSCA[fold(f).split(' ')[0]!] ? pieza(BUSCA[fold(f).split(' ')[0]!]!) : null })), tienes: c.tienes, grandes: c.referencia.apps, aMano: c.reglas.filter((r) => r.estado === 'a_mano').map((r) => ({ regla: r.regla, ejemplo: r.ejemplo })) }
  }
  pruebas(id: string) {
    const p = this.leer(id)
    const est = readEstado(this.dir(id))?.reglas ?? {}
    const grupos = new Map<string, { n: number; regla: string; estado: string; detalle: string; ejemplo?: { repo: string; url: string } }[]>()
    for (const r of reglas()) if (est[r.n]) grupos.set(r.grupo, [...(grupos.get(r.grupo) ?? []), { n: r.n, regla: r.regla, estado: est[r.n]!.estado, detalle: limpio(est[r.n]!.detalle, 300), ...(r.ejemplos[0] ? { ejemplo: r.ejemplos[0] } : {}) }])
    return { reglas: p.reglas, grupos: [...grupos].map(([grupo, lista]) => ({ grupo, lista })) }
  }
  /** Si la carpeta ya tiene su repositorio en internet (origin), cuenta como copia guardada. */
  private remoto(id: string): string | null {
    try {
      const r = correrGit(this.dir(id), ['remote', 'get-url', 'origin'], { aunqueFalle: true })
      return r.ok && /^(https:\/\/|git@)/.test(r.out.trim()) ? r.out.trim() : null
    } catch {
      return null
    }
  }
  copiaDe = (id: string) => ({ copia: (this.leer(id), leerCopia(this.raiz, id)), cuentas: cuentas(), nombre: slug(this.leer(id).nombre) })
  /** Solo con el sí de la persona, en la cuenta que eligió. */
  copiar(id: string, x: Record<string, unknown>) {
    this.libre(id)
    this.leer(id)
    if (x.confirmo !== true) throw new Aviso(tr('taller.aviso.falta_confirmacion'))
    try {
      const c = copiarAGitHub(this.raiz, id, { usuario: limpio(x.usuario, 60), nombre: limpio(x.nombre, 100), publica: x.publica === true, antes: leerCopia(this.raiz, id) })
      anotarCopia(this.raiz, id, c)
      return this.copiaDe(id)
    } catch (e) {
      if (e instanceof NoCopia) throw new Aviso(e.message)
      throw e
    }
  }
  /** Los números del menú: lo rápido de saber, sin abrir la app. */
  resumen(id: string) {
    const p = this.leer(id)
    const pasos = p.hecha ? this.falta(id).pasos : []
    return { falta: pasos.filter((x) => !x.listo).length, pruebas: p.reglas?.cumple ?? null, deTantas: p.reglas?.total ?? null, versiones: versiones(this.raiz, id).length }
  }
  /** Lo que hay en una carpeta (sin carpeta, la de arriba, que trae además la portada y lo cambiado). Con buscar: por nombre. */
  archivos(id: string, o: { carpeta?: string | null; buscar?: string | null } = {}) {
    this.leer(id)
    const d = this.dir(id)
    const cambio = () => {
      try {
        return cambiados(this.raiz, id)
      } catch {
        return []
      }
    }
    try {
      if (o.buscar != null) return { encontrados: buscarArchivos(d, o.buscar) }
      const c = o.carpeta ?? ''
      const l = listar(d, c)
      // lo que Git ignora en esta carpeta, para pintarlo en gris en el árbol como VS Code (linea-tiempo.ts)
      return { ...l, ignorados: L.ignoradas(d, l.entradas.map((e) => (e.carpeta ? `${e.ruta}/` : e.ruta))), ...(c ? {} : { portada: portada(d), cambiados: cambio() }) }
    } catch (e) {
      throw new Aviso(e instanceof Error && !/ENOENT|EACCES|EPERM/.test(e.message) ? e.message : tr('taller.aviso.no_pude_mirar_carpeta'))
    }
  }
  /** Un archivo para el editor; con soloHuella, solo para saber si cambió afuera. */
  archivo(id: string, ruta: string, soloHuella = false) {
    this.leer(id)
    try {
      if (soloHuella) return { huella: huellaDe(this.dir(id), ruta) }
      const a = leerArchivo(this.dir(id), ruta)
      let nuevos: [number, number][] = []
      try {
        if (!a.binario) nuevos = renglonesNuevos(this.raiz, id, ruta)
      } catch {
        // sin versiones (o con un enlace en la app) no hay renglones que marcar
      }
      return { ...a, nuevos }
    } catch (e) {
      throw new Aviso(e instanceof Error && !/ENOENT|EACCES|EPERM/.test(e.message) ? e.message : tr('taller.aviso.no_pude_abrir'))
    }
  }
  /** Un cambio a mano: se guarda cómo estaba, se escribe y se mira si la app todavía compila. */
  async escribirArchivo(id: string, x: Record<string, unknown>) {
    this.libre(id)
    const [ruta, texto, era] = [String(x.ruta ?? ''), x.texto, String(x.huella ?? '')]
    if (typeof texto !== 'string') throw new Aviso(tr('taller.aviso.falta_texto'))
    const d = this.dir(id)
    sinEnlaces(d)
    this.ocupados.add(id)
    try {
      let huella: string
      try {
        if (huellaDe(d, ruta) !== era) throw new Aviso(tr('taller.aviso.archivo_cambio'))
        this.version(id, tr('taller.version.antes_cambiar_a_mano', { archivo: ruta.split('/').pop() }))
        // el historial dice «Tú»: la vigía ve el cambio y sabe de quién es
        this.vigia.marcar(id, 'Tú', true)
        try {
          huella = escribir(d, ruta, texto, era)
        } finally {
          this.vigia.marcar(id, 'Tú', false)
        }
      } catch (e) {
        throw e instanceof Aviso ? e : new Aviso(e instanceof Error ? e.message : tr('taller.aviso.no_pude_guardar'))
      }
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      this.version(id, tr('taller.version.cambie_a_mano', { archivo: ruta.split('/').pop() }))
      const error = b.codigo === 0 ? '' : limpio(b.salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 3).join(' · ') || b.salida, 400)
      let nuevos: [number, number][] = []
      try {
        nuevos = renglonesNuevos(this.raiz, id, ruta)
      } catch {
        // sin versiones no hay renglones que marcar
      }
      // la huella es la de lo que escribió la persona: si la IA lo cambió mientras se armaba, el editor se entera
      return { compila: b.codigo === 0, error, huella, nuevos }
    } finally {
      this.ocupados.delete(id)
    }
  }
  /** La IA de la terminal (o la persona) cambió la app: se guarda una versión, se prueba y queda el antes y el después. */
  recoger(id: string, x: Record<string, unknown>) {
    this.libre(id)
    const p = this.leer(id)
    const ultima = versiones(this.raiz, id)[0]
    if (!p.hecha || !ultima) return { cambio: false }
    if (x.probar === true && !cambio(this.raiz, id, ultima.id)) {
      // ya estaba guardado: se prueba lo de ahora contra la versión anterior que tenía foto
      const antes = versiones(this.raiz, id).slice(1).find((v) => v.foto) ?? versiones(this.raiz, id)[1]
      this.guardar(id, { proceso: 'cambiar', porAceptar: null, antesDe: antes?.id ?? '', aMedias: ultima.texto, vueltas: 99 })
      void this.revisar(id, '')
      return { cambio: true }
    }
    if (!cambio(this.raiz, id, ultima.id)) return { cambio: false }
    const t = limpio(x.texto, 200) || tr('taller.version.cambio_terminal')
    if (x.probar !== true) {
      // guardar es rápido y se hace siempre; probar demora, y lo decide la persona
      this.version(id, t)
      return { cambio: true }
    }
    // sin vueltas de arreglo: gastar en otra IA lo decide la persona
    this.guardar(id, { proceso: 'cambiar', porAceptar: null, antesDe: ultima.id, aMedias: t, cambios: [...p.cambios, t].slice(-50), vueltas: 99 })
    void this.revisar(id, '')
    return { cambio: true }
  }
  /** Una letra en los títulos, sin IA: guarda cómo estaba, la pone y arma la app. */
  async letra(id: string, x: Record<string, unknown>) {
    this.libre(id)
    const d = this.dir(id)
    sinEnlaces(d)
    const nombre = limpio(x.nombre, 40)
    const antes = this.version(id, tr('taller.version.antes_usar_letra', { nombre }))
    await this.cerrar(id)
    this.ocupados.add(id)
    try {
      try {
        ponerLetra(d, { nombre, woff2: Buffer.from(String(x.woff2 ?? ''), 'base64'), licencia: String(x.licencia ?? '') })
      } catch (e) {
        throw new Aviso(e instanceof Error ? e.message : tr('taller.aviso.no_pude_poner_letra'))
      }
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      if (b.codigo !== 0) {
        if (antes) volverA(this.raiz, id, antes)
        throw new Aviso(tr('taller.aviso.letra_no_arma'))
      }
      this.version(id, tr('taller.version.use_letra', { nombre }))
      this.anotar(id, 'puzel', tr('taller.chat.titulos_letra', { nombre }))
    } finally {
      this.ocupados.delete(id)
    }
    return { listo: true }
  }

  // ---- probar un cambio en una copia: la app de verdad no se toca hasta que la persona acepta
  private idPrueba = (id: string) => `${id.slice(0, 53)}-prueba`
  /** La copia de esa app, si hay una. Solo reconoce las que hizo Puzel. */
  private prueba(id: string): Proyecto | null {
    const f = this.ficha(this.idPrueba(id))
    if (!existsSync(f) || (JSON.parse(readFileSync(f, 'utf8')) as Proyecto).pruebaDe !== id) return null
    const p = join(this.raiz, this.idPrueba(id))
    // se cortó la luz a mitad de la copia: no hay nada que rescatar
    if (!existsSync(join(p, '.puzel', 'taller.json'))) {
      rmSync(p, { recursive: true, force: true })
      rmSync(f, { force: true })
      return null
    }
    return this.leer(this.idPrueba(id))
  }
  verPrueba(id: string) {
    this.leer(id)
    const p = this.prueba(id)
    return { prueba: p ? this.ver(p.id) : null }
  }
  async probar(id: string, x: Record<string, unknown>) {
    const texto = limpio(x.texto, 2000)
    if (!texto) throw new Aviso(tr('taller.aviso.cuentame_probar'))
    this.libre(id)
    const de = this.leer(id)
    if (!de.hecha) throw new Aviso(tr('taller.aviso.primero_terminar'))
    const [d, pid] = [this.dir(id), this.idPrueba(id)]
    if (this.prueba(id)) await this.dejarPrueba(id)
    else if (existsSync(join(this.raiz, pid)) || existsSync(this.ficha(pid))) throw new Aviso(tr('taller.aviso.ya_tienes_app', { pid }))
    sinEnlaces(d)
    this.ocupados.add(id)
    try {
      // la ficha va primero: si el computador se apaga a mitad de la copia, se sabe que es una prueba y se puede borrar
      this.escribir(pid, { ...de, id: pid, pruebaDe: id, costo: 0, gasto: { ...GASTO_CERO }, cambios: [], porAceptar: null, aMedias: '', error: '', pausa: '', fase: 'lista' })
      await cp(d, join(this.raiz, pid), { recursive: true, verbatimSymlinks: true, filter: (f) => !f.startsWith(join(d, '.puzel', 'tmp')) })
      if (existsSync(this.aparte(id))) await cp(this.aparte(id), this.aparte(pid), { recursive: true })
    } finally {
      this.ocupados.delete(id)
    }
    this.cambiar(pid, texto, x)
    return this.verPrueba(id)
  }
  /** «Me gusta»: lo de la copia pasa a la app. Sus datos y sus claves no se tocan. */
  async usarPrueba(id: string) {
    this.libre(id)
    const p = this.prueba(id)
    if (!p) throw new Aviso(tr('taller.aviso.no_hay_prueba'))
    this.libre(p.id)
    const [d, c] = [this.dir(id), this.dir(p.id)]
    await this.cerrar(id)
    await this.cerrar(p.id)
    sinEnlaces(d)
    sinEnlaces(c)
    const texto = p.cambios.at(-1) ?? tr('taller.version.lo_que_probe')
    this.version(id, tr('taller.version.antes_de', { texto: texto.slice(0, 80) }))
    this.ocupados.add(id)
    try {
      const lock = (x: string) => (existsSync(join(x, 'package-lock.json')) ? readFileSync(join(x, 'package-lock.json'), 'utf8') : '')
      const queda = (f: string) => /^(\.puzel|datos|\.git|\.env(?!\.ejemplo).*)$/.test(f) || /\.(db|sqlite3?)(-\w+)?$/.test(f) || (f === 'node_modules' && lock(d) === lock(c))
      for (const f of readdirSync(d)) if (!queda(f)) await rm(join(d, f), { recursive: true, force: true })
      for (const f of readdirSync(c)) if (!queda(f)) await cp(join(c, f), join(d, f), { recursive: true, verbatimSymlinks: true })
      if (existsSync(this.aparte(p.id))) await cp(this.aparte(p.id), this.aparte(id), { recursive: true, force: true })
      const de = this.leer(id)
      this.guardar(id, { fase: p.fase, reglas: p.reglas, detalles: p.detalles, error: '', costo: de.costo + p.costo, cambios: [...de.cambios, texto].slice(-50) })
      const v = this.version(id, texto)
      // las fotos del «después» son las de la copia
      const ultima = versiones(this.raiz, p.id).find((z) => z.foto)
      if (v && ultima) for (const t of ['computador', 'celular'] as const) {
        const f = fotoDe(this.raiz, p.id, ultima.id, t)
        if (f) writeFileSync(join(this.raiz, '.puzel', 'versiones', id, `${v}-${t}.png`), f)
      }
      this.anotar(id, 'tu', texto)
      this.anotar(id, 'puzel', tr('taller.chat.listo_en_app'))
    } finally {
      this.ocupados.delete(id)
    }
    await this.dejarPrueba(id, true)
    return this.ver(id)
  }
  /** «Dejarla como está»: se borra la copia, y solo la copia. Lo gastado se suma a la app. */
  async dejarPrueba(id: string, usada = false) {
    const p = this.prueba(id)
    if (!p) return { prueba: null }
    if (this.trabajos.has(p.id)) this.detener(p.id)
    if (this.ocupados.has(p.id)) throw new Aviso(tr('taller.aviso.revisando_prueba'))
    await this.cerrar(p.id)
    if (!usada && p.costo) this.guardar(id, { costo: this.leer(id).costo + p.costo })
    await rm(join(this.raiz, p.id), { recursive: true, force: true })
    olvidarApp(this.raiz, p.id)
    for (const f of [this.aparte(p.id), join(this.raiz, '.puzel', 'versiones', p.id), this.archivoCharla(p.id), this.ficha(p.id)]) await rm(f, { recursive: true, force: true })
    return { prueba: null }
  }
  /** Arma otra vez la app y la vuelve a abrir: para ver lo que cambió la terminal o la persona. */
  async refrescar(id: string) {
    this.libre(id)
    const d = this.dir(id)
    await this.cerrar(id)
    this.ocupados.add(id)
    try {
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      if (b.codigo !== 0) throw new Aviso(tr('taller.aviso.no_compila', { error: limpio(b.salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 2).join(' · ') || b.salida, 300) }))
    } finally {
      this.ocupados.delete(id)
    }
    return this.abrir(id)
  }
  /** Abre un navegador de prueba y demora: en otro proceso, para no dejar esperando a las demás páginas. */
  async computador(): Promise<Revision[]> {
    if (!this.mcp[1]) return revisarComputador()
    return new Promise((ok) => execFile(process.execPath, [this.mcp[1]!, 'doctor', '--json'], { maxBuffer: 1e6, timeout: 60_000 }, (_e, t) => {
      try {
        ok(JSON.parse(t) as Revision[])
      } catch {
        ok(revisarComputador())
      }
    }))
  }
  /** Lo que la persona eligió en Ajustes y el motor necesita. */
  ajustes(x?: Record<string, unknown>) {
    const f = join(this.raiz, '.puzel', 'ajustes.json')
    let era: { tope?: number; apagadas?: string[] } = {}
    try {
      era = JSON.parse(readFileSync(f, 'utf8')) as typeof era
    } catch {}
    if (x) {
      if (x.tope !== undefined) {
        const tope = Number(x.tope)
        if (![0.2, 0.5, 1, 2, 5].includes(tope)) throw new Aviso(tr('taller.aviso.elige_monto'))
        era.tope = tope
      }
      // «No usar en Puzel»: solo se deja de ofrecer aquí; la sesión de la persona no se toca
      if (x.apagar !== undefined || x.prender !== undefined) {
        const a = String(x.apagar ?? x.prender)
        if (!['claude', 'opencode', 'codex'].includes(a)) throw new Aviso(tr('taller.aviso.no_conozco_ia'))
        const s = new Set(era.apagadas ?? [])
        if (x.apagar !== undefined) s.add(a)
        else s.delete(a)
        era.apagadas = [...s]
      }
      mkdirSync(dirname(f), { recursive: true })
      writeFileSync(f, JSON.stringify(era))
    }
    return { tope: Number(era.tope) || TOPE, apagadas: Array.isArray(era.apagadas) ? era.apagadas.filter((a) => typeof a === 'string') : [], carpeta: this.raiz }
  }
  /** Si entró a su cuenta: se pregunta en segundo plano y se recuerda un minuto, para que Conectar abra al tiro. */
  private sesiones = new Map<AgentName, { v: boolean | null; cuando: number; pidiendo: boolean }>()
  private sesion(a: AgentName): boolean | null {
    const x = this.sesiones.get(a) ?? { v: null, cuando: 0, pidiendo: false }
    this.sesiones.set(a, x)
    // si todavía no entraba (o no se sabe), se vuelve a mirar pronto: quizás está entrando ahora
    if (!x.pidiendo && Date.now() - x.cuando > (x.v ? 60_000 : 5000)) {
      x.pidiendo = true
      void sesionDe(a).then((v) => Object.assign(x, { v, cuando: Date.now(), pidiendo: false }), () => Object.assign(x, { pidiendo: false, cuando: Date.now() }))
    }
    return x.cuando ? x.v : null
  }
  /** Dónde se conecta cada servicio y qué asistentes hay. */
  async servicios() {
    const { loadInfraData } = await import('./infra')
    const inst = detectAgents()
    const d = loadInfraData()
    return {
      asistentes: await Promise.all(ORDEN.map(async (a) => ({ id: a, nombre: AGENT_LABEL[a], instalado: inst.includes(a), sesion: inst.includes(a) ? this.sesion(a) : null, enPuzel: !this.ajustes().apagadas.includes(a) }))),
      servicios: Object.entries(d.mcp).map(([id, m]) => ({ id, nombre: m.nombre.replace(/\s*\(.*\)$/, ''), url: m.fuente ?? m.url ?? '' })),
    }
  }

  /** La conversación se guarda fuera de la carpeta de la app: el asistente no puede escribir en nombre de nadie. */
  private archivoCharla = (id: string) => join(this.raiz, '.puzel', `${id}.charla.json`)
  charla(id: string): Mensaje[] {
    try {
      return JSON.parse(readFileSync(this.archivoCharla(id), 'utf8')) as Mensaje[]
    } catch {
      return []
    }
  }
  private anotar(id: string, de: Mensaje['de'], texto: string, version?: string) {
    const t = limpio(texto, 3000)
    if (t) writeFileSync(this.archivoCharla(id), JSON.stringify([...this.charla(id), { de, texto: t, cuando: new Date().toISOString(), ...(version ? { version } : {}) }].slice(-200)))
  }
  /** Si guardar una versión falla, la app sigue: solo no se puede volver a ese punto. */
  private version(id: string, texto: string, fotos?: string): string | undefined {
    try {
      const v = guardarVersion(this.raiz, id, texto, fotos).id
      this.inventarioDe(id, v, 'guardar')
      return v
    } catch {
      return undefined
    }
  }
  /** Lo que se conserva cambia con cada versión: al volver atrás, lo que se había sacado vuelve a cuidarse. */
  private inventarioDe(id: string, v: string, que: 'guardar' | 'recuperar') {
    const hoy = join(this.aparte(id), 'inventario.json')
    const de = join(this.aparte(id), 'versiones', `${v}.json`)
    const [a, b] = que === 'guardar' ? [hoy, de] : [de, hoy]
    if (!/^[a-f0-9]{40}$/.test(v) || !existsSync(a)) return
    mkdirSync(dirname(b), { recursive: true })
    copyFileSync(a, b)
  }
  /** «Me gusta»: lo nuevo se queda. */
  aceptar(id: string) {
    this.libre(id)
    if (this.leer(id).porAceptar) this.anotar(id, 'puzel', tr('taller.chat.listo_quedo_asi'))
    this.guardar(id, { porAceptar: null })
    return this.ver(id)
  }
  /** Deja el programa como en esa versión, con lo que se cuida y sus paquetes. */
  private async ponerVersion(id: string, a: string): Promise<CambioConfigIA[]> {
    const d = this.dir(id)
    const { paquetes, configIA } = volverA(this.raiz, id, a)
    this.inventarioDe(id, a, 'recuperar')
    const nueva = versiones(this.raiz, id)[0]
    if (nueva) this.inventarioDe(id, nueva.id, 'guardar')
    // una app nueva puede volver a la carpeta vacía: ahí no hay nada que instalar
    if (paquetes && existsSync(join(d, 'package.json'))) {
      if (!paquetesSanos(d)) throw new Aviso(tr('taller.aviso.paquetes_desconocidos'))
      await this.instalarPaquetes(d)
    }
    return configIA ?? []
  }
  /** «Dejarla como estaba» o «Volver a esta»: cambia el programa, nunca los pedidos ni las cuentas. */
  async volver(id: string, v: unknown) {
    this.libre(id)
    const p = this.leer(id)
    const a = String(v ?? p.porAceptar?.antes ?? '')
    const de = versiones(this.raiz, id).find((x) => x.id === a)
    if (!de) throw new Aviso(tr('taller.aviso.version_no_existe'))
    const d = this.dir(id)
    // lo que cambió en la configuración de las IA desde ese punto (volver no lo toca): la pantalla lo avisa
    let configIA: CambioConfigIA[] = []
    this.ocupados.add(id)
    try {
      await this.cerrar(id)
      this.guardar(id, { proceso: 'volver', fase: 'probando', ahora: tr('taller.ahora.vuelvo'), paso: 3 })
      configIA = await this.ponerVersion(id, a)
      const [c, x] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, x, d)
      this.anotar(id, 'puzel', p.porAceptar?.antes === a ? tr('taller.chat.deje_como_estaba') : tr('taller.chat.volvi', { texto: de.texto }), a)
      this.guardar(id, { fase: b.codigo === 0 ? 'lista' : 'con_pendientes', ahora: '', error: b.codigo === 0 ? '' : tr('taller.aviso.version_no_compila'), porAceptar: null, aMedias: '', detalles: [] })
    } finally {
      this.ocupados.delete(id)
    }
    return { ...this.ver(id), configIA }
  }

  /** Lo que tenía la original y sigue estando, y lo que la persona pidió sacar. */
  private queConserva(id: string) {
    const i = leerInventario(this.aparte(id))
    return i && { repo: i.original.repo, autor: i.original.autor, licencia: i.original.licencia, paginas: i.paginas, quitado: i.quitado, fotos: i.fotos }
  }

  /** «Usar esta como base»: copia una app abierta entera y después la conecta. */
  partir(datos: Record<string, unknown>): Proyecto {
    const repo = String(datos.base ?? '')
    if (!/^[\w.-]{1,100}\/[\w.-]{1,100}$/.test(repo) || repo.includes('..')) throw new Aviso(tr('taller.aviso.elige_app_lista'))
    const n = validar({ ...datos, tipo: 'tienda' })
    if (!sePuedeAislar()) throw new Aviso(noAisla())
    this.exige(n.agente)
    const p = this.nueva(n, 'otra')
    this.guardar(p.id, { origen: { repo, pista: limpio(datos.pista, 200), idioma: datos.idioma === 'es' ? 'es' : 'suyo' } })
    this.copiarBase(p.id)
    return this.leer(p.id)
  }
  private copiarBase(id: string) {
    const d = this.dir(id)
    const { repo, pista, idioma } = this.leer(id).origen!
    // una copia que quedó a medias se hace de nuevo entera, en una carpeta nueva
    const { nombre, creado } = this.leer(id)
    rmSync(d, { recursive: true, force: true })
    mkdirSync(join(d, '.puzel'), { recursive: true })
    writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ id, nombre, creado }, null, 2))
    this.guardar(id, { copiaGuardada: false })
    rmSync(this.aparte(id), { recursive: true, force: true })
    updateEstado(d, (e) => void (e.pedidos = []))
    const [cmd, ...a] = this.mcp.slice(0, -1)
    this.guardar(id, { proceso: 'copiar', fase: 'trabajando', paso: 0, ahora: tr('taller.ahora.bajo_original'), error: '', lento: false })
    const p = this.leer(id)
    const h = spawn(cmd!, [...a, 'partir', repo, '--dir', d, '--nombre', p.nombre, '--json', ...(pista ? ['--pista', pista] : []), ...(idioma === 'es' ? ['--espanol', 'true'] : [])], { cwd: d, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: entornoAgente() })
    this.trabajos.set(id, h)
    let cola = ''
    let listo: Preparada | null = null
    let error = ''
    let resto = ''
    h.stdout!.on('data', (x: Buffer) => {
      resto += String(x)
      const ls = resto.split('\n')
      resto = ls.pop() ?? ''
      for (const l of ls) {
        let j: { ahora?: string; listo?: Preparada; error?: string } = {}
        try {
          j = JSON.parse(l) as typeof j
        } catch {}
        if (j.ahora && this.trabajos.get(id) === h) this.guardar(id, { ahora: j.ahora })
        if (j.listo) listo = j.listo
        if (j.error) error = j.error
      }
    })
    h.stderr!.on('data', (x: Buffer) => (cola = (cola + String(x)).slice(-600)))
    h.on('error', (e) => (error = e.message))
    h.on('close', () => this.sinCaerse(id, () => {
      if (this.trabajos.get(id) !== h) return // la detuvo la persona
      this.trabajos.delete(id)
      if (!listo) return void this.guardar(id, { fase: 'fallo', ahora: '', error: error || limpio(cola, 300) || tr('taller.aviso.no_pude_copiar') })
      const b: Preparada = listo
      // antes de que entre un asistente: lo que Puzel va a creer después sale de la carpeta de la app
      mkdirSync(this.aparte(id), { recursive: true })
      for (const [de, a] of [['.puzel/inventario.json', 'inventario.json'], ['.puzel/pedido-conectar.md', 'pedido-conectar.md']] as const) if (existsSync(join(d, de))) renameSync(safeTarget(d, de), join(this.aparte(id), a))
      if (existsSync(join(d, ARCHIVO_TEXTOS))) writeFileSync(join(this.aparte(id), 'textos.json'), readFileSync(safeTarget(d, ARCHIVO_TEXTOS)))
      const e = esperado(this.raiz, { tipo: b.tipo, base: true, modelo: p.modelo, paginas: b.paginas })
      this.guardar(id, { base: b, tipo: b.tipo as TipoBase as Tipo, esperado: e, tope: Math.max(this.ajustes().tope, (e ?? 0) * 3), alEmpezar: avisoInicial({ paginas: b.paginas, base: true, esperado: e, cobro: cobroDe(p.agente, p.modelo) }) })
      void this.verCopia(id)
    }))
  }
  /** La copia ya está, sin haber gastado en IA: se arma y se fotografía para que la persona diga si es la que quería. */
  private async verCopia(id: string) {
    const d = this.dir(id)
    this.ocupados.add(id)
    this.guardar(id, { fase: 'probando', paso: 0, ahora: tr('taller.ahora.armo_copia') })
    const fotos = mkdtempSync(join(tmpdir(), 'puzel-copia-'))
    let arma = false
    try {
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      arma = b.codigo === 0
      const compila = arma
      let salida = b.salida
      // para mirarla basta con que la arme Vite: los errores de tipos los arregla después la IA
      if (!arma) {
        const [c2, a2] = comando(d, ['node', 'node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error'], { red: false })
        const v = await correr(c2, a2, d)
        arma = v.codigo === 0
        if (!arma) salida += `\n${v.salida}`
      }
      const f = arma ? await (await import('./partir/fotos')).fotosDe(d, fotos).catch(() => null) : null
      this.guardarCopia(id, true)
      this.version(id, 'La copia de la original, sin IA', fotos)
      // el diagnóstico sale de la copia, del armado y de las fotos; nada de esto usa IA
      const base = this.leer(id).base
      if (base) {
        try {
          this.guardar(id, { diagnostico: diagnosticar({ inv: leerInventario(this.aparte(id)), base, salida, compila, arma, fotos: f }) })
        } catch {}
      }
    } finally {
      rmSync(fotos, { recursive: true, force: true })
      this.ocupados.delete(id)
    }
    this.guardar(id, { fase: 'detenida', ahora: '', pausa: 'copia', error: arma ? '' : tr('taller.aviso.copia_no_abrir') })
  }
  /** El primer guardado de Git de una copia, una sola vez: así el panel de Git parte en 0 cambios. */
  private guardarCopia(id: string, alCopiar = false) {
    const p = this.leer(id)
    if (!p.origen?.repo || !p.base || p.copiaGuardada || this.trabajos.has(id) || (!alCopiar && this.ocupados.has(id))) return
    try {
      guardarCopia(this.raiz, id, p.origen.repo)
      this.guardar(id, { copiaGuardada: true })
    } catch {}
  }
  /** Lo que deja un asistente puede hacer fallar una lectura: eso detiene esa app, no el taller entero. */
  private sinCaerse(id: string, f: () => void) {
    try {
      f()
    } catch (e) {
      this.ocupados.delete(id)
      try {
        this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error: limpio(e instanceof Error ? e.message : e, 300) })
      } catch {}
    }
  }
  private conectar(id: string, seguir = false) {
    const d = this.dir(id)
    const f = join(this.aparte(id), 'pedido-conectar.md')
    if (!existsSync(f)) return void this.revisar(id)
    sinEnlaces(d)
    const faltan = seguir ? loPerdido(d, leerInventario(this.aparte(id))!).map((x) => `- ${x.donde}: ${x.que}`) : []
    void this.lanzar(id, `${seguir ? `Este trabajo quedó a medias: mira lo que ya está en servidor/rutas.ts y termina lo que falta.\n${faltan.slice(0, 30).join('\n')}\n\n` : ''}${readFileSync(f, 'utf8')}`, 'conectar')
  }
  private prepararTextos(id: string): boolean {
    const d = this.dir(id)
    const inv = leerInventario(this.aparte(id))
    if (!inv) return false
    sinEnlaces(d)
    const { lista } = sacarTextos(d, Object.keys(inv.archivos))
    if (!lista.length) return false
    const t = JSON.stringify(Object.fromEntries(lista.map((x, i) => [i, x]))).replace(/","(?=\d+":)/g, '",\n"')
    writeFileSync(safeTarget(d, ARCHIVO_TEXTOS), t)
    writeFileSync(join(this.aparte(id), 'textos.json'), t)
    rmSync(safeTarget(d, ARCHIVO_TRADUCIDOS), { force: true })
    return true
  }
  /** Los textos traducidos van a su lugar; desde ahí se compara si algo de la original se pierde. */
  private traducidos(id: string) {
    const d = this.dir(id)
    const inv = leerInventario(this.aparte(id))!
    sinEnlaces(d)
    const f = join(d, ARCHIVO_TRADUCIDOS)
    if (!existsSync(f) || statSync(f).size > 4_000_000) return
    let t: Record<string, unknown>
    try {
      t = JSON.parse(readFileSync(f, 'utf8')) as Record<string, unknown>
    } catch {
      return
    }
    // la IA de los textos solo tenía que escribir un archivo: lo demás tiene que estar igual que antes
    const textos = sacarTextos(d, Object.keys(inv.archivos))
    const original = JSON.parse(readFileSync(join(this.aparte(id), 'textos.json'), 'utf8')) as Record<string, string>
    if (textos.lista.length !== Object.keys(original).length || textos.lista.some((x, i) => original[String(i)] !== x)) return
    ponerTextos(d, textos, t)
    for (const a of Object.keys(inv.archivos)) inv.archivos[a] = esqueleto(a, readFileSync(join(d, a), 'utf8'))
    guardarInventario(this.aparte(id), inv)
  }

  /** `lanzar: false`: queda todo anotado y no parte ninguna IA (la llevan dos, equipo/rutas.ts). */
  crear(datos: Record<string, unknown>, lanzar = true): Proyecto {
    if (datos.base && !lanzar) throw new Aviso(tr('equipo.aviso.primero_terminar'))
    if (datos.base) return this.partir(datos)
    const n = validar(datos)
    if (!sePuedeAislar()) throw new Aviso(noAisla())
    this.exige(n.agente)
    if (!lanzar && this.trabajos.size >= 2) throw new Aviso(tr('taller.aviso.dos_apps'))
    if (esLocal(n.modelo)) this.exigePaquetes()
    const p = this.nueva(n, n.tipo)
    const pedido = armarPedido(n)
    updateEstado(join(this.raiz, p.id), (e) => void (e.pedidos = [pedido]))
    this.guardar(p.id, { proceso: 'crear' })
    if (lanzar) void this.lanzar(p.id, pedido, 'crear')
    return p
  }
  private nueva(n: NuevaApp, tipo: Tipo): Proyecto {
    mkdirSync(this.raiz, { recursive: true })
    let id = slug(n.nombre)
    // «Mis reglas» como nombre de una app escribiría su avance encima de las reglas de la persona
    if (RESERVADOS.test(id)) id = `app-${id}`.slice(0, 40).replace(/-+$/, '')
    const base = id
    for (let i = 2; existsSync(join(this.raiz, id)) || abiertaDe(this.raiz, id); i++) id = `${base}-${i}`
    // si hubo otra con ese nombre y se borró a mano, sus reglas no son de esta
    olvidarApp(this.raiz, id)
    const d = join(this.raiz, id)
    mkdirSync(join(d, '.puzel'), { recursive: true })
    const normal = esperado(this.raiz, { tipo, base: false, modelo: n.modelo, paginas: 0 })
    const p: Proyecto = { id, nombre: n.nombre, tipo, agente: n.agente, modelo: n.modelo, creado: new Date().toISOString(), fase: 'trabajando', paso: 0, ahora: tr('taller.ahora.empiezo'), reglas: null, costo: 0, tokens: 0, cambios: [], error: '', hecha: false, aMedias: '', lento: false, gasto: { ...GASTO_CERO }, esperado: normal, tope: Math.max(this.ajustes().tope, (normal ?? 0) * 3), alEmpezar: avisoInicial({ paginas: 0, base: false, esperado: normal, cobro: cobroDe(n.agente, n.modelo) }), detalles: [], vueltas: 0 }
    // en su carpeta solo queda la marca de que la hizo Puzel
    writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ id, nombre: n.nombre, creado: p.creado }, null, 2))
    this.escribir(id, p)
    return p
  }
  cambiar(id: string, texto: unknown, quien: Record<string, unknown> = {}) {
    const t = limpio(texto, 2000)
    if (!t) throw new Aviso(tr('taller.aviso.cuentame_cambiar'))
    this.libre(id)
    this.elegir(id, quien)
    const antes = this.leer(id)
    // «vuelve a la versión anterior» no necesita una IA
    const guardadas = versiones(this.raiz, id)
    if (/^\W*(vuelve|volver|devu[eé]lve\w*|d[eé]jal[ao])\b.{0,40}\b(anterior|antes|atr[aá]s|como estaba)\W*$/i.test(t) && (antes.porAceptar || guardadas.length > 1)) {
      this.anotar(id, 'tu', t)
      void this.volver(id, antes.porAceptar?.antes ?? guardadas[1]!.id).catch(() => {})
      return this.leer(id)
    }
    const charla = this.charla(id).slice(-8)
    this.anotar(id, 'tu', t)
    // «pásala al español» en una app que parte de otra: se traduce la lista de textos, sin tocar el código
    if (antes.base && antes.base.traducir === false && /^\W*(p[aá]sa|traduc|pon|deja|quiero)\S*\b.{0,40}\bespa[nñ]ol\b.{0,12}$/i.test(t) && this.prepararTextos(id)) {
      const antesDe = this.version(id, tr('taller.version.antes_pasar_espanol'))
      const p = this.guardar(id, { proceso: 'cambiar', porAceptar: null, antesDe: antesDe ?? '', cambios: [...antes.cambios, t].slice(-50), aMedias: '', vueltas: 0, pausa: '', tope: antes.costo + this.ajustes().tope })
      void this.lanzar(id, pedidoTextos(antes.nombre), 'textos')
      return p
    }
    const antesDe = this.version(id, guardadas.length ? tr('taller.version.antes_de', { texto: t.slice(0, 80) }) : tr('taller.version.como_estaba'))
    const p = this.guardar(id, { proceso: 'cambiar', porAceptar: null, antesDe: antesDe ?? '', cambios: [...antes.cambios, t].slice(-50), aMedias: t, paso: 2, ahora: tr('taller.ahora.leo_pediste'), vueltas: 0, pausa: '', tope: antes.costo + this.ajustes().tope })
    void this.lanzar(id, pedidoCambio(t, antes.aMedias, !!antes.base, charla), 'cambiar')
    return p
  }
  continuar(id: string, quien: Record<string, unknown> = {}) {
    this.libre(id)
    this.elegir(id, quien)
    const { aMedias, base, origen, etapa, costo, hecha, pausa } = this.leer(id)
    const inv = leerInventario(this.aparte(id))
    // seguir es decir que sí a gastar otro tanto; y es otra vuelta del mismo proceso
    const proceso: Proceso = (pausa === 'copia' && base) || (inv && !aMedias) ? 'arreglar' : origen && !base && !hecha ? 'copiar' : aMedias ? 'cambiar' : 'crear'
    this.guardar(id, { proceso, pausa: '', tope: costo + this.ajustes().tope, vueltas: 0 })
    // dijo que sí a la copia: recién ahora se usa la IA
    if (pausa === 'copia' && base) {
      this.guardar(id, { error: '', arregloDesde: Date.now() })
      if (base.traducir) void this.lanzar(id, pedidoTextos(this.leer(id).nombre), 'textos')
      else this.conectar(id)
      return this.leer(id)
    }
    if (origen && !base && !hecha) {
      this.copiarBase(id)
      return this.leer(id)
    }
    if (inv && !aMedias) {
      sinEnlaces(this.dir(id))
      if (etapa === 'textos' && base?.traducir) void this.lanzar(id, pedidoTextos(this.leer(id).nombre), 'textos')
      else if (!hecha || loPerdido(this.dir(id), inv).some((x) => x.clase === 'por_conectar')) this.conectar(id, etapa === 'conectar')
      else void this.revisar(id)
      return this.leer(id)
    }
    const pedido = readEstado(this.dir(id))?.pedidos[0]
    // sin saber qué pidió la persona, la IA inventaría: mejor preguntar
    if (!aMedias && !hecha && !pedido) throw new Aviso(tr('taller.aviso.no_anotado'))
    void this.lanzar(id, aMedias ? terminarCambio(aMedias) : existsSync(join(this.dir(id), 'package.json')) ? CONTINUAR : pedido!, aMedias ? 'cambiar' : 'crear')
    return this.leer(id)
  }
  /** Borra una app y todo lo que Puzel guardó de ella. Pide el nombre de vuelta: no hay cómo deshacerlo. */
  /** Abre una carpeta tuya sin moverla ni copiarla. */
  abrirCarpeta(x: Record<string, unknown>) {
    let a: ReturnType<typeof anotar>
    try {
      a = anotar(this.raiz, String(x.ruta ?? ''), limpio(x.nombre, 60) || undefined)
    } catch (e) {
      throw new Aviso(e instanceof Error ? e.message : tr('taller.aviso.no_pude_abrir_carpeta'))
    }
    if (RESERVADOS.test(a.id)) {
      quitar(this.raiz, a.id)
      throw new Aviso(tr('mis-reglas.aviso.nombre_reservado'))
    }
    if (!existsSync(this.ficha(a.id))) {
      olvidarApp(this.raiz, a.id)
      const gratis = MODELOS.opencode!.filter((m) => m.id.endsWith('-free'))
      const agente = this.ofrecidas()[0] ?? 'opencode'
      this.escribir(a.id, {
        id: a.id, agente, modelo: agente === 'opencode' ? gratis[0]!.id : MODELOS[agente]![0]!.id, nombre: a.nombre, tipo: 'otra', creado: a.creado,
        fase: 'lista', paso: 0, ahora: '', error: '', reglas: null, costo: 0, tokens: 0, cambios: [], hecha: true, aMedias: '', lento: false, abierta: true, gasto: { ...GASTO_CERO }, esperado: null, tope: this.ajustes().tope, detalles: [], vueltas: 0,
      } as Proyecto)
      // cómo estaba al abrirla, para poder volver; en una carpeta grande tarda, así que no se espera
      setTimeout(() => {
        try {
          guardarVersion(this.raiz, a.id, tr('taller.version.asi_al_abrir'))
        } catch {}
      }, 0)
    }
    return this.ver(a.id)
  }
  /** «Bajarla y abrirla»: una base del catálogo, tal como viene, en ~/Puzel-abiertas/<nombre>. */
  async bajarYAbrir(x: Record<string, unknown>) {
    const a = hecha(String(x.repo ?? ''))
    if (!a) throw new Aviso(tr('taller.aviso.elige_app_lista'))
    const { bajarParaAbrir, NoSePudo } = await import('./bajar-abierta')
    const dir = await bajarParaAbrir(a.repo).catch((e: unknown) => {
      throw new Aviso(e instanceof NoSePudo ? e.message : tr('taller.aviso.no_pude_bajar'))
    })
    return this.abrirCarpeta({ ruta: dir, nombre: a.nombre })
  }
  esAbierta = (id: string) => !!abiertaDe(this.raiz, id)
  /** La carpeta de la app (para las notas): falla si la app no existe o la carpeta tuya ya no está. */
  carpeta = (id: string) => this.dir(id)
  /** El chat: un punto de regreso antes de cada mensaje, la vigía sabe que el chat trabaja, y el mismo tope de gasto. */
  async enchufarChat() {
    // el chat se carga aparte: importa cosas del taller y no debe armar un ciclo al arrancar
    const { configurarChat } = await import('./chat')
    configurarChat(this, {
      mcp: this.mcp,
      antesDeMensaje: (id) => {
        if (this.trabajos.has(id) || this.ocupados.has(id) || this.enEquipo.has(id)) throw new Aviso(tr('taller.aviso.puzel_trabajando'))
        this.vigia.marcar(id, 'Chat', true)
        this.puntoDeRegreso(id, tr('taller.version.punto_chat'))
      },
      despuesDeMensaje: (id, r) => {
        this.vigia.marcar(id, 'Chat', false)
        if (r.archivos.length) this.puntoDeRegreso(id, tr('taller.version.chat_cambio', { que: r.archivos.length === 1 ? r.archivos[0] : tr('taller.version.n_archivos', { n: r.archivos.length }) }), 'Chat')
      },
      puedeGastar: (id) => {
        const p = this.leer(id)
        return p.costo < p.tope
      },
      anotarGasto: (id, usd) => {
        const p = this.leer(id)
        this.guardar(id, { costo: p.costo + usd })
      },
    })
  }
  /** «Código limpio»: lo último revisado y el modo, guardados fuera de la app (la IA no los puede tocar). */
  private archivoLimpio = (id: string) => join(this.raiz, '.puzel', 'limpio', `${id}.json`)
  limpio(id: string): { resultado: unknown; modo: string; arreglo?: string } {
    this.leer(id)
    try {
      const g = JSON.parse(readFileSync(this.archivoLimpio(id), 'utf8')) as { resultado: unknown; modo: string; arreglo?: string }
      return { resultado: g.resultado ?? null, modo: ['apagado', 'avisar', 'arreglar'].includes(g.modo) ? g.modo : 'avisar', ...(g.arreglo ? { arreglo: g.arreglo } : {}) }
    } catch {
      return { resultado: null, modo: 'avisar' }
    }
  }
  private guardarLimpio(id: string, g: object) {
    const f = this.archivoLimpio(id)
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, JSON.stringify(g))
    return g
  }
  async limpioPedir(id: string, x: Record<string, unknown>) {
    const L = await import('./limpio')
    const g = this.limpio(id)
    if (x.modo !== undefined) return this.guardarLimpio(id, { ...g, modo: L.leerModo(x.modo) })
    this.libre(id)
    const inv = join(this.aparte(id), 'inventario.json')
    const revisar = () => L.revisarLimpio(this.dir(id), existsSync(inv) ? { inventario: inv } : {})
    if (x.arreglar !== true) {
      this.ocupados.add(id)
      try {
        return this.guardarLimpio(id, { ...g, resultado: await revisar(), arreglo: '' })
      } finally {
        this.ocupados.delete(id)
      }
    }
    if (g.modo !== 'arreglar') throw new Aviso(tr('taller.aviso.primero_avisa_arregla'))
    if (this.leer(id).abierta) throw new Aviso(tr('taller.aviso.carpeta_tuya_no_arreglo'))
    const p = this.leer(id)
    // a la app que hizo una IA de este computador no se le manda el código a una de internet sin que la persona lo pida (ni al revés)
    const todas = this.ofrecidas().flatMap((a) => MODELOS[a]!.map((m) => ({ agente: a, modelo: m.id }))).filter((m) => esLocal(m.modelo) === esLocal(p.modelo))
    // aquí la IA la elige Puzel: Codex, solo si no hay otra distinta de la que hizo la app
    const sinCodex = todas.filter((m) => m.agente !== 'codex')
    const disponibles = sinCodex.some((m) => m.modelo !== p.modelo) ? sinCodex : todas
    const r = await L.arreglarLimpio({ agente: p.agente, modelo: p.modelo }, disponibles, {
      revisar,
      probarReglas: async () => (p.abierta ? [] : (await comprobar(this.dir(id))).resultados.map((y) => ({ n: y.regla, estado: y.estado }))),
      guardarVersion: (t) => this.version(id, t) ?? '',
      volverA: (v) => void volverA(this.raiz, id, v),
      // la otra IA trabaja con el mismo encierro y el mismo tope de gasto; después vuelve la de siempre
      pedirA: async (ia, pedido) => {
        const era = { agente: p.agente, modelo: p.modelo }
        this.guardar(id, { agente: ia.agente as AgentName, modelo: ia.modelo })
        try {
          await this.lanzar(id, pedido, 'cambiar')
          while (this.trabajos.has(id) || this.ocupados.has(id)) await new Promise((ok) => setTimeout(ok, 2000))
        } finally {
          this.guardar(id, era)
        }
      },
    })
    return this.guardarLimpio(id, { ...g, resultado: r.despues ?? r.antes, arreglo: r.texto })
  }
  /** Quién trabaja en cada app, para anotar en el historial quién cambió qué. */
  readonly vigia = new Vigia((id, quien) => this.puntoDeRegreso(id, tr('taller.version.cambios_de', { quien }), quien))
  private puntoDeRegreso(id: string, texto: string, quien = '') {
    // lo que hace Puzel por su cuenta ya guarda sus versiones
    if (this.trabajos.has(id) || this.ocupados.has(id) || this.enEquipo.has(id)) return
    try {
      guardarVersion(this.raiz, id, texto, undefined, quien === 'Afuera' ? 'Afuera' : quien)
    } catch {}
  }
  /** La vigía mira la carpeta (al abrir la app en la pantalla o cuando alguien avisa que trabaja en ella). */
  private mirarCarpeta(id: string) {
    try {
      this.vigia.vigilar(id, this.dir(id), () => {
        const v = versiones(this.raiz, id)[0]
        return !!v && cambio(this.raiz, id, v.id)
      })
    } catch {}
  }
  /** La terminal, el chat o Archivos avisan que alguien empieza o termina de trabajar. */
  actividad(x: Record<string, unknown>) {
    const quien = limpio(x.quien, 40)
    if (!/^[\p{L}\p{N} ,.-]{2,40}$/u.test(quien)) throw new Aviso(tr('taller.aviso.quien'))
    let id = typeof x.id === 'string' ? x.id : ''
    if (!id && typeof x.carpeta === 'string') {
      const c = x.carpeta.replace(/\/+$/, '')
      id = this.lista().find((p) => {
        try {
          return this.dir(p.id) === c
        } catch {
          return false
        }
      })?.id ?? ''
    }
    if (!id) return { otras: [] }
    this.dir(id)
    // sin esto, si la app no estaba abierta en la pantalla nadie miraba la carpeta y lo que hizo la terminal no quedaba
    this.mirarCarpeta(id)
    const trabajando = x.trabajando === true
    const estaba = this.vigia.ocupada(id).includes(quien)
    if (this.vigia.marcar(id, quien, trabajando)) this.puntoDeRegreso(id, tr('taller.version.punto_trabaje', { quien }))
    else if (!trabajando && estaba) {
      // terminó: su punto se guarda ya, con su nombre (si no cambió nada, guardarVersion no crea otro). La vigía, que espera
      // a que la carpeta quede quieta, llegaría tarde o diría «Afuera» si el aviso de fin llega antes que el del disco.
      const q = this.vigia.quien(id, Date.now())
      this.puntoDeRegreso(id, tr('taller.version.cambios_de', { quien: q }), q)
    }
    return { otras: this.vigia.ocupada(id, quien) }
  }
  /** «Restaurar contenido» de la Escala de tiempo (`scm/restaurar`, linea-tiempo.ts): guarda antes un punto de regreso. */
  restaurar(id: string, x: Record<string, unknown>) {
    this.dir(id)
    try {
      this.libre(id)
      this.puntoDeRegreso(id, tr('motor-linea-tiempo.antes_restaurar', { archivo: typeof x.ruta === 'string' ? x.ruta.slice(0, 200) : '' }), 'Tú')
      this.vigia.marcar(id, 'Tú', true)
      try {
        return L.restaurarArchivo(this.raiz, id, x)
      } finally {
        this.vigia.marcar(id, 'Tú', false)
      }
    } catch (e) {
      if (e instanceof GitError || (e instanceof Error && /^(No escribo|Esta carpeta|La configuración)/.test(e.message))) throw new Aviso(e.message)
      throw e
    }
  }
  /** «Control de código fuente» igual al de VS Code (scm.ts; contrato en docs/scm/contrato.md). */
  async scm(id: string, que: string, leer: boolean, x: Record<string, unknown>) {
    const S = await import('./scm')
    const d = this.dir(id)
    try {
      if (leer) {
        if (que === 'estado') (this.guardarCopia(id), asegurarRepo(this.raiz, id))
        if (que === 'puntos') return { puntos: L.puntos(this.raiz, id, { max: Math.min(300, Number(x.cuantos) || 100) }) }
        // los puntos del Historial local (sin internos), con sus renglones y si tienen foto
        const puntos = () => {
          const fotos = new Map(versiones(this.raiz, id).map((v) => [v.id, v.foto]))
          return L.puntos(this.raiz, id, { max: 100 }).map((p) => ({ ...p, foto: fotos.get(p.id) ?? false }))
        }
        const r = S.leer(d, que, x, puntos)
        if (r === undefined) throw new Aviso(tr('taller.aviso.no_existe'))
        return r
      }
      if (que === 'iniciar') return asegurarRepo(this.raiz, id), S.estadoScm(d)
      if (que === 'restaurar') return this.restaurar(id, x)
      const toca = Object.hasOwn(S.TOCAN, que)
      // lo que cambia o borra archivos: antes, un punto de regreso, y la vigía sabe que fuiste tú
      if (toca) {
        this.libre(id)
        this.puntoDeRegreso(id, tr(S.TOCAN[que]!), 'Tú')
        this.vigia.marcar(id, 'Tú', true)
      }
      try {
        const r = S.hacer(d, que, x)
        if (r === undefined) throw new Aviso(tr('taller.aviso.no_existe'))
        return r
      } finally {
        if (toca) this.vigia.marcar(id, 'Tú', false)
      }
    } catch (e) {
      if (e instanceof GitError || (e instanceof Error && e.constructor.name === 'NoCopia') || (e instanceof Error && /^(Hay un|Esta carpeta|La configuración)/.test(e.message))) throw new Aviso(e.message)
      throw e
    }
  }
  /** «Control de código»: el Git de verdad de la app, como en VS Code (cambios.ts). */
  async git(id: string, que: string, x: Record<string, unknown>) {
    const C = await import('./cambios')
    const d = this.dir(id)
    try {
      const lee: Record<string, () => unknown> = {
        cambios: () => (this.guardarCopia(id), asegurarRepo(this.raiz, id), x.traer === '1' ? C.traer(d) : C.estado(d)),
        diferencia: () => C.diferencia(d, x.ruta, x.preparado === '1'),
        historial: () => ({ commits: C.historial(d) }),
        'commit-archivos': () => ({ archivos: C.archivosDe(d, x.hash) }),
        'git-salida': () => ({ texto: C.salidaDe(d) }),
        'ultimo-commit': () => C.delUltimoCommit(d, x.ruta),
      }
      if (Object.hasOwn(lee, que)) return lee[que]!()
      const hace: Record<string, () => unknown> = {
        commit: () => C.guardarCambios(d, x),
        preparar: () => C.preparar(d, x),
        quitar: () => C.quitar(d, x),
        subir: () => C.subir(d),
        traer: () => C.traer(d, true),
        remoto: () => C.agregarRemoto(d, x),
        'borrar-rama': () => C.borrarRama(d, x),
        'deshacer-commit': () => C.deshacerCommit(d),
        github: async () => {
          const { crearRepositorio } = await import('./copia')
          crearRepositorio(d, { usuario: limpio(x.usuario, 60), nombre: limpio(x.nombre, 100) })
          return C.estado(d)
        },
      }
      if (Object.hasOwn(hace, que)) return await hace[que]!()
      // lo que cambia o borra archivos: antes, un punto de regreso, y la vigía sabe que fuiste tú
      const tocan: Record<string, [string, () => unknown]> = {
        rama: [tr('taller.version.antes_rama'), () => C.cambiarRama(d, x)],
        bajar: [tr('taller.version.antes_pull'), () => C.bajar(d)],
        sincronizar: [tr('taller.version.antes_sync'), () => C.sincronizar(d)],
        descartar: [tr('taller.version.antes_descartar'), () => C.descartar(d, x)],
        stash: [tr('taller.version.antes_stash'), () => C.stash(d, x)],
        resolver: [tr('taller.version.antes_resolver'), () => C.resolver(d, x)],
      }
      if (!Object.hasOwn(tocan, que)) throw new Aviso(tr('taller.aviso.no_existe'))
      this.libre(id)
      this.puntoDeRegreso(id, tocan[que]![0], 'Tú')
      this.vigia.marcar(id, 'Tú', true)
      try {
        return tocan[que]![1]()
      } finally {
        this.vigia.marcar(id, 'Tú', false)
      }
    } catch (e) {
      if (e instanceof GitError || (e instanceof Error && e.constructor.name === 'NoCopia') || (e instanceof Error && /^(Hay un|Esta carpeta|La configuración)/.test(e.message))) throw new Aviso(e.message)
      throw e
    }
  }
  deshacer(id: string, v: unknown) {
    this.libre(id)
    try {
      return deshacerSolo(this.raiz, id, String(v ?? ''))
    } catch (e) {
      throw new Aviso(e instanceof Error ? e.message : tr('taller.aviso.no_pude_deshacer'))
    }
  }
  async borrar(id: string, x: Record<string, unknown>) {
    const p = this.leer(id)
    if (x.confirmo !== p.nombre) throw new Aviso(tr('taller.aviso.falta_confirmacion'))
    // la revisión con las reglas de AWS se va con la app: se detiene y se olvida lo guardado
    await (await import('./revision-aws/rutas')).olvidarRevision(this.raiz, id)
    await (await this.conEquipo()).olvidar(id)
    // el chat se cierra antes: si no, volvería a escribir lo que se va a borrar
    await (await import('./celular/telegram')).telegramDe(this).olvidar(id)
    ;(await import('./chat')).chatsDe(this).olvidar(id)
    // una carpeta tuya: solo sale de la lista. La carpeta no se toca
    if (p.abierta) {
      if (this.trabajos.has(id)) this.detener(id)
      await this.cerrar(id)
      // sus puntos de regreso escondidos salen de su Git; sus ramas y commits no se tocan
      borrarVersiones(this.raiz, id)
      quitar(this.raiz, id)
      olvidarApp(this.raiz, id)
      // la marca de correo leído no se quita: los archivos siguen ahí (correo-leido.ts)
      const guarda = join(this.raiz, '.puzel')
      for (const f of [join(guarda, 'versiones', id), join(guarda, 'servicios', 'apps', `${id}.json`), this.archivoCharla(id), ...conversacionesDe(this.raiz, id), this.ficha(id)]) await rm(f, { recursive: true, force: true })
      return this.lista()
    }
    if (this.prueba(id)) await this.dejarPrueba(id)
    if (this.trabajos.has(id)) this.detener(id)
    if (this.ocupados.has(id)) throw new Aviso(tr('taller.aviso.revisando_app'))
    await this.cerrar(id)
    const guarda = join(this.raiz, '.puzel')
    await rm(join(this.raiz, id), { recursive: true, force: true })
    // sus reglas propias se van con ella; las de su tipo y las de siempre quedan
    olvidarApp(this.raiz, id)
    quitarMarca(this.raiz, id)
    for (const f of [this.aparte(id), join(guarda, 'versiones', id), join(guarda, 'servicios', 'apps', `${id}.json`), this.archivoCharla(id), ...conversacionesDe(this.raiz, id), this.ficha(id)]) await rm(f, { recursive: true, force: true })
    return this.lista()
  }
  /** Hace algo con la app quieta: mientras dura, nadie la cambia (Mis reglas la compila y la prueba). */
  async mientras<T>(id: string, f: () => Promise<T>): Promise<T> {
    if (this.trabajos.has(id) || this.ocupados.has(id) || this.enEquipo.has(id)) throw new Aviso(tr('taller.aviso.trabajando_app'))
    this.ocupados.add(id)
    try {
      return await f()
    } finally {
      this.ocupados.delete(id)
    }
  }
  /** La IA de esa app, si está instalada, encendida en Ajustes y le queda gasto. */
  iaPara(id: string): { agente: AgentName; modelo: string } {
    const { agente, modelo, costo, tope } = this.leer(id)
    if (!sePuedeAislar()) throw new Aviso(noAisla())
    this.exige(agente)
    if (costo >= tope && pagaPorUso(agente, modelo)) throw new Aviso(tr('mis-reglas.proponer.tope'))
    return { agente, modelo }
  }
  /** Suma uso de la IA fuera de un cambio. false: se pasó del tope. */
  gastar(id: string, usd: number, tokens: number): boolean {
    try {
      const p = this.leer(id)
      const q = this.guardar(id, { costo: p.costo + usd, tokens: p.tokens + tokens, gasto: { ...p.gasto, reglas: p.gasto.reglas + usd } })
      return q.costo < q.tope || !pagaPorUso(q.agente, q.modelo)
    } catch {
      return false // se borró la app
    }
  }
  private libre(id: string) {
    if (this.trabajos.has(id) || this.ocupados.has(id) || this.enEquipo.has(id)) throw new Aviso(tr('taller.aviso.trabajando_app'))
    if (this.trabajos.size >= 2) throw new Aviso(tr('taller.aviso.dos_apps'))
  }
  detener(id: string) {
    this.dir(id)
    this.equipo?.alDetener(id)
    const h = this.trabajos.get(id)
    this.trabajos.delete(id)
    if (h) matar(h)
    return this.guardar(id, { fase: 'detenida', ahora: '', lento: false })
  }

  // ---- dos IA en equipo: el director vive en equipo/, y usa el lanzamiento, las versiones y las comprobaciones de aquí
  async conEquipo(): Promise<MotorEquipo> {
    const { MotorEquipo } = await import('./equipo/motor')
    return (this.equipo ??= new MotorEquipo(this.manos()))
  }
  async retomarEquipos() {
    if (existsSync(join(this.raiz, '.puzel', 'equipo'))) (await this.conEquipo()).retomar(this.lista().map((p) => p.id))
  }
  private medidaDe = (id: string) => {
    const { reglas, detalles } = this.leer(id)
    return { reglas: reglas ? { cumple: reglas.cumple, total: reglas.total } : null, detalles: detalles.length }
  }
  /** Lo que «Seguir» haría, dicho como un pedido para dos IA. '' si no hay nada, o si es una copia que todavía se está conectando. */
  private pendiente(p: Proyecto): string {
    if (p.aMedias) return p.aMedias
    if (!p.hecha) return p.base || p.origen ? '' : (readEstado(this.dir(p.id))?.pedidos[0] ?? '')
    const faltan = [...p.detalles.map((x) => `${x.donde}: ${x.que}`), ...this.ver(p.id).pendientes.map((x) => `Regla de calidad ${x.n}: ${x.regla}`)]
    return faltan.length ? `Puzel revisó la app y encontró esto. Arréglalo, sin rehacer ni quitar nada:\n${faltan.slice(0, 60).map((x) => `- ${x}`).join('\n')}` : ''
  }
  /** Entre un turno y otro no hay ningún programa andando, pero para la persona el trabajo sigue. */
  private aLaVista<P extends Proyecto>(p: P) {
    const equipo = this.equipo?.resumen(p.id) ?? null
    const sigue = this.enEquipo.has(p.id)
    return { ...p, equipo, ...(sigue && p.fase !== 'trabajando' && p.fase !== 'probando' ? { fase: 'trabajando' as Fase, ahora: tr('taller.ahora.compruebo_resultado') } : {}) }
  }
  protected manos(): Manos {
    const errores = (salida: string) => limpioVarias(salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 25).join('\n') || salida, 3000)
    // compilar y probar corre código de la IA: hasta que se cierre el turno, tampoco puede escribir en lo que no debía tocar
    const cierra = <C extends Cuidado | null>(d: string, c: C): C => {
      if (c) cerradas.set(d, c.montar)
      else cerradas.delete(d)
      return c
    }
    const sinSalida = (d: string) => {
      let build: unknown
      try {
        build = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')).scripts?.build
      } catch {}
      return build ? 'npm run build falló sin decir por qué: córrelo y mira.' : 'Falta un package.json con «npm run build»: así comprueba Puzel la app.'
    }
    const compilar = async (id: string) => {
      const d = this.dir(id)
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      // con --silent npm no dice nada si no hay qué correr: la otra IA tiene que saber qué falta
      return { compila: b.codigo === 0, error: b.codigo === 0 ? '' : errores(b.salida) || sinSalida(d) }
    }
    return {
      raiz: this.raiz,
      app: (id) => {
        const p = this.leer(id)
        return { nombre: p.nombre, hecha: p.hecha, pendiente: () => this.pendiente(p), abierta: !!p.abierta, ahora: p.ahora, costo: p.costo, tokens: p.tokens, medida: this.medidaDe(id) }
      },
      exigir: (x) => {
        const { agente, modelo } = (x ?? {}) as { agente: AgentName; modelo: string }
        if (typeof agente !== 'string' || !Object.hasOwn(MODELOS, agente) || !MODELOS[agente]!.some((m) => m.id === modelo)) throw new Aviso(tr('taller.validar.elige_quien'))
        if (!sePuedeAislar()) throw new Aviso(noAisla())
        this.exige(agente)
        return { agente, modelo }
      },
      mismoCupo: (a, b) => cupoDe(a) === cupoDe(b),
      nombreIA: (x) => `${AGENT_LABEL[x.agente]} ${MODELOS[x.agente]?.find((m) => m.id === x.modelo)?.titulo.split(/[,，]/)[0] ?? x.modelo}`.slice(0, 40).trim(),
      topeNormal: () => this.ajustes().tope,
      libre: (id) => !this.trabajos.has(id) && !this.ocupados.has(id) && !this.vigia.ocupada(id).length,
      tomar: (id) => void this.enEquipo.add(id),
      soltar: (id, ajeno) => {
        this.enEquipo.delete(id)
        cerradas.delete(join(this.raiz, id))
        if (ajeno) return
        const p = this.leer(id)
        this.guardar(id, { fase: !p.hecha ? 'detenida' : p.detalles.length || (p.reglas && p.reglas.cumple < p.reglas.total) ? 'con_pendientes' : 'lista', ahora: '', lento: false, error: '', aMedias: '', pausa: '' })
      },
      empezar: (id, dijo) => {
        this.libre(id)
        this.anotar(id, 'tu', dijo)
        this.guardar(id, { porAceptar: null, antesDe: '', arregloDesde: 0, cambios: [...this.leer(id).cambios, ...(dijo ? [limpio(dijo, 2000)] : [])].slice(-50) })
      },
      cuidar: async (id, v, noTocar) => {
        // al cerrarse, la app termina de escribir sus datos: eso no lo hizo la IA
        await this.cerrar(id)
        const d = this.dir(id)
        return cierra(d, cuidar(d, carpetaCuidado(this.raiz, id), v, noTocar.length ? archivosDeVersion(this.raiz, id, v) : new Set(), noTocar))
      },
      retomarCuidado: (id, v, noTocar) => cierra(this.dir(id), retomarCuidado(this.dir(id), carpetaCuidado(this.raiz, id), v, noTocar)),
      lanzar: (id, ia, pedido, o) =>
        new Promise<FinTurno>((ok) => {
          const p = this.leer(id)
          this.guardar(id, { proceso: 'cambiar', paso: 2, ahora: tr('taller.ahora.leo_pediste'), pausa: '', tope: p.costo + o.queda, vueltas: 99 })
          this.lanzarla(id, pedido, 'equipo', { ia, soloLeer: o.soloLeer, noTocar: o.noTocar, alPartir: o.alPartir, alDecir: o.alDecir, fin: ok }).then(
            () => {
              // no alcanzó a partir: la detuvieron mientras se preparaba, o no se pudo encerrar
              if (this.trabajos.has(id)) return
              const { fase, error } = this.leer(id)
              ok({ corte: fase === 'fallo' ? 'falla' : 'persona', error, dijo: '' })
            },
            (e: unknown) => ok({ corte: 'falla', error: e instanceof Error ? e.message : String(e), dijo: '' }),
          )
        }),
      cortar: (id) => void this.detener(id),
      version: (id, texto, quien) => {
        const v = guardarVersion(this.raiz, id, texto, undefined, quien).id
        this.inventarioDe(id, v, 'guardar')
        return v
      },
      reponerPunto: (id, v) => reponerPunto(this.raiz, id, v),
      quitarEnlaces: (id) => {
        const d = this.dir(id)
        const ls = [...enlacesDe(d)]
        // el enlace, nunca a dónde apunta
        for (const l of ls) rmSync(join(d, l), { force: true })
        return ls
      },
      existe: (id, r) => existsSync(join(this.dir(id), r)),
      archivos: (id, a, b) => archivosEntre(this.raiz, id, a, b),
      diferencia: (id, a, b) => diferenciaEntre(this.raiz, id, a, b),
      compilar,
      comprobar: async (id, tarea) => {
        // aMedias: si la tarea pide sacar algo, no cuenta como perdido. vueltas: que no mande a arreglar por su cuenta
        this.guardar(id, { aMedias: tarea, vueltas: 99, antesDe: '', porAceptar: null, arregloDesde: 0 })
        let armo = { compila: false, salida: '' }
        const p = await conGit(this.dir(id), () => this.revisar(id, '', (x) => (armo = x)))
        // la revisión misma falló: no hay medida, y la de antes no sirve
        if (armo.compila && p.error && p.error !== tr('taller.aviso.sin_pruebas')) throw new Error(p.error)
        const faltan = armo.compila ? this.ver(id).pendientes : []
        const error = armo.compila ? limpioVarias([p.error, ...p.detalles.slice(0, 25).map((x) => `${x.donde}: ${x.que}`), ...faltan.slice(0, 25).map((x) => `Regla ${x.n}: ${x.regla}`)].filter(Boolean).join('\n'), 3000) : errores(armo.salida) || sinSalida(this.dir(id))
        return { compila: armo.compila, error, medida: this.medidaDe(id) }
      },
      regresar: async (id, v, medida) => {
        await this.cerrar(id)
        const mal = await this.ponerVersion(id, v).then(() => null, (e: unknown) => e)
        // esa versión ya estaba probada: solo se arma de nuevo, para que se pueda abrir. Si los paquetes no se pudieron
        // reponer pero el código volvió y arma, sirve igual
        const { compila } = await compilar(id)
        if (mal && (!compila || cambio(this.raiz, id, v))) throw mal
        this.guardar(id, { reglas: medida.reglas, ...(medida.detalles ? {} : { detalles: [] }) })
      },
      deshacer: async (id, desde, hasta) => {
        const d = this.dir(id)
        await this.cerrar(id)
        const lock = () => (existsSync(join(d, 'package-lock.json')) ? readFileSync(join(d, 'package-lock.json'), 'utf8') : '')
        const era = lock()
        try {
          if (!deshacerSolo(this.raiz, id, hasta, desde).ok) return false
        } catch {
          return false
        }
        if (lock() !== era && paquetesSanos(d)) await this.instalarPaquetes(d)
        return true
      },
      decir: (id, texto) => this.anotar(id, 'puzel', texto),
    }
  }

  private async lanzar(id: string, pedido: string, etapa: Etapa) {
    await this.lanzarla(id, pedido, etapa).catch((e: unknown) =>
      this.sinCaerse(id, () => {
        throw e
      }),
    )
  }
  private conReglas(id: string, pedido: string): string {
    try {
      return conMisReglas(this.raiz, id, pedido)
    } catch (e) {
      // el archivo de reglas está dañado: seguir sin ellas sería romperlas callado
      throw e instanceof NoSeGuarda ? new Aviso(e.message) : e
    }
  }
  private async lanzarla(id: string, pedido: string, etapa: Etapa, turno?: Turno) {
    const d = this.dir(id)
    void this.cerrar(id) // nunca la app andando mientras el agente trabaja en su carpeta
    const { agente, modelo } = turno?.ia ?? this.leer(id)
    const soloLeer = !!turno?.soloLeer
    // la app que se probó puede escribir en su carpeta: la configuración del agente se hace de nuevo cada vez, para que
    // no le agregue permisos ni programas propios
    // en una carpeta tuya no se borra tu configuración, y Puzel no lanza una IA por su cuenta que la obedezca: ahí se usa
    // la terminal o el chat, donde la ves trabajar
    if (this.leer(id).abierta) throw new Aviso(tr('taller.aviso.carpeta_tuya_pide_ia'))
    // todo lo que se le pide a la IA sobre una app pasa por aquí: crear, cambiar, continuar, arreglar, conectar, traducir y limpiar
    pedido = this.conReglas(id, pedido)
    for (const f of ['opencode.json', 'opencode.jsonc', '.opencode', '.mcp.json', '.claude', '.codex', 'CLAUDE.md', 'AGENTS.md']) rmSync(safeTarget(d, f), { recursive: true, force: true })
    // a Codex sus instrucciones y las herramientas de Puzel le llegan con el pedido, sin dejar archivos en la app
    if (agente !== 'codex' && !soloLeer) prepareProject(d, agente, this.mcp)
    this.guardar(id, { fase: 'trabajando', error: '', falla: '', lento: false, etapa, ...(etapa === 'textos' ? { paso: 1, ahora: tr('taller.ahora.traduzco_textos') } : etapa === 'conectar' ? { paso: 2, ahora: tr('taller.ahora.conecto_datos') } : {}) })
    let yaProbo = false
    let dijo = ''
    if (etapa === 'cambiar') sinEnlaces(d)
    const compilado = etapa === 'cambiar' ? marca(d) : ''
    const args =
      agente === 'codex'
        ? [UNA_VEZ]
        : soloLeer
        ? agente === 'claude'
          ? ['-p', pedido, '--model', modelo, '--output-format', 'stream-json', '--verbose', '--tools', 'Read,Glob,Grep', '--strict-mcp-config', '--setting-sources', 'user']
          : ['run', pedido, '--format', 'json', '--model', modelo, '--dir', d, '--print-logs', '--log-level', 'ERROR']
        : agente === 'claude'
        ? ['-p', pedido, '--agent', 'puzel', '--model', modelo, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--mcp-config', join(d, '.mcp.json'), '--strict-mcp-config', '--allowedTools', 'Bash,Read,Write,Edit,Glob,Grep,mcp__puzel']
        : ['run', pedido, '--format', 'json', '--model', modelo, '--auto', '--agent', 'puzel', '--dir', d, '--print-logs', '--log-level', 'ERROR']
    let e: Encerrado
    let entrega = ''
    const sigueEnPie = () => (JSON.parse(readFileSync(this.ficha(id), 'utf8')) as Proyecto).fase === 'trabajando'
    this.ocupados.add(id)
    try {
      // si la app puede leer el correo de la persona, o ya lo leyó: la misma red cuidada que en el chat
      const cuidado = process.env.PUZEL_SIN_ENCIERRO ? null : (await import('./puente-servicios')).cuidadoDelCorreo(this.raiz, id, 'crear', agente)
      if (cuidado && agente === 'claude') args.push('--disallowedTools', 'WebSearch')
      // primero la sesión: si falta no se arma nada, y si se renovó, el encierro ya conoce el pase nuevo para ocultarlo
      const pase = agente === 'codex' ? await entradaCodex() : null
      if (pase) entrega = `${JSON.stringify({ entrada: cuidado ? entradaDeMentira(pase, cuidado.pase) : pase, modelo, pedido, ...(soloLeer ? {} : { instrucciones: AGENT_INSTRUCTIONS, mcp: mcpCodex(this.mcp) }) })}\n`
      if (esLocal(modelo) && !existsSync(join(d, 'node_modules'))) this.exigePaquetes()
      const local = esLocal(modelo) ? await iaLocalDe(this.raiz).preparar(modelo) : undefined
      e = process.env.PUZEL_SIN_ENCIERRO ? sinEncerrar(agente, args, entornoAgente()) : await encerrarAgente(d, agente, modelo, args, { app: { raiz: this.raiz, id }, cuidado, local, ...(soloLeer ? { soloLeer, ...(agente === 'codex' ? { solo: cuidado ? [] : RED_CODEX } : {}) } : { noTocar: turno?.noTocar }) })
    } catch (x) {
      if (!sigueEnPie()) return
      return void this.guardar(id, { fase: 'fallo', ahora: '', error: x instanceof Error ? x.message : String(x) })
    } finally {
      this.ocupados.delete(id)
    }
    // la persona la detuvo mientras se preparaba el encierro
    if (!sigueEnPie()) return e.limpiar()
    // con sus propios procesos: un «pkill node» del agente no cierra el Studio, y al detenerlo se cierra todo lo suyo
    const h = spawn(e.cmd, e.args, {
      cwd: d,
      detached: true,
      stdio: [entrega ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      env: { ...e.env, PWD: d, PUZEL_ROOT: d, OPENCODE_CONFIG_CONTENT: configDe(e, { permission: { external_directory: 'deny', ...(soloLeer ? { bash: 'deny', edit: 'deny', webfetch: 'deny', websearch: 'deny', task: 'deny' } : {}) } }), ...(soloLeer ? { OPENCODE_DISABLE_PROJECT_CONFIG: '1' } : {}) },
    })
    this.trabajos.set(id, h)
    if (turno && h.pid) turno.alPartir(h.pid)
    h.stdin?.on('error', () => {}) // se cerró antes de leer: lo cuenta su salida
    h.stdin?.end(entrega)
    let cola = ''
    let error = ''
    // la referencia de ese error y lo que el asistente escribió en sus registros: ahí va la causa
    let ref = ''
    let registro = ''
    // por qué lo detuvo Puzel, si lo detuvo
    let razon = ''
    // se acabó el uso: para dos IA en equipo no es lo mismo que fallar
    let agotado = false
    const cortar = (por: string) => {
      razon ||= por
      matar(h)
    }
    // una IA en el propio computador trabaja más lento y no gasta: se le da el triple de tiempo
    const calma = esLocal(modelo) ? 3 : 1
    const tope = setTimeout(() => cortar(tr('taller.aviso.tardo_demasiado')), 75 * 60_000 * calma)
    // se cuenta de a pasos y no con la hora: si el computador se suspende, ese rato no es silencio
    let quieto = 0
    const reloj = setInterval(() => {
      if (this.trabajos.get(id) !== h) return
      quieto += this.espera.cada
      if (quieto >= this.espera.corta * calma) cortar(tr('taller.aviso.dejo_responder'))
      else if (quieto >= this.espera.avisa * calma && !this.leer(id).lento) this.guardar(id, { lento: true })
    }, this.espera.cada)
    const lineas = (f: (l: string) => void) => {
      let resto = ''
      return (x: Buffer) => {
        resto += String(x)
        const ls = resto.split('\n')
        resto = (ls.pop() ?? '').slice(-1_000_000)
        if (this.trabajos.get(id) === h) ls.forEach(f)
      }
    }
    h.stdout!.on('data', lineas((l) => {
      const t = traducir(l, d)
      turno?.alDecir(l)
      if (t.error) ref = t.ref ?? ''
      if (t.error) agotado = !!t.agotado || limiteAgotado(t.error)
      else if (t.tokens) agotado = false
      if (t.error) error = agotado ? avisoLimite(agente, modelo) : t.error
      else if (t.tokens) error = ref = registro = '' // siguió trabajando después del tropiezo: ya no explica nada
      quieto = 0
      const p = this.leer(id)
      if (!Object.keys(t).length && !p.lento) return
      if (t.dice?.trim()) dijo = t.dice.trim()
      yaProbo ||= !!t.reglas
      const mas = t.costo ?? 0
      const en: keyof Gasto = etapa === 'arreglar' ? (p.detalles.length ? 'conservar' : 'reglas') : yaProbo ? 'reglas' : 'armar'
      const paso = p.base && t.paso !== undefined ? Math.max(etapa === 'textos' ? 1 : 2, t.paso) : t.paso
      const costo = p.costo + mas
      this.guardar(id, { lento: false, paso: Math.max(p.paso, paso ?? 0), ahora: etapa === 'textos' ? p.ahora : (t.ahora ?? p.ahora), reglas: t.reglas ?? p.reglas, costo, gasto: { ...p.gasto, [en]: p.gasto[en] + mas }, tokens: p.tokens + (t.tokens ?? 0) })
      // gratis no se paga: ahí el límite lo pone el propio servicio
      // Claude dice lo que costó recién en su último mensaje: en equipo eso ya es el final, y cortarlo botaría lo hecho
      const esElFinal = !!turno && t.dice !== undefined && t.costo !== undefined
      if (mas && costo > p.tope && pagaPorUso(agente, modelo) && !esElFinal) {
        this.guardar(id, { pausa: 'gasto' })
        cortar(' ')
      }
    }))
    h.stderr!.on('data', lineas((l) => {
      registro = sumarRegistro(registro, l)
      if (agente === 'opencode' && /\blevel=ERROR\b/.test(l)) return void (limiteAgotado(l) && ((agotado = true), cortar(avisoLimite(agente, modelo))))
      cola = `${cola}${l}\n`.slice(-600)
    }))
    h.on('error', (x) => (error = x.message))
    h.on('close', (codigo) => this.sinCaerse(id, () => {
      clearTimeout(tope)
      clearInterval(reloj)
      e.limpiar()
      if (this.trabajos.get(id) !== h) return turno?.fin({ corte: 'persona', error: '', dijo }) // la detuvo la persona
      this.trabajos.delete(id)
      const pausa = razon === ' '
      if (!razon && (error || codigo !== 0)) {
        const f = explicarFalla({ error, ref, registro, claves: e.claves })
        error = f.texto
        this.guardar(id, { falla: f.detalle })
      }
      error = pausa ? '' : razon || error
      // en equipo, qué sigue lo dice el director (equipo/): aquí solo se cuenta cómo terminó
      if (turno) {
        this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error: '', pausa: '' })
        return turno.fin({ corte: pausa ? 'gasto' : agotado ? 'cupo' : error || codigo !== 0 ? 'falla' : '', error: error || (codigo !== 0 && !pausa ? tr('taller.aviso.asistente_cerro') : ''), dijo })
      }
      if (pausa) return void this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error: '' })
      if (etapa === 'textos' && !error && codigo === 0) {
        this.traducidos(id)
        if (this.leer(id).hecha) {
          this.guardar(id, { base: { ...this.leer(id).base!, traducir: true }, aMedias: 'Pásala al español' })
          return void this.revisar(id, '')
        }
        return this.conectar(id)
      }
      // era una pregunta: no cambió nada, solo se responde
      const q = this.leer(id)
      if (etapa === 'cambiar' && !error && codigo === 0 && q.antesDe && !cambio(this.raiz, id, q.antesDe) && marca(d) === compilado) {
        this.anotar(id, 'puzel', dijo || tr('taller.chat.no_cambie_nada'))
        return void this.guardar(id, { fase: q.detalles.length || (q.reglas && q.reglas.cumple < q.reglas.total) ? 'con_pendientes' : 'lista', ahora: '', lento: false, aMedias: '', cambios: q.cambios.slice(0, -1) })
      }
      if (etapa === 'cambiar' && dijo) this.anotar(id, 'puzel', dijo)
      // con la original copiada ya hay proyecto: si falló antes de terminar, se sigue desde ahí
      if (etapa === 'textos' || (etapa === 'conectar' && (error || codigo !== 0))) return void this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error: error || tr('taller.aviso.asistente_cerro') })
      if (!existsSync(join(d, 'package.json'))) return void this.guardar(id, { fase: 'fallo', ahora: '', lento: false, error: error || limpio(sinSecretos(cola, e.claves), 300) || tr('taller.aviso.termino_sin_crear', { codigo }) })
      if (!error && codigo !== 0) error = tr('taller.aviso.asistente_cerro')
      // una app nueva sin terminar también puede compilar: es la base vacía, y no hay que decir que está lista
      if (error && !this.leer(id).hecha) return void this.guardar(id, { fase: 'detenida', ahora: '', lento: false, error })
      void this.revisar(id, error)
    }))
  }

  /** Al terminar el agente no se le cree: se compila y se prueba aquí. `fallo`: por qué no terminó el asistente ('' si terminó bien). */
  async revisar(id: string, fallo?: string, /** quien la revisa es el equipo, que ya la tiene tomada */ alArmar?: (x: { compila: boolean; salida: string }) => void): Promise<Proyecto> {
    if (!alArmar) this.libre(id)
    this.ocupados.add(id)
    const d = this.dir(id)
    // si el cambio no terminó, la app puede seguir funcionando, pero se dice que el cambio quedó a medias
    // vuelve a mandar a arreglar: el arreglo sigue, todavía no se mide
    let sigue = false
    const cierre = { ahora: '', lento: false, ...(fallo === undefined ? {} : { error: fallo, ...(fallo ? {} : { aMedias: '' }) }) }
    try {
      // lo que escribió el asistente se prueba sin red: solo ve los servicios de mentira
      App.aislar = true
      this.guardar(id, { fase: 'probando', lento: false, paso: 4, ahora: tr('taller.ahora.compruebo_resultado') })
      const [c, a] = comando(d, ['npm', 'run', 'build', '--silent'], { red: false })
      const b = await correr(c, a, d)
      alArmar?.({ compila: b.codigo === 0, salida: b.salida })
      if (b.codigo !== 0) {
        // la persona dijo «Arreglarla» a una copia que no arma: lo que no deja armarla también es parte del arreglo
        const q0 = this.leer(id)
        if (!fallo && q0.arregloDesde && q0.vueltas < 3 && q0.pausa !== 'gasto') {
          const errores = b.salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 25).map((l) => ({ donde: tr('motor-barrido.armar.donde'), que: limpio(l, 300) }))
          this.guardar(id, { vueltas: q0.vueltas + 1, fase: 'trabajando', ahora: tr('taller.ahora.arreglo_armarla'), detalles: errores })
          this.ocupados.delete(id)
          sigue = true
          void this.lanzar(id, `Esta copia todavía no compila. ${pedidoArreglar(errores, 0, true, '')}`, 'arreglar')
          return this.leer(id)
        }
        return this.guardar(id, { ...cierre, fase: 'con_pendientes', error: fallo || tr('taller.aviso.no_compila_dos', { error: limpio(b.salida.split('\n').filter((l) => /error/i.test(l)).slice(0, 3).join(' · '), 400) }) })
      }
      this.guardar(id, { hecha: true })
      const p = this.leer(id)
      const inv = leerInventario(this.aparte(id))
      sinEnlaces(d)
      // lo que la persona pidió sacar no es una pérdida; lo que salió sin que lo pidiera, sí
      const pidioSacar = !!p.aMedias && SACAR.test(p.aMedias)
      const perdido = inv && !pidioSacar ? loPerdido(d, inv) : []
      let reglasP = p.reglas
      let faltanReglas = 0
      let sinPruebas = false
      if (p.tipo !== 'pagina') {
        const r = (await comprobar(d)).resultados
        sinPruebas = r.length === 0
        reglasP = sinPruebas ? null : { cumple: r.filter((x) => x.estado === 'cumple').length, total: r.length }
        faltanReglas = reglasP ? r.length - reglasP.cumple : 0
      }
      this.guardar(id, { reglas: reglasP, paso: 3, ahora: tr('taller.ahora.abro_paginas') })
      const { revisarPantalla } = await import('./comprobar/pantalla')
      const fotos = mkdtempSync(join(tmpdir(), 'puzel-fotos-'))
      const pantalla = !existsSync(join(d, 'servidor')) && !existsSync(join(d, 'dist', 'index.html')) ? { faltas: [] } : await revisarPantalla(d, { fotos, ...(inv ? { paginas: inv.paginas } : {}) }).catch((e: unknown) => ({ faltas: [{ donde: tr('motor-barrido.mirar.la_app'), que: tr('motor-barrido.mirar.no_abre', { error: limpio(e instanceof Error ? e.message : e, 200) }) }] }))
      const detalles = [...perdido, ...pantalla.faltas]
      const q = this.guardar(id, { detalles })
      if (!fallo && (detalles.length || faltanReglas) && q.vueltas < (q.base ? 3 : 1) && q.pausa !== 'gasto') {
        this.guardar(id, { vueltas: q.vueltas + 1, fase: 'trabajando', ahora: tr('taller.ahora.arreglo_revision') })
        this.ocupados.delete(id)
        sigue = true
        rmSync(fotos, { recursive: true, force: true })
        void this.lanzar(id, pedidoArreglar(detalles, faltanReglas, !!q.base, q.aMedias), 'arreglar')
        return this.leer(id)
      }
      if (!fallo && inv && p.aMedias) aceptarCambio(d, this.aparte(id), p.aMedias)
      const bien = !detalles.length && !faltanReglas && !sinPruebas
      const v = this.version(id, p.aMedias || (q.base ? tr('taller.version.quedo_conectada') : tr('taller.version.app_completa')), fotos)
      rmSync(fotos, { recursive: true, force: true })
      // se compara con la copia que la persona vio y aprobó: si ya no se parece, se le dice
      if (q.base && v) await this.compararConCopia(id, v).catch(() => {})
      // la persona mira el antes y el después y decide
      if (!fallo && p.aMedias && q.antesDe && v && v !== q.antesDe) this.guardar(id, { porAceptar: { antes: q.antesDe, ahora: v } })
      if (!fallo && !p.cambios.length && q.costo && !q.arregloDesde && !this.enEquipo.has(id)) anotarMedida(this.raiz, { tipo: q.tipo, base: !!q.base, modelo: q.modelo, paginas: q.base?.paginas ?? 0, costo: q.costo })
      return this.guardar(id, { ...cierre, error: fallo || (sinPruebas ? tr('taller.aviso.sin_pruebas') : ''), reglas: reglasP, fase: bien ? 'lista' : 'con_pendientes' })
    } catch (e) {
      return this.guardar(id, { ...cierre, fase: 'con_pendientes', error: fallo || limpio(e instanceof Error ? e.message : e, 400) })
    } finally {
      this.ocupados.delete(id)
      if (!sigue) this.medirArreglo(id, fallo)
    }
  }
  /** Terminó el arreglo que siguió a la copia: se anota lo que costó y tardó, con el diagnóstico de antes. */
  private medirArreglo(id: string, fallo?: string) {
    try {
      const q = this.leer(id)
      if (!q.arregloDesde) return
      this.guardar(id, { arregloDesde: 0 })
      if (fallo || !q.diagnostico) return
      const minutos = Math.max(0.01, Math.round(((Date.now() - q.arregloDesde) / 60_000) * 100) / 100)
      anotarMedida(this.raiz, { tipo: q.tipo, base: true, modelo: q.modelo, paginas: q.base?.paginas ?? 0, costo: q.costo, rasgos: soloRasgos(q.diagnostico), minutos })
    } catch {}
  }

  private async compararConCopia(id: string, v: string) {
    const copia = versiones(this.raiz, id).find((x) => x.texto === 'La copia de la original, sin IA' && x.foto)
    const a = copia && fotoDe(this.raiz, id, copia.id)
    const b = fotoDe(this.raiz, id, v)
    if (!copia || !a || !b) return
    const { parecido, POCO_PARECIDA } = await import('./parecido')
    const n = await parecido(a, b)
    this.guardar(id, { distinta: n < POCO_PARECIDA ? { parecido: n, copia: copia.id } : null })
  }
  /**
   * Antes de encender la app: si package.json nombra paquetes que no están instalados (la carpeta llegó sin node_modules,
   * o la IA agregó una pieza sin instalarla), se instalan como al volver a una versión. Si no se puede, se dice en simple.
   */
  private async ponerPaquetes(d: string) {
    const faltan = paquetesSinInstalar(d)
    if (!faltan.length) return
    const cuales = faltan.slice(0, 3).join(', ') + (faltan.length > 3 ? '…' : '')
    if (!existsSync(join(d, 'package-lock.json')) || !paquetesSanos(d)) throw new Aviso(tr('taller.aviso.falta_pieza_desconocida', { paquetes: cuales }), faltan.join('\n'))
    const r = await this.instalarPaquetes(d)
    const siguen = paquetesSinInstalar(d)
    if (siguen.length) throw new Aviso(tr('taller.aviso.falta_pieza_no_se_pudo', { paquetes: siguen.slice(0, 3).join(', ') + (siguen.length > 3 ? '…' : '') }), limpioVarias(r.salida))
  }
  /** Los paquetes de una app que escribió un asistente se instalan encerrados y sin ejecutar sus instaladores (antes, paquetesSanos). */
  protected async instalarPaquetes(d: string): Promise<{ codigo: number; salida: string }> {
    rmSync(safeTarget(d, '.npmrc'), { force: true })
    if (!puedeEncerrar() && !process.env.PUZEL_SIN_ENCIERRO) throw new Aviso(noAisla())
    const [ci, ai] = comando(d, ['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--silent', '--registry=https://registry.npmjs.org/'])
    return correr(ci, ai, d)
  }
  /** Abre la app para mirarla: con correos, pagos e IA de mentira, y sus datos guardados en .puzel/vista. */
  abrir(id: string) {
    // dos páginas pueden pedirla a la vez: se enciende una sola
    let p = this.abriendo.get(id)
    if (!p) this.abriendo.set(id, (p = (process.env.PUZEL_ESCRITORIO ? this.encender(id) : this.encenderSinPrograma(id)).finally(() => this.abriendo.delete(id))))
    return p
  }
  /**
   * En un navegador corriente nada impide que la app mande afuera lo que la IA leyó de una cuenta: la vista cuidada es la
   * del programa de escritorio. Aquí una app marcada no se abre, y se cierra si otro Puzel la marca mientras se mira.
   */
  private async encenderSinPrograma(id: string): Promise<ReturnType<Taller['ver']>> {
    this.dir(id)
    if (!this.cortes.has(id)) this.cortes.set(id, await atenderCorte(this.raiz, id, () => void this.apagar(id)).catch((e: Error) => Promise.reject(new Aviso(e.message))))
    const cuidada = async () => {
      if (!leyoCorreo(this.raiz, id)) return
      await this.apagar(id)
      throw new Aviso(tr('taller.aviso.vista_solo_programa'))
    }
    await cuidada()
    const r = await this.encender(id)
    // se pudo marcar mientras se encendía
    await cuidada()
    return r
  }
  private abriendo = new Map<string, Promise<ReturnType<Taller['ver']>>>()
  private async encender(id: string): Promise<ReturnType<Taller['ver']>> {
    const d = this.dir(id)
    if (this.vistas.has(id)) return this.ver(id)
    if (this.trabajos.has(id) || this.ocupados.has(id) || this.enEquipo.has(id)) throw new Aviso(tr('taller.aviso.trabajando_app'))
    if (this.leer(id).abierta) return this.encenderAbierta(id, d)
    if (!existsSync(join(d, 'dist'))) throw new Aviso(tr('taller.aviso.nada_mostrar'))
    await this.ponerPaquetes(d)
    if (this.leer(id).tipo === 'pagina') {
      const { puertoLibre } = await import('./comprobar/arnes')
      const puerto = await puertoLibre()
      const ver = ['node', 'node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(puerto), '--strictPort', '--configLoader', 'runner']
      const puente = puedeEncerrar() ? await abrirPuente(puerto, 0) : null
      const [c, a] = puente ? comando(d, ['node', '--input-type=module', '-e', puente.programa, String(puerto), '0', ...ver], { red: false }) : comando(d, ver)
      const datos = safeTarget(d, '.puzel/vista')
      mkdirSync(datos, { recursive: true })
      const h = spawn(c, a, { cwd: d, detached: true, stdio: 'ignore', env: entornoLimpio(puente ? { PUZEL_PUENTE: puente.carpeta, PUZEL_DATOS: datos } : {}) })
      h.on('close', () => puente?.cerrar())
      const url = `http://127.0.0.1:${puerto}`
      this.vistas.set(id, { app: null, proceso: h, serv: null, url })
      h.on('exit', () => this.vistas.delete(id))
      for (let i = 0; i < 80 && this.vistas.has(id); i++) {
        if (await fetch(url).then((r) => r.ok, () => false)) return this.ver(id)
        await new Promise((ok) => setTimeout(ok, 150))
      }
      await this.apagar(id)
      throw new Aviso(tr('taller.aviso.pagina_no_abrio'))
    }
    const serv = await new Servicios().abrir()
    const datos = safeTarget(d, '.puzel/vista')
    const app = new App(d, serv, {}, { datos } as App)
    app.aislada = true
    serv.alPagar = async (c, crudo, firma) => {
      await fetch(`${app.url}/api/pagos/aviso`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-firma': firma }, body: crudo, signal: AbortSignal.timeout(10_000) }).catch(() => {})
      return `${app.url}/pago?pedido=${encodeURIComponent(c.pedidoId)}&estado=${c.estado === 'aprobado' ? 'pagado' : 'rechazado'}`
    }
    serv.extra['POST /ia'] = () => ({ texto: tr('taller.vista.respuesta_ia_prueba'), tokens: 20 })
    serv.extra['POST /push'] = serv.extra['POST /sms'] = () => ({ ok: true })
    serv.extra['POST /convertidor'] = () => ({ estado: 'listo', duracion: 60 })
    serv.extra['POST /transferencias'] = () => ({ estado: 'pagada' })
    this.vistas.set(id, { app, proceso: null, serv, url: '' })
    try {
      await app.iniciar()
    } catch (e) {
      await this.apagar(id)
      const dijo = String(e instanceof Error ? e.message : e)
      // el detalle plegado: todo lo que escribió la app al caerse (con su pila), sin la ruta de la carpeta
      const pila = limpioVarias(app.salida.replaceAll(d, '.')) || dijo
      if (this.leer(id).aMedias) throw new Aviso(tr('taller.aviso.app_no_abrio_a_medias'), pila)
      // lo de Node (la pila) no se entiende: se dice qué pasó y qué hacer, y lo técnico queda plegado
      const falta = paqueteQueFalta(dijo)
      if (falta) throw new Aviso(paquetesDeclarados(d).includes(falta) ? tr('taller.aviso.falta_pieza_no_instalo', { paquetes: falta }) : tr('taller.aviso.falta_pieza_sin_nombrar', { paquetes: falta }), pila)
      throw new Aviso(tr('taller.aviso.app_no_abrio'), pila)
    }
    this.vistas.get(id)!.url = app.url
    return this.ver(id)
  }
  /** Una carpeta tuya: se enciende su servidor de prueba (Next, Nuxt, Astro, SvelteKit o Vite), encerrado y sin internet, como las demás. */
  private async encenderAbierta(id: string, d: string): Promise<ReturnType<Taller['ver']>> {
    if (!existsSync(join(d, 'package.json'))) throw new Aviso(tr('taller.aviso.carpeta_sin_app_web'))
    const { puertoLibre } = await import('./comprobar/arnes')
    const { servidorDe } = await import('./servidor-de-prueba')
    const puerto = await puertoLibre()
    const s = servidorDe(d, puerto)
    if (!s) throw new Aviso(tr('taller.aviso.no_se_encender'))
    if (!s.cmd) throw new Aviso(tr('taller.aviso.faltan_paquetes', { nombre: s.nombre }))
    const ver = s.cmd
    const puente = puedeEncerrar() ? await abrirPuente(puerto, 0) : null
    const [c, a] = puente ? comando(d, ['node', '--input-type=module', '-e', puente.programa, String(puerto), '0', ...ver], { red: false }) : comando(d, ver)
    const h = spawn(c, a, { cwd: d, detached: true, stdio: 'ignore', env: entornoLimpio({ ...s.env, PORT: String(puerto), ...(puente ? { PUZEL_PUENTE: puente.carpeta } : {}) }) })
    h.on('close', () => puente?.cerrar())
    const url = `http://127.0.0.1:${puerto}`
    this.vistas.set(id, { app: null, proceso: h, serv: null, url })
    h.on('exit', () => this.vistas.delete(id))
    // Next, Nuxt y Astro arman la primera página al pedirla: puede tardar
    for (let i = 0; i < 400 && this.vistas.has(id); i++) {
      if (await fetch(url, { signal: AbortSignal.timeout(20_000) }).then((r) => r.status < 500, () => false)) return this.ver(id)
      await new Promise((ok) => setTimeout(ok, 150))
    }
    await this.apagar(id)
    throw new Aviso(tr('taller.aviso.prueba_terminal'))
  }
  async cerrar(id: string) {
    await this.abriendo.get(id)?.catch(() => {})
    await this.apagar(id)
  }
  /** Sin esperar a que termine de abrir: la usa también quien la está abriendo, cuando no resulta. */
  private async apagar(id: string) {
    const v = this.vistas.get(id)
    this.vistas.delete(id)
    this.cortes.get(id)?.()
    this.cortes.delete(id)
    await v?.app?.detener()
    if (v?.proceso) matar(v.proceso)
    v?.serv?.cerrar()
  }
  async cerrarTodo() {
    await import('./celular/telegram').then(({ telegramDe }) => telegramDe(this).parar()).catch(() => {})
    const { vivo } = this
    this.vivo = null
    vivo?.parar()
    this.equipo?.cerrar()
    iaLocalDe(this.raiz).pararPrueba()
    for (const h of this.trabajos.values()) matar(h)
    this.trabajos.clear()
    void import('./mis-reglas/proponer').then((p) => p.pararPropuestas())
    for (const id of [...this.vistas.keys()]) await this.cerrar(id)
    // que alcancen a guardar lo que encontraron y a borrar su copia
    const revisiones = import('./revision-aws/rutas').then((r) => r.pararRevisiones(this.raiz)).catch(() => {})
    await Promise.race([Promise.all([vivo?.hecho.catch(() => {}), revisiones]), new Promise((ok) => setTimeout(ok, 5000).unref())])
  }

  async comparar(id: string): Promise<string> {
    const { comparar, escribirComparacion } = await import('./comparar')
    const d = this.dir(id)
    sinEnlaces(d)
    return readFileSync(await escribirComparacion(d, await comparar(d, /^(pagina|otra)$/.test(this.leer(id).tipo) ? undefined : `${CONTRATOS[this.leer(id).tipo as keyof typeof CONTRATOS].intro} servidor`), false), 'utf8')
  }

  /** Qué falta para publicarla y dónde. Solo informa: crear cuentas, pagar y publicar lo hace la persona. */
  async publicar(id: string) {
    const d = this.dir(id)
    sinEnlaces(d)
    const { loadInfraData } = await import('./infra')
    const datos = loadInfraData()
    const p = this.ver(id)
    const faltan = p.pendientes.filter((x) => x.falta).length
    const conServidor = p.tipo !== 'pagina'
    // las pruebas fijas de seguridad (hallazgos de ataques que ya no entraban): si algo volvió a entrar, se frena
    const volvio = fijasQueVolvieron(d).length
    return {
      lista: p.fase === 'lista' && !volvio,
      ...(volvio ? { frenada: true } : {}),
      avisos: [...(p.fase !== 'lista' ? [tr('taller.publicar.aviso_ultima_prueba')] : []), ...(faltan ? [tr('taller.publicar.aviso_reglas_faltan', { n: faltan })] : []), ...(volvio ? [tr('ciber.publicar.freno', { n: volvio })] : [])],
      opciones: (conServidor ? CON_DISCO() : SIN_SERVIDOR()).map(([h, nota, desde]) => {
        const x = datos.precios.hosting[h]!
        const n = x.precio
        // donde lo gratis no guarda datos, el precio parte del plan que sí
        return { nombre: x.nombre.replace(/\s*\(.*\)$/, ''), precios: desde ? [desde, n[1], n[2]] : n, nota, url: x.fuente }
      }),
      revisado: datos.revisado,
      pasos: [
        { id: 'lugar', titulo: tr('taller.publicar.paso1.titulo'), detalle: tr('taller.publicar.paso1.detalle') },
        ...(conServidor
          ? [
              { id: 'subir', titulo: tr('taller.publicar.paso2_servidor.titulo'), detalle: tr('taller.publicar.paso2_servidor.detalle', { carpeta: join(this.raiz, id) }) },
              { id: 'disco', titulo: tr('taller.publicar.paso3.titulo'), detalle: tr('taller.publicar.paso3.detalle') },
              { id: 'claves', titulo: tr('taller.publicar.paso4.titulo'), detalle: tr('taller.publicar.paso4.detalle') },
              { id: 'correos', titulo: tr('taller.publicar.paso_correos.titulo'), detalle: tr('taller.publicar.paso_correos.detalle') },
              ...(existsSync(join(d, 'servidor')) && codigoDe(join(d, 'servidor')).some((f) => !f.archivo.startsWith('base/') && f.texto.includes('PAGO_URL')) ? [{ id: 'pagos', titulo: tr('taller.publicar.paso_pagos.titulo'), detalle: tr('taller.publicar.paso_pagos.detalle') }] : []),
              ...(p.tipo === 'ia' ? [{ id: 'ia', titulo: tr('taller.publicar.paso_ia.titulo'), detalle: tr('taller.publicar.paso_ia.detalle') }] : []),
            ]
          : [{ id: 'subir', titulo: tr('taller.publicar.paso2_pagina.titulo'), detalle: tr('taller.publicar.paso2_pagina.detalle', { carpeta: join(this.raiz, id, 'dist') }) }]),
        { id: 'probar', titulo: tr('taller.publicar.paso_prueba.titulo'), detalle: conServidor ? tr('taller.publicar.paso_prueba.detalle_servidor') : tr('taller.publicar.paso_prueba.detalle_pagina') },
        ...(conServidor ? [{ id: 'respaldos', titulo: tr('taller.publicar.paso_respaldos.titulo'), detalle: tr('taller.publicar.paso_respaldos.detalle') }] : []),
      ],
    }
  }
}

/** Una app de Puzel guarda sus datos en un archivo: solo sirve un lugar con disco fijo. [lugar, aviso, precio mínimo con disco] */
const CON_DISCO = (): [string, string, number?][] => [
  ['render', tr('taller.publicar.disco.render'), 7],
  ['railway', tr('taller.publicar.disco.railway')],
  ['fly', tr('taller.publicar.disco.fly')],
]
const SIN_SERVIDOR = (): [string, string, number?][] => [
  ['cloudflare', tr('taller.publicar.sin_servidor.cloudflare')],
  ['netlify', tr('taller.publicar.sin_servidor.netlify')],
  ['vercel', tr('taller.publicar.sin_servidor.vercel')],
]

let funciones: Record<string, { apps: [string, string][]; funciones: [string, string][] }> | undefined
const FUNCIONES = () => (funciones ??= JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '..', 'data', 'reglas', 'referencias.json'), 'utf8')) as NonNullable<typeof funciones>)

/**
 * El servidor MCP de Puzel para Codex. Codex le pasa a un MCP muy pocas variables: sin las de la red y las de npm no
 * podría instalar ni abrir el navegador de pruebas. Con espera larga (probar una app tarda) y sin preguntar: nadie mira.
 */
export const mcpCodex = ([command, ...args]: string[]) =>
  command ? { puzel: { command, args, startup_timeout_sec: 60, tool_timeout_sec: 600, default_tools_approval_mode: 'approve', env_vars: ['PUZEL_ROOT', 'PUZEL_CASA_REAL', 'PLAYWRIGHT_BROWSERS_PATH', 'npm_config_cache', 'npm_config_update_notifier', 'HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy', 'NODE_USE_ENV_PROXY'] } } : undefined

/** Lo que el agente necesita para partir con la cuenta de la persona, y nada más: otras claves de su terminal no pasan. */
export const entornoAgente = (env: NodeJS.ProcessEnv = process.env): Record<string, string> =>
  Object.fromEntries(Object.entries(env).filter((x): x is [string, string] => x[1] !== undefined && /^(PATH|HOME|USER|LOGNAME|SHELL|LANG|LC_\w+|TZ|TERM|TMPDIR|XDG_\w+|NVM_DIR|npm_config_cache|https?_proxy|no_proxy|HTTPS?_PROXY|NO_PROXY|CODEX_HOME|OPENCODE_\w+|ANTHROPIC_\w+|CLAUDE_CONFIG_DIR|CLAUDE_CODE_OAUTH_TOKEN)$/.test(x[0])))

/**
 * Huella de toda la carpeta de la app, también de lo que no entra en las versiones (lo compilado, los paquetes, las
 * claves). Usa la fecha de cambio del sistema, que un programa no puede elegir. Si algo no se puede leer, no calza nunca.
 */
function marca(dir: string): string {
  try {
    const h = createHash('sha256')
    const ver = (d: string, raiz: boolean) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        // lo que escribe Puzel al abrir al asistente
        // y el Git de la app: los puntos de regreso escriben ahí
        if (raiz && /^(\.puzel|\.git|\.opencode|opencode\.json|\.claude|\.codex|\.mcp\.json)$/.test(e.name)) continue
        const p = join(d, e.name)
        if (e.isDirectory()) {
          h.update(`${p}/\n`)
          ver(p, false)
        } else {
          const s = lstatSync(p)
          h.update(`${p}:${s.mode}:${s.size}:${s.ctimeMs}\n`)
        }
      }
    }
    ver(dir, true)
    return h.digest('hex')
  } catch {
    return randomBytes(16).toString('hex')
  }
}
/** Los paquetes vienen solo del registro de npm: nada de direcciones propias, git ni carpetas. */
function paquetesSanos(dir: string): boolean {
  try {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Record<string, unknown>
    for (const k of ['dependencies', 'devDependencies', 'optionalDependencies']) for (const v of Object.values((pkg[k] ?? {}) as Record<string, unknown>)) if (typeof v !== 'string' || /[:/]/.test(v.replace(/^npm:@?[\w.-]+(\/[\w.-]+)?@/, ''))) return false
    if (pkg.workspaces || pkg.overrides) return false
    // este otro archivo le gana al lock: si está, no se sabe qué instalaría
    if (existsSync(join(dir, 'npm-shrinkwrap.json'))) return false
    const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8')) as { lockfileVersion?: number; dependencies?: unknown; packages?: Record<string, { resolved?: string; link?: boolean; integrity?: string; inBundle?: boolean }> }
    const ps = Object.entries(lock.packages ?? {})
    if (lock.lockfileVersion !== 3 || lock.dependencies || ps.length < 2) return false
    type Raiz = { bundleDependencies?: unknown; bundledDependencies?: unknown }
    const pk = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Raiz
    const raiz = (lock.packages?.[''] ?? {}) as Raiz
    if (pk.bundleDependencies || pk.bundledDependencies || raiz.bundleDependencies || raiz.bundledDependencies) return false
    const deNpm = (p: (typeof ps)[number][1]) => !p.link && !!p.resolved?.startsWith('https://registry.npmjs.org/') && /^sha(512|384|256|1)-/.test(p.integrity ?? '')
    /** Uno que viene dentro de otro paquete vale solo si el que lo trae es de npm y está comprobado. */
    const adentro = (k: string): boolean => {
      const arriba = k.slice(0, k.lastIndexOf('/node_modules/'))
      const p = k.includes('/node_modules/') ? lock.packages?.[arriba] : undefined
      return !!p && (p.inBundle && !p.resolved ? adentro(arriba) : deNpm(p))
    }
    return ps.every(([k, p]) => k === '' || deNpm(p) || (p.inBundle === true && !p.link && p.resolved === undefined && adentro(k)))
  } catch {
    return false
  }
}

function matar(h: ChildProcess) {
  if (!h.pid || h.exitCode !== null) return
  try {
    process.kill(-h.pid, 'SIGKILL')
  } catch {}
}
/** Todo lo que se compila pasa por aquí: es código de la app o de la IA, y sus Git van cuidados. */
function correr(cmd: string, args: string[], cwd: string): Promise<{ codigo: number; salida: string }> {
  return conGit(cwd, (env) => correrCon(env, cmd, args, cwd)).catch((e: unknown) => ({ codigo: 1, salida: `error: ${e instanceof Error ? e.message : String(e)}` }))
}
function correrCon(env: Record<string, string>, cmd: string, args: string[], cwd: string): Promise<{ codigo: number; salida: string }> {
  return new Promise((ok) => {
    const h = spawn(cmd, args, { cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: entornoLimpio(env) })
    let salida = ''
    const junta = (x: Buffer) => (salida = (salida + String(x)).slice(-50_000))
    h.stdout!.on('data', junta)
    h.stderr!.on('data', junta)
    const t = setTimeout(() => matar(h), 5 * 60_000)
    h.on('error', (e) => (salida += e.message))
    h.on('close', (c) => (clearTimeout(t), ok({ codigo: c ?? 1, salida })))
  })
}

const igual = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)]
  return x.length === y.length && timingSafeEqual(x, y)
}
async function cuerpo(req: IncomingMessage, tope = 50_000): Promise<Record<string, unknown>> {
  const p: Buffer[] = []
  let n = 0
  for await (const c of req) {
    n += (c as Buffer).length
    if (n > tope) throw new Aviso(tr('taller.aviso.demasiado_texto'))
    p.push(c as Buffer)
  }
  const j = p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Aviso(tr('taller.aviso.no_entendi_pedido'))
  return j
}
/** ¿Entró a su cuenta? Se pregunta al propio programa; las claves no se leen ni se muestran. null: no se sabe. */
export function sesionDe(a: AgentName): Promise<boolean | null> {
  return new Promise((ok) => {
    const [c, args] = a === 'claude' ? ['claude', ['auth', 'status', '--json']] : a === 'opencode' ? ['opencode', ['auth', 'list']] : ['codex', ['login', 'status']]
    // desde una carpeta vacía: el programa no tiene por qué escribir en la de Puzel ni en otra
    const vacia = mkdtempSync(join(tmpdir(), 'puzel-sesion-'))
    execFile(c, args, { timeout: 15_000, env: entornoAgente(), cwd: vacia }, (e, t, alLado) => {
      rmSync(vacia, { recursive: true, force: true })
      if (a === 'claude') {
        try {
          return ok((JSON.parse(t) as { loggedIn?: boolean }).loggedIn === true)
        } catch {
          return ok(null)
        }
      }
      if (a === 'opencode') return ok(/[1-9]\d* credentials?/.test(t.replace(/\x1b\[[0-9;]*m/g, '')) ? true : /0 credentials/.test(t) ? false : null)
      // Codex lo dice por la salida de errores; si falló por otra cosa, no se sabe
      const dijo = `${t}${alLado}`
      ok(/\bnot logged in\b/i.test(dijo) ? false : !e && /\blogged in\b/i.test(dijo) ? true : null)
    })
  })
}
/** «Cuéntame qué quieres hacer»: qué tipo de app es y cómo se llama, sin IA. Si no queda claro, se dice. */
export function entender(texto: unknown): { tipo: string | null; nombre: string } {
  const t = limpio(texto, 2000)
  const f = fold(t)
  let tipo = tipoDe(t)
  if (!tipo && /\b(pagina|landing|portafolio|mostrar (mi|el) negocio|presentar|sitio web|tarjeta de presentacion)\b/.test(f)) tipo = 'pagina'
  if (!tipo && /\b(vend\w+|productos)\b/.test(f)) tipo = 'tienda'
  if (!tipo && /\b(reserv\w+|agend\w+|pidan hora|tomar hora|turnos?)\b/.test(f)) tipo = 'reservas'
  if (!tipo && /\b(ensen\w+|clases?|alumn\w+)\b/.test(f)) tipo = 'aprendizaje'
  const nombre = (/[«"“]([^»"”]{2,60})[»"”]/.exec(t)?.[1] ?? /\b(?:se llam[ae]|llamad[ao]|nombre(?: es)?:?)\s+([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ'&-]*(?:\s+(?:de(?:l)?|la|las|los|y|[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ'&-]*)){0,4})/.exec(t)?.[1] ?? '').trim().replace(/\s+(de|del|la|las|los|y)$/i, '')
  return { tipo: tipo && Object.hasOwn(QUE_HACER, tipo) ? tipo : null, nombre }
}
/** Sirve el taller en 127.0.0.1. Solo responde a quien trae la llave (el Studio la recibe al lanzarlo). */
export function servirTaller(t: Taller, llave = randomBytes(24).toString('base64url')): Promise<{ url: string; llave: string; server: Server }> {
  // el celular usa el chat: parte cuando ya tiene sus ganchos (puntos de regreso, tope de gasto)
  void t.enchufarChat().then(() => import('./celular/telegram')).then(({ telegramDe }) => telegramDe(t).partir()).catch(() => {})
  // el puente de servicios (cuentas de Vercel, Supabase…) para la IA encerrada, en el chat y en la terminal
  void import('./puente-servicios').then(({ puenteDe }) => puenteDe(t.raiz).servir()).catch(() => {})
  // un trabajo de dos IA que quedó a medias al apagarse
  void t.retomarEquipos().catch(() => {})
  // se pregunta de antemano si entraste a cada IA, para que Conectar ya lo sepa
  setTimeout(() => void t.servicios().catch(() => {}), 3000)
  const server = createServer((req, res) => {
    const json = (s: number, x: unknown) => res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
    /** Una foto que no hay: «sin contenido». La pantalla muestra su respaldo (README, ejemplo o tarjeta dibujada). */
    const sinFoto = () => void res.writeHead(204, { 'cache-control': 'no-store' }).end()
    if (!igual(String(req.headers['x-puzel-llave'] ?? ''), llave)) return void json(401, { error: tr('taller.http.falta_llave') })
    ponerIdioma(req.headers['x-puzel-idioma'])
    const ruta = new URL(req.url ?? '/', 'http://x').pathname
    if (/^\/celular(\/|$)/.test(ruta)) return void import('./celular/rutas').then(({ rutasCelular }) => rutasCelular(t, req, res, ruta)).catch(() => json(500, { error: tr('taller.http.algo_fallo') }))
    if (/^\/servicios(\/|$)/.test(ruta)) return void Promise.all([import('./servicios-rutas'), import('./chat')]).then(([{ rutasServicios }, { chatsDe }]) => rutasServicios(t.raiz, req, res, ruta, chatsDe(t).alBorrarLeidas)).catch(() => json(500, { error: tr('taller.http.algo_fallo') }))
    // la Tienda de conexiones: catálogo y «Agregar a tu app» (conexiones-rutas.ts)
    if (/^\/conexiones(\/|$)/.test(ruta)) return void import('./conexiones-rutas').then(({ rutasConexiones }) => rutasConexiones((app) => t.ver(app).carpeta, req, res, ruta, (r) => cuerpo(r))).then((hecho) => hecho || json(404, { error: tr('taller.aviso.no_existe') }), () => json(500, { error: tr('taller.http.algo_fallo') }))
    if (/^\/apps\/[a-z0-9-]+\/notas(\/|$)/.test(ruta)) return void import('./notas').then(({ rutasNotas }) => rutasNotas(t, req, res, ruta)).catch(() => json(500, { error: tr('taller.http.algo_fallo') }))
    if (/^\/apps\/[a-z0-9-]+\/chat(\/|$)/.test(ruta)) return void import('./chat').then(({ rutasChat }) => rutasChat(t, req, res, ruta)).then((hecho) => hecho || json(404, { error: tr('taller.aviso.no_existe') }), () => json(500, { error: tr('taller.http.algo_fallo') }))
    const m = /^\/apps\/([a-z0-9-]+)(?:\/([a-z]+(?:-[a-z]+)?))?$/.exec(ruta)
    void (async () => {
      const GET = req.method === 'GET'
      const crear = async (x: Record<string, unknown>) => (x.equipo ? (await import('./equipo/rutas')).crearEntreDos(t, x) : t.crear(x))
      if (GET && ruta === '/opciones') return json(200, t.opciones())
      if (GET && ruta === '/apps') return json(200, t.apps())
      if (req.method === 'POST' && ruta === '/apps') return json(201, await crear(await cuerpo(req)))
      if (GET && m && !m[2]) return json(200, t.ver(m[1]!))
      const q = new URL(req.url ?? '/', 'http://x').searchParams
      if (GET && ruta === '/hechas') return json(200, hechas((q.get('q') ?? '').slice(0, 200), q.get('tipo') ?? '', Math.max(0, Number(q.get('desde')) || 0), q.get('camino') === 'conecta' || q.get('camino') === 'abre' ? q.get('camino') as 'conecta' | 'abre' : ''))
      if (req.method === 'POST' && ruta === '/hechas/bajar') return json(200, await t.bajarYAbrir(await cuerpo(req)))
      if (GET && ruta === '/hecha') {
        const a = hecha(q.get('repo') ?? '')
        return a ? json(200, a) : json(404, { error: tr('taller.http.no_conozco_app') })
      }
      if (GET && ruta === '/hechas/foto') {
        const f = fotoDeSitio(q.get('repo') ?? '')
        // todavía no está: se contesta al tiro, y la página vuelve a preguntar mientras la estén mirando
        if (f === 'pendiente') return json(202, { pendiente: true })
        // no tener foto es normal (la pantalla cae al respaldo): 204 y no 404, que la consola anotaría como error
        return f ? void res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' }).end(f) : sinFoto()
      }
      // sin foto del sitio: la primera captura del README (solo PNG, JPEG, GIF o WebP revisados; nunca SVG)
      if (GET && ruta === '/hechas/imagen') {
        const f = imagenDelReadme(q.get('repo') ?? '')
        if (f === 'pendiente') return json(202, { pendiente: true })
        return f ? void res.writeHead(200, { 'content-type': f.tipo, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }).end(f.datos) : sinFoto()
      }
      if (req.method === 'POST' && ruta === '/actividad') return json(200, t.actividad(await cuerpo(req)))
      if (req.method === 'POST' && ruta === '/abrir-carpeta') return json(200, t.abrirCarpeta(await cuerpo(req)))
      if (req.method === 'POST' && ruta === '/entender') return json(200, entender((await cuerpo(req)).texto))
      if (GET && ruta === '/computador') return json(200, { partes: await t.computador() })
      if (ruta === '/ajustes') return json(200, t.ajustes(GET ? undefined : await cuerpo(req)))
      if (GET && ruta === '/conectar') return json(200, await t.servicios())
      // el panel «Control de código fuente» igual al de VS Code (scm.ts, docs/scm/contrato.md)
      const scm = /^\/apps\/([a-z0-9-]+)\/scm\/([a-z]+(?:-[a-z]+){0,3})$/.exec(ruta)
      if (scm && (GET || req.method === 'POST')) return json(200, await t.scm(scm[1]!, scm[2]!, GET, GET ? Object.fromEntries(q) : await cuerpo(req)))
      // el panel «Cambios» (Git como en VS Code)
      if (m?.[2] && (GET ? ['cambios', 'diferencia', 'historial', 'commit-archivos', 'git-salida', 'ultimo-commit'] : ['commit', 'rama', 'subir', 'bajar', 'github', 'preparar', 'quitar', 'descartar', 'resolver', 'sincronizar', 'traer', 'remoto', 'stash', 'borrar-rama', 'deshacer-commit']).includes(m[2])) return json(200, await t.git(m[1]!, m[2], GET ? Object.fromEntries(q) : await cuerpo(req)))
      // la IA de este computador (ia-local/rutas.ts)
      const local = /^\/ia-local(?:\/([a-z]+))?$/.exec(ruta)
      if (local && (local[1] ? req.method === 'POST' : GET)) {
        const { rutasIaLocal } = await import('./ia-local/rutas')
        return json(200, await rutasIaLocal(t, local[1] ?? '', GET ? {} : await cuerpo(req)))
      }
      // ciberseguridad (contrato docs/ciber/CONTRATO.md §4): las reglas, el ataque y el informe
      const ciber = /^\/apps\/([a-z0-9-]+)\/ciber\/(reglas|ataque|informe|atacar|parar|repetir|arreglar|descartar)$/.exec(ruta)
      if (ciber && (GET === ['reglas', 'ataque', 'informe'].includes(ciber[2]!)) && (GET || req.method === 'POST')) {
        const { rutasCiber } = await import('./ciber/rutas')
        return json(200, await rutasCiber(t, ciber[1]!, ciber[2]!, GET ? Object.fromEntries(q) : await cuerpo(req)))
      }
      // «Revisar con las reglas de AWS» (revision-aws/rutas.ts)
      if (m?.[2] === 'revision-aws' && (GET || req.method === 'POST')) {
        const { rutasRevisionAws } = await import('./revision-aws/rutas')
        return json(200, await rutasRevisionAws(t, m[1]!, GET, GET ? Object.fromEntries(q) : await cuerpo(req)))
      }
      // dos IA en equipo (equipo/rutas.ts)
      const eq = /^\/apps\/([a-z0-9-]+)\/equipo(?:\/(empezar|aprobar|seguir|pausar|pasar|detener|marcar|cambiar))?$/.exec(ruta)
      if (eq && (eq[2] ? req.method === 'POST' : GET)) {
        const { rutasEquipo } = await import('./equipo/rutas')
        return json(200, await rutasEquipo(t, eq[1]!, eq[2] ?? '', GET ? {} : await cuerpo(req, 200_000)))
      }
      // las reglas que escribe la persona (contrato en mis-reglas/tipos.ts)
      const mias = /^\/apps\/([a-z0-9-]+)\/mis-reglas(?:\/(crear|editar|quitar|proponer|aprobar|comprobar))?$/.exec(ruta)
      if (mias && (mias[2] ? req.method === 'POST' : GET)) {
        const { rutasMisReglas } = await import('./mis-reglas/rutas')
        return json(200, await rutasMisReglas(t, mias[1]!, mias[2] ?? '', GET ? {} : await cuerpo(req)))
      }
      const leen: Record<string, (id: string) => unknown> = { limpio: (id) => t.limpio(id), falta: (id) => t.falta(id), revision: (id) => t.revision(id), mapa: (id) => t.mapa(id), agregar: (id) => t.agregar(id), pruebas: (id) => t.pruebas(id), copia: (id) => t.copiaDe(id), prueba: (id) => t.verPrueba(id), resumen: (id) => t.resumen(id), archivos: (id) => t.archivos(id, { carpeta: q.get('carpeta'), buscar: q.get('buscar') }), archivo: (id) => t.archivo(id, q.get('ruta') ?? '', q.get('solo') === 'huella'), arquitectura: (id) => import('./arquitectura/rutas').then((R) => { const v = t.ver(id); return R.verArquitectura({ raiz: t.raiz, id, carpeta: v.carpeta, nombre: v.nombre, abierta: t.esAbierta(id) }, { fresco: q.get('fresco') === '1' }) }), 'mapa-infra': (id) => import('./mapa-infra').then(({ mapaInfra }) => { const v = t.ver(id); return mapaInfra(v.carpeta, { nombre: v.nombre, abierta: t.esAbierta(id) }) }), perfil: (id) => import('./perfiles').then((P) => P.leerPerfil(t.raiz, id, t.ver(id).carpeta)), lado: (id) => import('./lado-abierta').then(({ ladoAbierta }) => ladoAbierta(t.raiz, id, t.ver(id).carpeta, abiertaDe(t.raiz, id)?.creado ?? '', q.get('ya') ?? '')) }
      if (GET && m?.[2] && Object.hasOwn(leen, m[2])) return json(200, await leen[m[2]]!(m[1]!))
      const foto = /^\/apps\/([a-z0-9-]+)\/foto\/([a-f0-9]{40})\/(computador|celular)$/.exec(ruta)
      if (GET && foto) {
        t.ver(foto[1]!)
        const f = fotoDe(t.raiz, foto[1]!, foto[2]!, foto[3])
        return f ? void res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'private, max-age=86400' }).end(f) : sinFoto()
      }
      if (GET && m?.[2] === 'publicar') return json(200, await t.publicar(m[1]!))
      if (GET && m?.[2] === 'comparar') return json(200, { html: await t.comparar(m[1]!) })
      if (req.method === 'POST' && m?.[2]) {
        const id = m[1]!
        const hacer: Record<string, () => unknown> = {
          cambiar: async () => {
            const x = await cuerpo(req)
            return t.cambiar(id, x.texto, x)
          },
          continuar: async () => t.continuar(id, await cuerpo(req)),
          detener: () => t.detener(id),
          borrar: async () => t.borrar(id, await cuerpo(req)),
          aceptar: () => t.aceptar(id),
          copia: async () => t.copiar(id, await cuerpo(req)),
          volver: async () => t.volver(id, (await cuerpo(req)).version),
          deshacer: async () => t.deshacer(id, (await cuerpo(req)).version),
          limpio: async () => t.limpioPedir(id, await cuerpo(req)),
          perfil: async () => { const x = await cuerpo(req); return (await import('./perfiles')).pedirPerfil(t.raiz, id, t.ver(id).carpeta, x).catch((e: Error) => { throw new Aviso(e.message) }) },
          revisar: () => t.revisar(id),
          escribir: async () => t.escribirArchivo(id, await cuerpo(req, 900_000)),
          recoger: async () => t.recoger(id, await cuerpo(req)),
          refrescar: () => t.refrescar(id),
          letra: async () => t.letra(id, await cuerpo(req, 900_000)),
          probar: async () => t.probar(id, await cuerpo(req)),
          usarprueba: () => t.usarPrueba(id),
          dejarprueba: () => t.dejarPrueba(id),
          abrir: () => t.abrir(id),
          cerrar: async () => (await t.cerrar(id), t.ver(id)),
          arquitectura: async () => { const R = await import('./arquitectura/rutas'); const v = t.ver(id); return R.cambiarArquitectura({ raiz: t.raiz, id, carpeta: v.carpeta, nombre: v.nombre, abierta: t.esAbierta(id) }, await cuerpo(req)).catch((e: Error) => { throw e instanceof R.AvisoArquitectura ? new Aviso(e.message) : e }) },
        }
        if (['cambiar', 'continuar', 'revisar', 'aceptar', 'recoger', 'refrescar', 'letra', 'probar', 'usarprueba', 'dejarprueba', 'copia'].includes(m[2]) && t.esAbierta(id)) throw new Aviso(tr('taller.aviso.solo_apps_puzel'))
        if (Object.hasOwn(hacer, m[2])) return json(200, await hacer[m[2]]!())
      }
      json(404, { error: tr('taller.aviso.no_existe') })
    })().catch((e) => json(e instanceof Aviso || e instanceof SyntaxError ? 400 : 500, { error: e instanceof Aviso ? e.message : tr('motor-barrido.pedido.fallo'), ...(e instanceof Aviso ? (e.detalle ? { detalle: e.detalle.slice(0, 4000) } : {}) : { detalle: String(e).slice(0, 300) }) }))
  })
  return new Promise((ok, no) => {
    server.once('error', no)
    server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${(server.address() as import('node:net').AddressInfo).port}`, llave, server }))
  })
}
