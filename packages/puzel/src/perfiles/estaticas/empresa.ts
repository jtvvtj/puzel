/**
 * Web empresarial (ERP, CRM, facturación): la parte de docs/reglas/web-empresarial.md que se ve leyendo el código, sin
 * encender la app: permisos en las rutas, numeración y borrado de documentos emitidos, dinero con coma flotante,
 * cookies, CSRF, contraseñas, SQL armado con texto, exportaciones a planilla, salud, respaldos, traducción y API.
 * Lo que necesita la app encendida (con datos y usuarios) queda para la etapa pesada.
 */
import YAML from 'yaml'
import { t } from '../../idioma'
import type { ReglaPerfil } from '../tipos'
import { buscar, constructor, fuentes, hay, leer, listar, lugar, type Fuente, type Visto } from './codigo'

const ASVS = 'https://github.com/OWASP/ASVS/tree/master/5.0/en'
export const META_WEB = {
  'WEB-05': { get regla() { return t('perfiles-empresa.meta.web05.regla') }, get porque() { return t('perfiles-empresa.meta.web05.porque') }, enlace: 'https://github.com/twentyhq/twenty/blob/main/packages/twenty-docker/docker-compose.yml' },
  'WEB-07': { get regla() { return t('perfiles-empresa.meta.web07.regla') }, get porque() { return t('perfiles-empresa.meta.web07.porque') }, enlace: ASVS },
  'WEB-18': { get regla() { return t('perfiles-empresa.meta.web18.regla') }, get porque() { return t('perfiles-empresa.meta.web18.porque') }, enlace: ASVS },
  'WEB-20': { get regla() { return t('perfiles-empresa.meta.web20.regla') }, get porque() { return t('perfiles-empresa.meta.web20.porque') }, enlace: 'https://github.com/frappe/frappe/blob/develop/frappe/model/delete_doc.py' },
  'WEB-21': { get regla() { return t('perfiles-empresa.meta.web21.regla') }, get porque() { return t('perfiles-empresa.meta.web21.porque') }, enlace: 'https://www.legislation.gov.uk/eudr/2006/112/article/226' },
  'WEB-25': { get regla() { return t('perfiles-empresa.meta.web25.regla') }, get porque() { return t('perfiles-empresa.meta.web25.porque') }, enlace: 'https://www.odoo.com/documentation/19.0/developer/reference/backend/orm.html#odoo.fields.Monetary' },
  'WEB-39': { get regla() { return t('perfiles-empresa.meta.web39.regla') }, get porque() { return t('perfiles-empresa.meta.web39.porque') }, enlace: 'https://owasp.org/www-community/attacks/CSV_Injection' },
  'WEB-42': { get regla() { return t('perfiles-empresa.meta.web42.regla') }, get porque() { return t('perfiles-empresa.meta.web42.porque') }, enlace: 'https://docs.inventree.org/en/stable/start/backup/' },
  'WEB-46': { get regla() { return t('perfiles-empresa.meta.web46.regla') }, get porque() { return t('perfiles-empresa.meta.web46.porque') }, enlace: 'https://github.com/inventree/InvenTree/blob/master/.github/workflows/check_translations.yaml' },
  'WEB-49': { get regla() { return t('perfiles-empresa.meta.web49.regla') }, get porque() { return t('perfiles-empresa.meta.web49.porque') }, enlace: 'https://spec.openapis.org/oas/latest.html' },
  'WEB-56': { get regla() { return t('perfiles-empresa.meta.web56.regla') }, get porque() { return t('perfiles-empresa.meta.web56.porque') }, enlace: ASVS },
  'WEB-57': { get regla() { return t('perfiles-empresa.meta.web57.regla') }, get porque() { return t('perfiles-empresa.meta.web57.porque') }, enlace: 'https://owasp.org/www-community/attacks/csrf' },
  'WEB-58': { get regla() { return t('perfiles-empresa.meta.web58.regla') }, get porque() { return t('perfiles-empresa.meta.web58.porque') }, enlace: 'https://www.bestpractices.dev/es/criteria/0#0.crypto_password_storage' },
  'WEB-59': { get regla() { return t('perfiles-empresa.meta.web59.regla') }, get porque() { return t('perfiles-empresa.meta.web59.porque') }, enlace: 'https://owasp.org/www-community/attacks/SQL_Injection' },
}
const r = constructor(META_WEB)

interface App {
  dir: string
  lista: string[]
  codigo: Fuente[]
  /** Migraciones, modelos y esquemas. */
  esquema: Fuente[]
  readme: string
}
function app(dir: string): App {
  const lista = listar(dir)
  const codigo = fuentes(dir, /\.(py|php|rb|[cm]?[jt]sx?|java|kt|go|cs)$/i, lista.filter((f) => !/(^|\/)(tests?|spec|__tests__|e2e|fixtures?)\//i.test(f) && !/\.(test|spec)\.\w+$/.test(f)))
  const esquema = [...fuentes(dir, /\.(sql|prisma)$/i, lista), ...codigo.filter((c) => /migrat|models?|schema|entit|database/i.test(c.archivo))]
  const readme = lista.filter((f) => /^(readme|docs?\/)[\w/.-]*\.(md|rst|txt)$/i.test(f)).slice(0, 40).map((f) => leer(dir, f) ?? '').join('\n')
  return { dir, lista, codigo, esquema, readme }
}

function web05(a: App): ReglaPerfil {
  const compose = a.lista.filter((f) => /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/.test(f)).map((f) => leer(a.dir, f) ?? '').join('\n')
  if (/^\s+healthcheck:/m.test(compose)) return r('WEB-05', 'cumple', t('perfiles-empresa.web05.compose'))
  const docker = a.lista.filter((f) => /(^|\/)Dockerfile[\w.-]*$/.test(f)).some((f) => /^\s*HEALTHCHECK\s+(?!NONE)/m.test(leer(a.dir, f) ?? ''))
  if (docker) return r('WEB-05', 'cumple', t('perfiles-empresa.web05.dockerfile'))
  const rutas = buscar(a.codigo.filter((c) => !/migrat/i.test(c.archivo)), /['"`]\/(?:api\/)?(?:v\d\/)?(?:health|healthz|healthcheck|ping|readyz?|livez|up)\/?['"`]|api\/method\/ping|['"]health_check['"]|health_check\.urls|HealthCheckController|Route::health|->health\s*\(/)
  return rutas.length ? r('WEB-05', 'cumple', t('perfiles-empresa.web05.ruta', { donde: lugar(rutas[0]!) })) : r('WEB-05', 'falta', t('perfiles-empresa.web05.sin_ruta'))
}

const DELICADO = /(delete|destroy|borrar|eliminar|remove|admin|approve|aprobar|anular|void|refund|reembols|payroll|n[oó]mina|sueldo|salar|users?|usuarios?|roles?|permission|permiso|settings|ajustes|config|export|import|invoice|factura|payment|pago)/i
const GUARDIA = /login_required|permission_required|user_passes_test|staff_member_required|PermissionRequiredMixin|LoginRequiredMixin|permission_classes|IsAuthenticated|IsAdmin|Depends\s*\(\s*\w*(user|auth|admin|role|perm|current)|Security\s*\(|@roles_required|@auth|@admin_required|@jwt_required|@requires|->middleware\s*\(|middleware\s*\(\s*\[?['"](auth|can|role|permission|admin)|Gate::|->can\s*\(|\$this->authorize|authorize\s*\(|before_action\s+:(authenticate|authorize|require)|UseGuards|@Roles|@Permissions|@PreAuthorize|@Secured|@RolesAllowed|\b(auth|requireAuth|requireRole|requireAdmin|isAuthenticated|isAdmin|ensureAuth\w*|checkPermission\w*|authorize\w*|authenticate\w*|protect|verifyToken|verifyJWT|requireLogin|can|guard|restrict\w*|hasRole|hasPermission|passport\.authenticate|clerkMiddleware|withAuth|getServerSession|auth\(\))\b/i
function web07(a: App): ReglaPerfil {
  const rutas: Visto[] = [
    ...buscar(a.codigo, /\b(?:app|router|r|api|route[rs]?)\.(?:get|post|put|patch|delete|all)\s*\(\s*['"`][^'"`]+['"`][^\n]*/),
    ...buscar(a.codigo, /Route::(?:get|post|put|patch|delete|resource|apiResource|any)\s*\(\s*['"][^'"]+['"][^\n]*/),
    ...buscar(a.codigo, /@(?:app|router|bp|blueprint|api)\.(?:route|get|post|put|patch|delete)\s*\(\s*['"][^'"]+['"][^\n]*/),
    ...buscar(a.codigo, /@(?:Get|Post|Put|Patch|Delete)\s*\(\s*['"][^'"]*['"]\s*\)/),
    ...buscar(a.codigo, /\b(?:re_path|path|url)\s*\(\s*r?['"][^'"]+['"]\s*,\s*[\w.]+(?:\.as_view\(\))?/),
  ]
  // Django: la guardia va en la vista (decorador o mixin), no en urls.py
  const vistaProtegida = (texto: string) => {
    const n = /([\w]+)(?:\.as_view\(\))?$/.exec(texto)?.[1]
    if (!n) return false
    for (const c of a.codigo) {
      const m = new RegExp(`^(?:@[^\\n]+\\n)*\\s*(def|class)\\s+${n}\\b[^\\n]*`, 'm').exec(c.limpio)
      if (!m) continue
      const antes = c.limpio.slice(Math.max(0, m.index - 300), m.index + m[0].length + 400)
      return GUARDIA.test(antes)
    }
    return false
  }
  if (!rutas.length) return r('WEB-07', 'sin-medir', t('perfiles-empresa.web07.sin_declaracion'))
  const delicadas = rutas.filter((v) => DELICADO.test(v.texto))
  if (!delicadas.length) return r('WEB-07', 'sin-medir', t('perfiles-empresa.web07.sin_delicadas'))
  const malas = delicadas.filter((v) => {
    const f = a.codigo.find((c) => c.archivo === v.archivo)!
    const ls = f.limpio.split('\n')
    // la guardia puede ir en la misma línea, en los decoradores de arriba, al principio de la función, en un grupo de rutas o en todo el archivo
    const cerca = ls.slice(Math.max(0, v.linea - 6), v.linea + 8).join('\n')
    const abre = ls.slice(0, v.linea).map((l, i) => ({ l, i })).reverse().find(({ l }) => /Route::(middleware|group|prefix)|router\.use\s*\(|app\.use\s*\(|@UseGuards|class \w+.*(Controller|ViewSet|View)\b/.test(l))
    const grupo = abre ? ls.slice(abre.i, Math.min(abre.i + 6, v.linea)).join('\n') : ''
    const archivo = /router\.use\s*\(\s*\w*(auth|guard|protect|require|verify)|app\.use\s*\(\s*['"`][^'"`]*['"`]\s*,\s*\w*(auth|guard|protect|require)|\$this->middleware\s*\(\s*['"]auth|@UseGuards|permission_classes\s*=|DEFAULT_PERMISSION_CLASSES|LoginRequiredMiddleware|before_action\s+:authenticate/.test(f.limpio)
    if (/urls\.py$/.test(v.archivo) && vistaProtegida(v.texto)) return false
    return !GUARDIA.test(cerca) && !GUARDIA.test(grupo) && !archivo
  })
  const global = hay(a.codigo, /DEFAULT_PERMISSION_CLASSES[^\n]*IsAuthenticated|LoginRequiredMiddleware|app\.use\s*\(\s*(auth|requireAuth|authenticate|passport\.authenticate|clerkMiddleware)\w*/)
  if (global) return r('WEB-07', 'cumple', t('perfiles-empresa.web07.global'))
  return malas.length ? r('WEB-07', 'falta', t('perfiles-empresa.web07.falta', { n: malas.length }), malas.map(lugar)) : r('WEB-07', 'cumple', t('perfiles-empresa.web07.cumple', { n: delicadas.length }))
}

function web18(a: App): ReglaPerfil {
  const ajustes = a.codigo.filter((c) => /settings[\w/]*\.py$/.test(c.archivo))
  const malos = [
    ...buscar(ajustes, /^\s*USE_TZ\s*=\s*False/m),
    ...buscar(a.esquema, /\btimestamp\s+without\s+time\s+zone\b|\bDATETIME\b(?![^\n]*(?:tz|zone|offset))/i).filter((v) => /\.sql$/.test(v.archivo) && /created|updated|fecha|_at\b|log|audit|time|hora/i.test(a.esquema.find((f) => f.archivo === v.archivo)!.limpio.split('\n')[v.linea - 1]!)),
    ...buscar(a.codigo, /config\.active_record\.default_timezone\s*=\s*:local/),
  ]
  const medibles = ajustes.length || a.esquema.some((f) => /\.sql$/.test(f.archivo)) || hay(a.codigo, /active_record/)
  if (!medibles) return r('WEB-18', 'sin-medir', t('perfiles-empresa.web18.sin_medir'))
  return malos.length ? r('WEB-18', 'falta', t('perfiles-empresa.web18.falta'), malos.map(lugar)) : r('WEB-18', 'cumple', t('perfiles-empresa.web18.cumple'))
}

const DOC = /(invoice|factura|boleta|receipt|recibo|journal|asiento|ledger|credit_?note|nota_?credito|bill\b|voucher|comprobante)/i
const ESTADO = /status|estado|docstatus|issued|emitid|posted|is_posted|draft|borrador|locked|is_locked|sent|enviad|finali[sz]|state\s*[!=]=|cancel|submitted|paid|pagad/i
function web20(a: App): ReglaPerfil {
  const borra = [
    ...buscar(a.codigo, /\b(?:def|function|public function|async)\s+(?:\w*(?:delete|destroy|remove|borrar|eliminar)\w*)\s*\(|\.(?:delete|destroy|remove|deleteOne|deleteMany|findByIdAndDelete|findOneAndDelete)\s*\(|DELETE\s+FROM\s+\w+|\.(?:delete|post)\s*\(\s*['"`][^'"`]*\/:?\{?id/i),
    ...buscar(a.codigo, /Route::delete\s*\(|router\.delete\s*\(|app\.delete\s*\(|@Delete\s*\(|@(?:app|router)\.delete\s*\(/),
  ].filter((v) => {
    const f = a.codigo.find((c) => c.archivo === v.archivo)!
    const cerca = f.limpio.split('\n').slice(Math.max(0, v.linea - 3), v.linea + 3).join('\n')
    return DOC.test(cerca) || DOC.test(v.archivo)
  })
  if (!borra.length) return r('WEB-20', 'sin-medir', hay(a.codigo, DOC) ? t('perfiles-empresa.web20.sin_borrado') : t('perfiles-empresa.web20.sin_documentos'))
  const malos = borra.filter((v) => {
    const f = a.codigo.find((c) => c.archivo === v.archivo)!
    return !ESTADO.test(f.limpio.split('\n').slice(Math.max(0, v.linea - 4), v.linea + 25).join('\n'))
  })
  const vistos = new Map(malos.map((v) => [`${v.archivo}:${Math.floor(v.linea / 20)}`, v]))
  return malos.length ? r('WEB-20', 'falta', t('perfiles-empresa.web20.falta'), [...vistos.values()].map(lugar)) : r('WEB-20', 'cumple', t('perfiles-empresa.web20.cumple'))
}
function web21(a: App): ReglaPerfil {
  const numera = buscar(a.codigo, /(?:number|numero|número|folio|correlativo|sequence|consecutivo|invoice_?no|nro)\w*\s*(?:=|:|=>)[^\n;]*(?:count\s*\(\s*\)|\.count\b|Count\s*\(|len\s*\(|max\s*\(|Max\s*\(|MAX\s*\(|\.length|\.last\s*\(|->last\s*\(|aggregate\s*\()[^\n;]*\+\s*1/i)
  const seguro = hay(a.codigo, /nextval\s*\(|select_for_update|lockForUpdate|FOR UPDATE|SERIAL|IDENTITY|AUTO_INCREMENT|autoincrement|ir\.sequence|naming_series|make_autoname|getNextSequence|\$inc\b|F\(\s*['"]\w+['"]\s*\)\s*\+\s*1|increment\s*\(|transaction\s*\([^)]*SERIALIZABLE|advisory_lock|SELECT[^;]*FOR UPDATE/i)
  if (!numera.length) return r('WEB-21', 'sin-medir', t('perfiles-empresa.web21.sin_calculo'))
  return seguro ? r('WEB-21', 'cumple', t('perfiles-empresa.web21.cumple')) : r('WEB-21', 'falta', t('perfiles-empresa.web21.falta'), numera.map(lugar))
}

const PLATA = /(amount|total|subtotal|price|precio|monto|importe|cost|costo|tax|impuesto|iva|debit|credit|debe|haber|saldo|balance|valor|payment|pago|fee|discount|descuento|salary|sueldo)\w*/i
function web25(a: App): ReglaPerfil {
  const malos = [
    ...buscar(a.esquema, /\b(\w+)\s*=\s*(?:models\.)?FloatField\s*\(/),
    ...buscar(a.esquema, /\$table->(?:float|double|unsignedFloat|unsignedDouble)\s*\(\s*['"](\w+)['"]/),
    ...buscar(a.esquema, /\bt\.float\s+:(\w+)|add_column\s+:\w+\s*,\s*:(\w+)\s*,\s*:float/),
    ...buscar(a.esquema, /^\s*(\w+)\s+Float\b/m),
    ...buscar(a.esquema, /@Column\s*\(\s*(?:\{[^}]*type\s*:\s*)?['"](?:float|double|real|double precision)['"][^)]*\)\s*\n?\s*(\w+)/),
    ...buscar(a.esquema, /(\w+)\s*:\s*\{?\s*type\s*:\s*(?:DataTypes|Sequelize)\.(?:FLOAT|DOUBLE|REAL)/),
    ...buscar(a.esquema, /(\w+)\s*(?::\s*Mapped\[[^\]]+\]\s*=\s*mapped_column|=\s*(?:db\.)?Column)\s*\(\s*(?:db\.)?Float\b/),
    ...buscar(a.esquema, /^\s*["`]?(\w+)["`]?\s+(?:FLOAT|DOUBLE|REAL|DOUBLE PRECISION)\b/im),
  ].filter((v) => PLATA.test(v.texto))
  if (!a.esquema.length) return r('WEB-25', 'sin-medir', t('perfiles-empresa.web25.sin_esquema'))
  return malos.length ? r('WEB-25', 'falta', t('perfiles-empresa.web25.falta'), malos.map((v) => t('perfiles-empresa.web25.donde', { donde: lugar(v), texto: v.texto.trim().slice(0, 60) }))) : r('WEB-25', 'cumple', t('perfiles-empresa.web25.cumple'))
}
function web39(a: App): ReglaPerfil {
  const exporta = buscar(a.codigo, /csv\.(?:writer|DictWriter)\s*\(|\bfputcsv\s*\(|\.to_csv\s*\(|\.to_excel\s*\(|json2csv|Papa\.unparse|XLSX\.utils\.\w+_to_sheet|openpyxl|xlsxwriter|stringify\s*\(\s*\w+\s*,\s*\{[^}]*header|ExcelJS|Maatwebsite\\Excel|FromCollection|CSV\.generate|text\/csv/)
  if (!exporta.length) return r('WEB-39', 'sin-medir', t('perfiles-empresa.web39.sin_exportar'))
  const escapa = hay(a.codigo, /startswith\s*\(\s*\(\s*['"]=|\[\s*['"]=['"]\s*,\s*['"]\+['"]|\^\[=\+\\?-@|\[=\+\-@|'=',\s*'\+',\s*'-',\s*'@'|"=",\s*"\+",\s*"-",\s*"@"|escape_?formula|sanitize_?(csv|cell|formula)|csv_?injection|escapeFormulae|['"]'['"]\s*\+/i)
  return escapa ? r('WEB-39', 'cumple', t('perfiles-empresa.web39.cumple')) : r('WEB-39', 'falta', t('perfiles-empresa.web39.falta'), exporta.map(lugar))
}
function web42(a: App): ReglaPerfil {
  const docs = `${a.readme}\n${a.lista.filter((f) => /backup|respaldo/i.test(f)).join('\n')}`
  return /(pg_dump|mysqldump|mongodump|bench\s+(--site\s+\S+\s+)?backup|dumpdata|invoke\s+backup|artisan\s+backup|backup:run|sqlite3?\s+\S+\s+\.backup|restic|borg\s+create|\/web\/database\/backup|dbbackup)/i.test(docs) || (/backup|respald/i.test(a.readme) && /```/.test(a.readme)) ? r('WEB-42', 'cumple', t('perfiles-empresa.web42.cumple')) : r('WEB-42', 'falta', t('perfiles-empresa.web42.falta'))
}
function web46(a: App): ReglaPerfil {
  const po = a.lista.filter((f) => /(^|\/)(es|es_\w+)(\/LC_MESSAGES\/[\w-]+)?\.po$|(^|\/)es(_\w+)?\/[\w-]+\.po$|\/es[_-]?\w*\.po$/i.test(f))
  const malos: string[] = []
  let total = 0
  let vacias = 0
  for (const f of po) {
    const texto = leer(a.dir, f, 8 * 1024 * 1024) ?? ''
    const entradas = texto.split(/\n\s*\n/).filter((b) => /^msgid\s+"(?!")/m.test(b) || /^msgid\s+""\s*\n\s*"/m.test(b))
    const sin = entradas.filter((b) => /^msgstr\s+""\s*$/m.test(b) && !/^msgstr\s+""\s*\n\s*"/m.test(b) && !/^#,.*fuzzy/m.test(b) || /^#,.*fuzzy/m.test(b))
    total += entradas.length
    vacias += sin.length
    if (sin.length) malos.push(t('perfiles-empresa.web46.sin_traducir', { archivo: f, n: sin.length, total: entradas.length }))
  }
  const json = a.lista.filter((f) => /(^|\/)(locales?|i18n|lang|translations?|messages)\/(es|es[-_]\w+)(\.json|\/[\w-]+\.json)$/i.test(f))
  for (const f of json) {
    const base = f.replace(/(^|\/)(es|es[-_]\w+)(\.json|\/)/i, '$1en$3')
    const e = leer(a.dir, base)
    if (!e) continue
    try {
      const plano = (o: unknown, p = ''): string[] => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => plano(v, p ? `${p}.${k}` : k)) : [p])
      const en = plano(JSON.parse(e))
      const es = new Set(plano(JSON.parse(leer(a.dir, f) ?? '{}')))
      const faltan = en.filter((k) => !es.has(k))
      total += en.length
      vacias += faltan.length
      if (faltan.length) malos.push(t('perfiles-empresa.web46.faltan', { archivo: f, n: faltan.length, total: en.length, ejemplo: faltan[0]! }))
    } catch {}
  }
  if (!po.length && !json.length) return r('WEB-46', 'sin-medir', t('perfiles-empresa.web46.sin_archivos'))
  if (!total) return r('WEB-46', 'sin-medir', t('perfiles-empresa.web46.sin_leer'))
  return vacias / total > 0.05 ? r('WEB-46', 'falta', t('perfiles-empresa.web46.falta', { porcentaje: Math.round((vacias / total) * 100) }), malos) : r('WEB-46', 'cumple', t('perfiles-empresa.web46.cumple', { n: total - vacias, total }), malos)
}
function web49(a: App): ReglaPerfil {
  for (const f of a.lista.filter((x) => /(^|\/)(openapi|swagger|api-?docs?)[\w.-]*\.(json|ya?ml)$/i.test(x))) {
    try {
      const texto = leer(a.dir, f, 16 * 1024 * 1024) ?? ''
      const j = (f.endsWith('.json') ? JSON.parse(texto) : YAML.parse(texto)) as { openapi?: unknown; swagger?: unknown; paths?: unknown }
      if ((j.openapi || j.swagger) && j.paths && typeof j.paths === 'object') return r('WEB-49', 'cumple', t('perfiles-empresa.web49.descrita', { archivo: f, n: Object.keys(j.paths).length }))
    } catch {}
  }
  if (hay(a.codigo, /from fastapi import|FastAPI\s*\(|drf_spectacular|drf_yasg|@nestjs\/swagger|SwaggerModule|L5Swagger|rswag|springdoc|swagger-jsdoc|@fastify\/swagger|hono\/zod-openapi|apispec|flask_smorest|flasgger/)) return r('WEB-49', 'cumple', t('perfiles-empresa.web49.genera'))
  if (!hay(a.codigo, /\/api\/|api\./)) return r('WEB-49', 'sin-medir', t('perfiles-empresa.web49.sin_api'))
  return r('WEB-49', 'falta', t('perfiles-empresa.web49.falta'))
}
function web56(a: App): ReglaPerfil {
  const malos = [
    ...buscar(a.codigo, /^\s*(?:SESSION_COOKIE_(?:SECURE|HTTPONLY)|CSRF_COOKIE_SECURE)\s*=\s*False/m),
    ...buscar(a.codigo, /SESSION_COOKIE_SAMESITE\s*=\s*(?:None|['"]None['"])/),
    ...buscar(a.codigo, /\bhttpOnly\s*:\s*false|\bhttp_only['"]?\s*=>\s*false|\bhttponly\s*=\s*False|\bsecure\s*:\s*false\b(?![^\n]*(?:dev|development|NODE_ENV))|['"]secure['"]\s*=>\s*false/),
    ...buscar(a.codigo, /sameSite\s*:\s*['"]none['"](?![^\n}]*secure\s*:\s*true)/i),
  ]
  const ve = malos.length || hay(a.codigo, /SESSION_COOKIE|express-session|cookie-session|cookieOptions|cookies\(\)\.set|res\.cookie\s*\(|setcookie\s*\(|'http_only'|session_set_cookie_params|SessionMiddleware/)
  if (!ve) return r('WEB-56', 'sin-medir', t('perfiles-empresa.web56.sin_medir'))
  return malos.length ? r('WEB-56', 'falta', t('perfiles-empresa.web56.falta'), malos.map(lugar)) : r('WEB-56', 'cumple', t('perfiles-empresa.web56.cumple'))
}
const WEBHOOK = /webhook|stripe|callback|notify|ipn|hook|mercadopago|paypal|api\//i
function web57(a: App): ReglaPerfil {
  const exentos = buscar(a.codigo, /@csrf_exempt|csrf_exempt\s*\(|skip_before_action\s+:verify_authenticity_token|protect_from_forgery\s+with:\s*:null_session|WTF_CSRF_ENABLED\s*=\s*False|csrf\s*:\s*false|csrf\(\)\.disable|\.csrf\s*\(\s*\w*\s*->\s*\w*\.disable/).filter((v) => {
    const f = a.codigo.find((c) => c.archivo === v.archivo)!
    return !WEBHOOK.test(`${v.archivo}\n${f.limpio.split('\n').slice(v.linea - 1, v.linea + 3).join('\n')}`)
  })
  const exceptTodo = buscar(a.codigo, /\$except\s*=\s*\[\s*['"]\*['"]/)
  const django = a.codigo.find((c) => /settings[\w/]*\.py$/.test(c.archivo) && /MIDDLEWARE\s*=/.test(c.limpio))
  const sinMiddleware = django && !/CsrfViewMiddleware/.test(django.limpio) ? [t('perfiles-empresa.web57.sin_middleware', { archivo: django.archivo })] : []
  const malos = [...exentos.map(lugar), ...exceptTodo.map(lugar), ...sinMiddleware]
  const ve = malos.length || django || hay(a.codigo, /csrf|VerifyCsrfToken|protect_from_forgery|csurf|SameSite/i)
  if (!ve) return r('WEB-57', 'sin-medir', t('perfiles-empresa.web57.sin_medir'))
  return malos.length ? r('WEB-57', 'falta', t('perfiles-empresa.web57.falta'), malos) : r('WEB-57', 'cumple', t('perfiles-empresa.web57.cumple'))
}
function web58(a: App): ReglaPerfil {
  const malos = [
    ...buscar(a.codigo, /\b(?:md5|sha1|sha256|sha512)\s*\(\s*\$?\w*(?:pass|clave|contrase)/i),
    ...buscar(a.codigo, /hashlib\.(?:md5|sha1|sha256|sha512)\s*\(\s*\w*(?:pass|clave|contrase)/i),
    ...buscar(a.codigo, /createHash\s*\(\s*['"](?:md5|sha1|sha256|sha512)['"]\s*\)\s*\.update\s*\(\s*[\w.]*(?:pass|clave|contrase)/i),
    ...buscar(a.codigo, /PASSWORD_HASHERS\s*=\s*\[\s*['"][\w.]*(?:MD5|SHA1|UnsaltedSHA1|UnsaltedMD5|Crypt)PasswordHasher/),
  ]
  const bien = hay(a.codigo, /bcrypt|argon2|scrypt|pbkdf2|password_hash\s*\(|Hash::make|make_password|check_password|has_secure_password|passlib|werkzeug\.security|generate_password_hash|devise|better-auth|next-auth|@supabase|clerk|lucia|PasswordHasher|BCryptPasswordEncoder/i)
  if (!malos.length && !bien) return r('WEB-58', 'sin-medir', t('perfiles-empresa.web58.sin_medir'))
  return malos.length ? r('WEB-58', 'falta', t('perfiles-empresa.web58.falta'), malos.map(lugar)) : r('WEB-58', 'cumple', t('perfiles-empresa.web58.cumple'))
}
function web59(a: App): ReglaPerfil {
  const SQL = String.raw`(?:SELECT|INSERT|UPDATE|DELETE|WHERE|ORDER BY)\b`
  const malos = [
    ...buscar(a.codigo, new RegExp(String.raw`\b(?:execute|executemany|raw|query|exec|prepare|whereRaw|selectRaw|orderByRaw|havingRaw|DB::(?:select|statement|raw)|\$wpdb->\w+|mysqli_query|pg_query|sequelize\.query|knex\.raw|\$queryRawUnsafe|\$executeRawUnsafe)\s*\(\s*(?:f["']|["'][^"'\n]*["']\s*(?:%|\+|\.)\s*\w|\x60[^\x60]*\$\{|"[^"\n]*\$\w)`, 'i')),
    ...buscar(a.codigo, new RegExp(String.raw`["'\x60]\s*${SQL}[^"'\x60\n]*(?:["']\s*\+\s*(?:req|request|params|query|body|\$_(?:GET|POST|REQUEST)|input)|\$\{\s*(?:req|request|params|query|body)\.|\{\s*(?:request|params|query)\.)`, 'i')),
    ...buscar(a.codigo, /f["']\s*(?:SELECT|INSERT|UPDATE|DELETE)\b[^"'\n]*\{/i),
    ...buscar(a.codigo, /["'](?:SELECT|INSERT|UPDATE|DELETE)\b[^"'\n]*\$_(?:GET|POST|REQUEST)/i),
  ]
  if (!hay(a.codigo, /\b(SELECT|INSERT INTO|UPDATE \w+ SET|DELETE FROM)\b|\.query\s*\(|execute\s*\(|\.raw\s*\(/i)) return r('WEB-59', 'sin-medir', t('perfiles-empresa.web59.sin_orm'))
  const unicos = new Map(malos.map((v) => [`${v.archivo}:${v.linea}`, v]))
  return unicos.size ? r('WEB-59', 'falta', t('perfiles-empresa.web59.falta'), [...unicos.values()].map(lugar)) : r('WEB-59', 'cumple', t('perfiles-empresa.web59.cumple'))
}

/** Las reglas de web empresarial que se ven leyendo el código. */
export async function reglasEmpresa(copia: string): Promise<ReglaPerfil[]> {
  const a = app(copia)
  return [web05(a), web07(a), web18(a), web20(a), web21(a), web25(a), web39(a), web42(a), web46(a), web49(a), web56(a), web57(a), web58(a), web59(a)]
}
