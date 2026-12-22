/**
 * Lo que se muestra de una app cuando no hay foto de su sitio: la primera imagen de verdad de su README (capturas, demos)
 * o, en programas de terminal, su primer ejemplo de uso. Reglas explícitas, sin red ni disco: lo usan scripts y pruebas.
 * Solo se anota la dirección; la imagen la baja el motor de Puzel (con tope de tamaño y revisando qué es) al mirarla.
 */

export interface Repo {
  /** dueño/nombre */
  full: string
  /** commit (o rama) con que se resuelven las rutas relativas */
  ref: string
}

/** Insignias, botones, contadores, patrocinios y gráficos de estadísticas: nunca son la app. */
const NO_HOSTS =
  /(^|\.)(shields\.io|badgen\.net|badge\.fury\.io|travis-ci\.(org|com)|circleci\.com|codecov\.io|coveralls\.io|codacy\.com|sonarcloud\.io|codeclimate\.com|snyk\.io|deepsource\.(io|com)|readthedocs\.org|pepy\.tech|opencollective\.com|buymeacoffee\.com|ko-fi\.com|patreon\.com|liberapay\.com|paypal(objects)?\.com|star-history\.com|contrib\.rocks|repobeats\.axiom\.co|trendshift\.io|producthunt\.com|hits\.seeyoufarm\.com|komarev\.com|visitor-badge\.[a-z.]+|github-readme-stats\.vercel\.app|skillicons\.dev|readme-typing-svg\.[a-z.]+|deploy\.workers\.cloudflare\.com|railway\.(app|com)|render\.com|heroku(cdn)?\.com|gitpod\.io|colab\.research\.google\.com|mybinder\.org|discord(app)?\.com|twitter\.com|x\.com|api\.netlify\.com|vercel\.com|deepwiki\.com|codesandbox\.io|stackblitz\.com|herokucdn\.com|forthebadge\.com|img\.youtube\.com|cdn\.jsdelivr\.net\/gh\/devicons|weblate\.org|crowdin\.com|gitter\.im|app\.fossa\.(io|com)|bestpractices\.(dev|coreinfrastructure\.org)|securityscorecards\.dev|goreportcard\.com|godoc\.org|pkg\.go\.dev|npmjs\.(com|org)|packagephobia\.com|bundlephobia\.com|flathub\.org|snapcraft\.io|apple\.com|play\.google\.com|microsoft\.com|chocolatey\.org|aur\.archlinux\.org|repology\.org|zenodo\.org|ycombinator\.com|uptime\.betterstack\.com|wakatime\.com|sourcegraph\.com|gurubase\.io|context7\.com|mseep\.(net|ai)|glama\.ai|smithery\.ai|lobehub\.com|pinggy\.io|nodei\.co|sponsors?\.[a-z.]+)$/i
/** Palabras de la dirección o del texto alternativo que dicen «no es una captura». */
const NO_PALABRAS = /(^|[^a-z])(badge|badges|shield|logo|logos|logotype|icon|icons|favicon|avatar|sponsor|sponsors|sponsored|backers?|powered[-_ ]?by|built[-_ ]?with|made[-_ ]?with|star[-_ ]?history|stargazers|contributors|license|donate|donation|deploy|button|qr|qrcode|wechat|weixin|wx|alipay|dingding|dingtalk|feishu|qq|group|community|join|discord|telegram|twitter|youtube|download[-_ ]?on|app[-_ ]?store|google[-_ ]?play|coverage|build[-_ ]?status|workflow|ci)([^a-z]|$)/i
/** Palabras que dicen «esto es la app funcionando»: van primero. */
const SI_PALABRAS = /(^|[^a-z])(screenshots?|screen[-_ ]?shots?|screencast|screens?|capturas?|demo|preview|showcase|overview|ui|interface|dashboard|example|usage|recording|animation|walkthrough|tour)/i
/** Portadas con el nombre: pueden ser solo el logo con letras, van al final. */
const PORTADA = /(^|[^a-z])(banner|header|cover|title|hero|splash|brand)/i
const EXTENSIONES = /\.(png|jpe?g|webp|gif)$/i
const OTRAS = /\.(svg|ico|bmp|tiff?|mp4|webm|mov|avi|pdf|html?)$/i

/** Bloques de código fuera: ni imágenes ni ejemplos se buscan dentro de comentarios HTML. */
const sinComentarios = (md: string) => md.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '')

interface Candidata {
  url: string
  alt: string
  ancho?: number
  alto?: number
}

/** Una dirección del README → https absoluta (raw.githubusercontent.com para lo del propio repo), o null. */
export function resolverUrl(u: string, repo: Repo): string | null {
  let x = u.trim().replace(/^<|>$/g, '')
  if (!x || /^(data|javascript|mailto|file):/i.test(x) || x.startsWith('#')) return null
  if (x.startsWith('//')) x = `https:${x}`
  if (/^http:\/\//i.test(x)) x = x.replace(/^http:/i, 'https:')
  if (!/^https:\/\//i.test(x)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(x)) return null
    const ruta = x.replace(/^\.?\//, '').replace(/^\/+/, '')
    try {
      const base = new URL(`https://raw.githubusercontent.com/${repo.full}/${repo.ref}/`)
      const r = new URL(ruta, base)
      // «../» no puede salir del repo
      if (!r.pathname.startsWith(base.pathname)) return null
      return r.href
    } catch {
      return null
    }
  }
  try {
    const r = new URL(x)
    // github.com/<o>/<r>/blob/<ref>/<ruta> o /raw/ → el archivo crudo
    const g = /^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/.exec(r.pathname)
    if (r.hostname === 'github.com' && g) return `https://raw.githubusercontent.com/${g[1]}/${g[2]}/${g[3]}`
    return r.href
  } catch {
    return null
  }
}

const numero = (s: string | undefined) => {
  const n = s ? Number(/^\s*(\d+)\s*(px)?\s*$/.exec(s)?.[1]) : NaN
  return Number.isFinite(n) ? n : undefined
}
const atributo = (tag: string, nombre: string) => new RegExp(`\\s${nombre}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((x) => x !== undefined)

/** Todas las imágenes del README en orden, fuera de bloques de código. */
function imagenes(md: string): (Candidata & { arriba: boolean })[] {
  const texto = sinComentarios(md)
  const refs = new Map<string, string>()
  for (const m of texto.matchAll(/^\s{0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+["'(].*)?$/gm)) refs.set(m[1]!.toLowerCase(), m[2]!)
  const xs: (Candidata & { en: number })[] = []
  // sin bloques de código (se reemplazan por espacios para no mover las posiciones)
  const limpio = texto.replace(/^(\s*)(```|~~~)[\s\S]*?^\s*\2.*$/gm, (b) => ' '.repeat(b.length))
  for (const m of limpio.matchAll(/!\[([^\]]*)\]\(\s*(<[^>]+>|[^\s)]+)(?:\s+["'][^"']*["'])?\s*\)/g)) xs.push({ url: m[2]!, alt: m[1]!, en: m.index })
  for (const m of limpio.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) {
    const u = refs.get((m[2] || m[1]!).toLowerCase())
    if (u) xs.push({ url: u, alt: m[1]!, en: m.index })
  }
  for (const m of limpio.matchAll(/<img\b[^>]*>/gi)) {
    const src = atributo(m[0], 'src') ?? atributo(m[0], 'data-src')
    const estilo = atributo(m[0], 'style') ?? ''
    if (src) xs.push({ url: src, alt: atributo(m[0], 'alt') ?? atributo(m[0], 'title') ?? '', ancho: numero(atributo(m[0], 'width')) ?? numero(/width:\s*(\d+)px/i.exec(estilo)?.[1]), alto: numero(atributo(m[0], 'height')) ?? numero(/height:\s*(\d+)px/i.exec(estilo)?.[1]), en: m.index })
  }
  // lo que va antes de la primera sección suele ser el logo o la portada
  const seccion = /^\s{0,3}##\s|<h2[\s>]/im.exec(limpio)?.index ?? -1
  return xs.sort((a, b) => a.en - b.en).map((x) => ({ ...x, arriba: x.en < seccion }))
}

/** ¿Puede ser una captura o demo de la app? (no insignias, logos, botones ni íconos chicos) */
export function sirve(c: Candidata, url: string): boolean {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return false
  }
  if (u.protocol !== 'https:' || NO_HOSTS.test(u.hostname)) return false
  // las insignias de GitHub Actions y similares
  if (/\/(badge|badges)(\.svg)?$|\/workflows\/.+\/badge/i.test(u.pathname)) return false
  const archivo = decodeURIComponent(u.pathname.split('/').pop() ?? '')
  if (OTRAS.test(archivo)) return false
  // sin extensión solo los adjuntos de GitHub (el motor revisa al bajarlo que sea una imagen)
  if (!EXTENSIONES.test(archivo) && !(u.hostname === 'github.com' && /^\/user-attachments\/assets\//.test(u.pathname)) && !/^(user-images|private-user-images)\.githubusercontent\.com$/.test(u.hostname)) return false
  if (NO_PALABRAS.test(`${u.pathname} ${c.alt}`.replace(/%20/g, ' '))) return false
  // íconos: lo que el README dice que se ve chico
  if ((c.ancho !== undefined && c.ancho < 240) || (c.alto !== undefined && c.alto < 140)) return false
  return true
}

/**
 * Las primeras imágenes que pueden mostrar la app (hasta `max`), en orden: primero las que se anuncian como captura o demo.
 * El motor prueba una por una y se queda con la primera que de verdad es una imagen grande.
 */
export function imagenesDelReadme(md: string, repo: Repo, max = 3): string[] {
  const vistas = new Set<string>()
  const buenas: { url: string; n: number }[] = []
  for (const c of imagenes(md)) {
    const url = resolverUrl(c.url, repo)
    if (!url || vistas.has(url)) continue
    vistas.add(url)
    if (!sirve(c, url)) continue
    const dice = `${decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '')} ${c.alt}`
    buenas.push({ url, n: SI_PALABRAS.test(dice) ? 0 : PORTADA.test(dice) || (c.arriba && !/\.gif$/i.test(url)) ? 2 : 1 })
  }
  return buenas.sort((a, b) => a.n - b.n).slice(0, max).map((x) => x.url)
}

const SHELL = /^(sh|bash|shell|console|zsh|fish|terminal|shell-session|shellsession|sh-session|cmd|bat|powershell|ps1|pwsh|nushell|nu)?$/i
/** Solo instalar o preparar: sirve si no hay nada mejor. */
const INSTALA = /^(\$\s*)?(sudo\s+)?(npm\s+(i|install|ci)|pnpm\s+(i|add|install)|yarn(\s+add|\s+global|\s+install)?\b|bun\s+(add|install|i)|pip3?\s+install|pipx\s+install|uv\s+(tool\s+install|pip|sync|add)|brew\s+(install|tap)|cargo\s+(install|build)|go\s+(install|get|build)|gem\s+install|apt(-get)?\s+install|dnf\s+install|pacman\s+-S|yay\s+-S|scoop\s+install|winget\s+install|choco\s+install|nix(-env)?\s|git\s+clone|cd\s|curl\s.*\|\s*(ba|z)?sh|wget\s|docker\s+(pull|build)|make(\s+install)?$|mkdir\s|export\s|source\s|\.\s|chmod\s|conda\s+install|poetry\s+install|npx\s+-y\s+@?[\w/-]+@latest$|mv\s|cp\s|ln\s|tar\s|unzip\s)/i
const USO = /(usage|uso|example|ejemplo|quick ?start|getting started|demo|how to use|basic|commands?|cli|run|tutorial)/i

/** Quita colores de terminal y caracteres de control. */
const limpia = (s: string) => s.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\t/g, '  ').trimEnd()

/**
 * El primer ejemplo de uso real de un programa de terminal: un bloque de código de consola del README, recortado a
 * `lineas` líneas de `ancho` caracteres. Prefiere uno bajo «Usage/Ejemplo/Quick start» que no sea solo instalar. Nunca se
 * ejecuta: es texto para dibujar una terminal.
 */
export function ejemploDeTerminal(md: string, lineas = 8, ancho = 64): string | null {
  const texto = sinComentarios(md)
  const bloques: { lang: string; cuerpo: string[]; titulo: string; prompt: boolean }[] = []
  // los títulos de las secciones en que está el bloque («How to use › Simple search»)
  const ruta: string[] = []
  const ls = texto.split('\n')
  for (let i = 0; i < ls.length; i++) {
    const h = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(ls[i]!) ?? /^\s*<h([1-6])[^>]*>(.*?)<\/h[1-6]>/i.exec(ls[i]!)
    if (h) {
      const n = /^\d$/.test(h[1]!) ? Number(h[1]) : h[1]!.length
      ruta.length = n - 1
      ruta[n - 1] = h[2]!
    }
    const titulo = ruta.filter(Boolean).join(' › ')
    const f = /^\s*(```+|~~~+)\s*([\w+-]*)/.exec(ls[i]!)
    if (!f) continue
    const cuerpo: string[] = []
    let j = i + 1
    for (; j < ls.length && !new RegExp(`^\\s*${f[1]![0] === '`' ? '`' : '~'}{${f[1]!.length},}\\s*$`).test(ls[j]!); j++) cuerpo.push(ls[j]!)
    i = j
    const prompt = cuerpo.some((x) => /^\s*(\$|>|PS [^>]*>|%)\s+\S/.test(x))
    if (SHELL.test(f[2]!) && (f[2] || prompt)) bloques.push({ lang: f[2]!.toLowerCase(), cuerpo, titulo, prompt })
  }
  const comandos = (b: (typeof bloques)[number]) => b.cuerpo.map((x) => x.trim()).filter((x) => x && !x.startsWith('#') && (!b.prompt || /^(\$|>|PS [^>]*>|%)\s/.test(x)))
  const soloInstala = (b: (typeof bloques)[number]) => comandos(b).every((x) => INSTALA.test(x.replace(/^(\$|>|%)\s+/, '')))
  const utiles = bloques.filter((b) => comandos(b).length)
  const elegido = utiles.find((b) => USO.test(b.titulo) && !soloInstala(b)) ?? utiles.find((b) => !soloInstala(b)) ?? utiles[0]
  if (!elegido) return null
  const salida: string[] = []
  // sin «$» en el bloque: cada comando se dibuja con su «$»; los comentarios y líneas que siguen («\») quedan igual
  let sigue = false
  for (const raw of elegido.cuerpo) {
    let x = limpia(raw)
    if (!elegido.prompt && x.trim() && !x.trim().startsWith('#') && !sigue) x = `$ ${x.trim()}`
    sigue = /\\\s*$/.test(x)
    if (!x.trim() && !salida.length) continue
    salida.push(x.length > ancho ? `${x.slice(0, ancho - 1)}…` : x)
    if (salida.length >= lineas) break
  }
  while (salida.length && !salida.at(-1)!.trim()) salida.pop()
  if (!salida.length) return null
  const quedan = elegido.cuerpo.filter((x) => x.trim()).length - salida.filter((x) => x.trim()).length
  return quedan > 0 && salida.length >= lineas ? `${salida.join('\n')}\n…` : salida.join('\n')
}
