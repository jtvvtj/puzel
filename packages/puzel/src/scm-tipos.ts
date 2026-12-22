/** Tipos del contrato motor ↔ pantalla del «Control de código fuente» (docs/scm/contrato.md). Sin dependencias: la pantalla los copia. */
/** Letra de VS Code (extensions/git, Resource.letter). '!' = conflicto. */
export type Letra = 'M' | 'A' | 'D' | 'R' | 'C' | 'U' | 'T' | 'I' | '!'
/** Igual al enum Status de extensions/git/src/api/git.d.ts (para tooltips/colores exactos). */
export type EstadoArchivo =
  | 'INDEX_MODIFIED' | 'INDEX_ADDED' | 'INDEX_DELETED' | 'INDEX_RENAMED' | 'INDEX_COPIED'
  | 'MODIFIED' | 'DELETED' | 'UNTRACKED' | 'IGNORED' | 'INTENT_TO_ADD' | 'INTENT_TO_RENAME' | 'TYPE_CHANGED'
  | 'ADDED_BY_US' | 'ADDED_BY_THEM' | 'DELETED_BY_US' | 'DELETED_BY_THEM' | 'BOTH_ADDED' | 'BOTH_DELETED' | 'BOTH_MODIFIED'
/** Los cuatro grupos de VS Code. VS Code, por defecto (git.untrackedChanges = "mixed"), muestra sinSeguir dentro de «Cambios». */
export type Grupo = 'merge' | 'indice' | 'arbol' | 'sinSeguir'

export interface Cambio {
  ruta: string            // relativa a la carpeta, con '/'
  antes?: string          // ruta original si es renombrado/copiado
  grupo: Grupo
  letra: Letra
  estado: EstadoArchivo
  interno: boolean        // de Puzel / de las IA: ocultar por defecto
  secreto: boolean        // datos o claves: nunca se guardan ni suben solos
  mas: number | null      // renglones agregados (numstat de ese lado); null = binario o no se contó
  menos: number | null
  binario: boolean
}
export interface Remoto { nombre: string; url: string /* sin usuario:clave */ ; urlSubir?: string }
export interface EstadoScm {
  repo: boolean                       // false: la carpeta no tiene Git (mostrar «Inicializar repositorio»)
  rama: string | null                 // null = HEAD separado
  head: { hash: string; corto: string; asunto: string } | null   // null = sin commits todavía
  upstream: { remoto: string; rama: string; nombre: string /* "origin/main" */ } | null
  adelante: number                    // ↑ commits por subir (respecto del upstream)
  atras: number                       // ↓ commits por bajar
  sinSubir: number                    // commits que no están en ningún remoto (sin upstream: los de HEAD)
  remotos: Remoto[]
  grupos: Record<Grupo, Cambio[]>     // ordenados por ruta
  conteo: number                      // número del ícono (VS Code: todos los cambios, sin internos)
  internos: number                    // cuántos internos hay (ocultos por defecto)
  stashes: number
  operacion: null | 'fusion' | 'rebase' | 'cherry-pick' | 'revert'   // algo a medias
  mensajeSugerido: string             // .git/MERGE_MSG (o SQUASH_MSG) si hay; si no ''
  ultimoMensaje: string               // mensaje completo de HEAD (para «Confirmar (modificar)» / amend)
}

/** Lados de una diferencia, como VS Code: */
export type Lado =
  | 'indice'    // HEAD ↔ índice      («Cambios almacenados provisionalmente»)
  | 'arbol'     // índice ↔ carpeta   («Cambios»; si no está en el índice, HEAD ↔ carpeta; sin seguir: vacío ↔ carpeta)
  | 'todo'      // HEAD ↔ carpeta
  | 'merge'     // conflicto: original = «actual» (ours, :2), modificado = carpeta con marcas; además base/entrante
/** Un bloque (hunk) de cambios, en renglones 1-based, fin exclusivo. Inserción pura: antesDesde === antesHasta
 *  (se inserta antes del renglón antesDesde). Borrado puro: despuesDesde === despuesHasta. */
export interface Bloque { antesDesde: number; antesHasta: number; despuesDesde: number; despuesHasta: number }
export interface Diferencia {
  ruta: string
  rutaOriginal: string            // = antes si es renombrado
  lado: Lado | 'commit' | 'comparar' | 'punto' | 'stash'
  letra: Letra | null
  original: string                // texto completo izquierdo (para @codemirror/merge: a)
  modificado: string              // texto completo derecho (b)
  titulo: string                  // título de la pestaña: "a.ts (índice) ↔ a.ts (árbol de trabajo)" (solo un lado si el otro no existe)
  tituloOriginal: string          // p. ej. "a.ts (HEAD)" / "a.ts (índice)" / "a.ts (abc1234^)" — ya traducido
  tituloModificado: string        // p. ej. "a.ts (árbol de trabajo)" / "a.ts (abc1234)"
  existeOriginal: boolean         // false = archivo nuevo (izquierda vacía)
  existeModificado: boolean       // false = borrado (derecha vacía)
  binario: boolean                // true: textos vacíos, mostrar «archivo binario»
  grande: boolean                 // > 2 MB: textos vacíos
  mas: number                     // numstat
  menos: number
  bloques: Bloque[]               // los hunks de git (diff -U0), para almacenar/quitar/descartar por bloque
  huella: string                  // sha1 de original+modificado: mandarla de vuelta en las acciones por bloque
  /** solo en lado 'merge' */
  base?: string
  entrante?: string
}

export interface Rama {
  nombre: string                  // "main" / "origin/main" / "v1.0"
  completo: string                // "refs/heads/main"
  tipo: 'local' | 'remota' | 'etiqueta'
  remoto?: string                 // en las remotas
  hash: string
  asunto: string
  cuando: string                  // ISO del commit
  actual: boolean
  upstream?: string               // "origin/main"
  adelante?: number
  atras?: number
  upstreamPerdido?: boolean       // [gone]
}
export interface Stash { indice: number; ref: string /* "stash@{0}" */; mensaje: string; rama: string; cuando: string; hash: string }
/** Una rama o un stash borrado que Puzel guardó para «Recuperar» (`GET scm/borrados`, `POST scm/recuperar { id }`). */
export interface Borrado { id: string; tipo: 'rama' | 'stash'; nombre: string; mensaje: string; hash: string; cuando: string }

export interface RefGrafico {
  id: string                      // "refs/heads/x", "refs/remotes/origin/x", "refs/tags/v1"; HEAD separado: 'HEAD'
  nombre: string                  // "main", "origin/main", "v1"
  tipo: 'local' | 'remota' | 'etiqueta' | 'head'   // 'head' = HEAD separado
  actual: boolean                 // la rama donde estás (HEAD -> esta)
  color: ColorGrafico | null      // si esta ref define color (rama actual / su upstream)
}
/** Ids de color exactos de VS Code (src/vs/workbench/contrib/scm/browser/scmHistory.ts): */
export type ColorGrafico =
  | 'scmGraph.historyItemRefColor' | 'scmGraph.historyItemRemoteRefColor' | 'scmGraph.historyItemBaseRefColor'
  | 'scmGraph.foreground1' | 'scmGraph.foreground2' | 'scmGraph.foreground3' | 'scmGraph.foreground4' | 'scmGraph.foreground5'
export interface Carril { id: string /* hash al que va */; color: ColorGrafico }
export interface NodoGrafico {
  hash: string; corto: string
  padres: string[]
  autor: string; correo: string
  cuando: string                  // ISO autor
  cuandoCommit: string            // ISO commit
  asunto: string
  mensaje: string                 // completo
  refs: RefGrafico[]
  /** Carriles como VS Code (toISCMHistoryItemViewModelArray): los que entran por arriba y salen por abajo de la fila.
   *  El nodo se dibuja en la columna = índice de `hash` en `entrada` (o entrada.length si no está). */
  entrada: Carril[]
  salida: Carril[]
  tipo: 'commit' | 'fusion'       // fusion = más de un padre (círculo doble en VS Code)
  archivos: number; mas: number; menos: number   // --shortstat contra el primer padre
}
export interface RefPrincipal { id: string; nombre: string; hash: string | null }
export interface Grafico {
  nodos: NodoGrafico[]; hayMas: boolean; head: string | null; total: number /* cargados hasta ahora */
  actual: RefPrincipal | null     // rama actual ("refs/heads/main"), o el hash si HEAD separado
  remota: RefPrincipal | null     // su upstream ("refs/remotes/origin/main")
  base: RefPrincipal | null       // branch.<b>.vscode-merge-base o <remoto>/HEAD, si es otra que la remota
  baseComun: string | null        // git merge-base HEAD <upstream>
}

export interface ArchivoDeCommit { ruta: string; antes?: string; letra: Letra; mas: number | null; menos: number | null }
export interface DetalleCommit {
  hash: string; corto: string; padres: string[]; autor: string; correo: string; cuando: string; mensaje: string
  refs: RefGrafico[]
  archivos: ArchivoDeCommit[]     // contra el primer padre (o vacío si es el primero)
  mas: number; menos: number      // totales («3 archivos cambiados, 10 inserciones(+), 2 eliminaciones(-)»)
}

/** «Escala de tiempo» de un archivo: commits de Git y puntos del Historial local, juntos y por fecha (nuevos primero). */
export interface ElementoLinea {
  fuente: 'git' | 'local'
  id: string                      // hash del commit o id del punto
  titulo: string                  // asunto del commit / texto del punto
  autor: string                   // git: autor; local: quién («Tú», «Chat», «Afuera»…) o ''
  cuando: string                  // ISO
  ruta: string                    // cómo se llamaba el archivo en ese momento (renombres con --follow)
  corto?: string                  // git
  foto?: boolean                  // local: tiene foto
  padre?: string                  // git: primer padre
  mas?: number; menos?: number    // renglones de este archivo en ese momento (sin contar si binario)
}
export interface LineaDeTiempo { elementos: ElementoLinea[]; hayMas: boolean }

export interface LineaBlame { linea: number /* 1-based */; hash: string; corto: string; autor: string; correo: string; cuando: string; asunto: string; sinConfirmar: boolean }
