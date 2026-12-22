/**
 * Adaptador de Twenty (CRM): GraphQL en /metadata para cuentas y espacios de trabajo, REST en /rest para los datos.
 * Probado con la imagen oficial twentycrm/twenty:v2.74.0.
 *
 * Es un CRM: no tiene facturas ni stock (WEB-20, 21 y 29 «no aplica»). Sus permisos son por tipo de objeto, no «solo
 * lo mío» por registro (WEB-08 «no aplica»). Cada «empresa» es un espacio de trabajo aparte (multiempresa de verdad).
 * Los usuarios nuevos entran al espacio con el enlace de invitación y quedan con el rol de siempre («Member»).
 */
import { t as tr } from '../../idioma'
import { randomBytes } from 'node:crypto'
import { corto, intento, NoSabe, ok, pedir, type Adaptador, type Sesion } from './adaptador'

export interface OpcTwenty {
  base: string
  admin: { email: string; clave: string }
  version?: string
  respaldo?: { respaldar(): Promise<void>; restaurar(): Promise<void> }
}

export function adaptadorTwenty(o: OpcTwenty): Adaptador {
  const gql = async (query: string, variables: Record<string, unknown> = {}, token?: string) => {
    const x = await pedir(o.base, 'POST', '/metadata', { cuerpo: { query, variables }, cabeceras: token ? { authorization: `Bearer ${token}` } : {} })
    const j = x.json as { data?: Record<string, unknown>; errors?: { message: string }[] } | null
    return { x, data: j?.data ?? null, error: j?.errors?.[0]?.message ?? (ok(x) ? null : corto(x)) }
  }
  const exigirGql = async (query: string, variables: Record<string, unknown> = {}, token?: string) => {
    const r = await gql(query, variables, token)
    if (r.error || !r.data) throw new Error(`Twenty: ${r.error ?? 'sin respuesta'}`)
    return r.data
  }
  const rest = (s: Sesion | null, metodo: string, ruta: string, cuerpo?: unknown) => pedir(o.base, metodo, `/rest${ruta}`, { cuerpo, cabeceras: s ? { authorization: `Bearer ${String(s.datos.llave)}` } : {} })
  const tokensDeLogin = async (loginToken: string, origen: string) => {
    const d = await exigirGql('mutation($t: String!, $o: String!) { getAuthTokensFromLoginToken(loginToken: $t, origin: $o) { tokens { accessOrWorkspaceAgnosticToken { token } } } }', { t: loginToken, o: origen })
    return (d.getAuthTokensFromLoginToken as { tokens: { accessOrWorkspaceAgnosticToken: { token: string } } }).tokens.accessOrWorkspaceAgnosticToken.token
  }
  /** Espacio de trabajo por id: su dirección y el enlace de invitación. */
  const espacios = new Map<string, { origen: string; invitacion?: string; duenio?: Sesion }>()
  const miembro = async (s: Sesion, email: string) => {
    const x = await rest(s, 'GET', `/workspaceMembers?filter=${encodeURIComponent(`userEmail[eq]:"${email}"`)}`)
    const m = ((x.json as { data?: { workspaceMembers?: { id: string }[] } } | null)?.data?.workspaceMembers ?? [])[0]
    if (!m) throw new Error(tr('motor-empresa.twenty_miembro', { email }))
    return m.id
  }
  const entrar = async (email: string, clave: string, origen: string, espacio: string): Promise<Sesion> => {
    const d = await exigirGql('mutation($e: String!, $p: String!, $o: String!) { getLoginTokenFromCredentials(email: $e, password: $p, origin: $o) { loginToken { token } } }', { e: email, p: clave, o: origen })
    const llave = await tokensDeLogin((d.getLoginTokenFromCredentials as { loginToken: { token: string } }).loginToken.token, origen)
    return { usuario: email, datos: { llave, email, clave, espacio, origen } }
  }
  const unirse = async (espacio: string, email: string): Promise<Sesion> => {
    const e = espacios.get(espacio)
    if (!e?.invitacion) throw new Error(tr('motor-empresa.dice.no_tengo_el_enlace_de_invitacion_del_espacio_de_trabajo'))
    const clave = `Pz-${randomBytes(10).toString('hex')}`
    const d = await exigirGql('mutation($e: String!, $p: String!, $w: UUID!, $h: String!) { signUpInWorkspace(email: $e, password: $p, workspaceId: $w, workspaceInviteHash: $h) { loginToken { token } } }', { e: email, p: clave, w: espacio, h: e.invitacion })
    const llave = await tokensDeLogin((d.signUpInWorkspace as { loginToken: { token: string } }).loginToken.token, e.origen)
    const s: Sesion = { usuario: email, datos: { llave, email, clave, espacio, origen: e.origen } }
    if (e.duenio) s.id = await miembro(e.duenio, email)
    return s
  }
  const conocer = async (s: Sesion) => {
    const d = await exigirGql('{ currentWorkspace { id inviteHash workspaceUrls { subdomainUrl } } }', {}, String(s.datos.llave))
    const w = d.currentWorkspace as { id: string; inviteHash: string | null; workspaceUrls: { subdomainUrl: string } }
    espacios.set(w.id, { origen: w.workspaceUrls.subdomainUrl, invitacion: w.inviteHash ?? undefined, duenio: s })
    return w.id
  }
  let rolAdmin: string | null = null
  const empresa = (x: { json: unknown }, clave: string) => ((x.json as { data?: Record<string, unknown> } | null)?.data?.[clave] ?? null) as { id?: string; name?: string } | null
  return {
    sistema: `Twenty${o.version ? ` ${o.version}` : ''}`,
    clase: 'crm',
    base: o.base,
    entrada: '/',
    salud: ['/healthz'],
    accionAdmin: tr('motor-empresa.accion.crear_una_llave_de_api_de_administrador'),
    privadas: ['/rest/companies', '/rest/people', '/rest/opportunities', '/rest/workspaceMembers', { metodo: 'POST', ruta: '/graphql', cuerpo: { query: '{ companies { edges { node { id name } } } }' } }],
    noAplica: {
      'WEB-08': tr('motor-empresa.dice.twenty_da_permisos_por_tipo_de_objeto_roles_no_solo_lo_mio_por_registr'),
      'WEB-20': tr('motor-empresa.dice.twenty_es_un_crm_no_emite_facturas'),
      'WEB-21': tr('motor-empresa.dice.twenty_es_un_crm_no_emite_facturas'),
      'WEB-29': tr('motor-empresa.dice.twenty_es_un_crm_no_maneja_stock'),
    },
    noSabe: {
      ...(o.respaldo ? {} : { respaldar: tr('motor-empresa.dice.no_se_como_respaldar_esta_instalacion_de_twenty'), restaurar: tr('motor-empresa.dice.no_se_como_restaurarla') }),
    },
    acciones: {
      async entrarAdmin() {
        // el primer espacio de trabajo es del administrador; la dirección de entrada sale de la API
        const pre = await gql('mutation($e: String!, $p: String!) { signIn(email: $e, password: $p) { tokens { accessOrWorkspaceAgnosticToken { token } } availableWorkspaces { availableWorkspacesForSignIn { id workspaceUrls { subdomainUrl } } } } }', { e: o.admin.email, p: o.admin.clave })
        if (pre.error || !pre.data) throw new Error(tr('motor-empresa.no_entra', { sistema: 'Twenty', error: pre.error }))
        const ws = (pre.data.signIn as { availableWorkspaces: { availableWorkspacesForSignIn: { id: string; workspaceUrls: { subdomainUrl: string } }[] } }).availableWorkspaces.availableWorkspacesForSignIn[0]
        if (!ws) throw new Error(tr('motor-empresa.dice.el_administrador_no_tiene_espacio_de_trabajo'))
        const s = await entrar(o.admin.email, o.admin.clave, ws.workspaceUrls.subdomainUrl, ws.id)
        await conocer(s)
        s.id = await miembro(s, o.admin.email)
        const roles = await gql('{ getRoles { id label } }', {}, String(s.datos.llave))
        rolAdmin = ((roles.data?.getRoles ?? []) as { id: string; label: string }[]).find((r) => /admin/i.test(r.label))?.id ?? null
        return s
      },
      async crearUsuario(admin, u) {
        if (u.gestionaUsuarios) throw new NoSabe('crearUsuario', tr('motor-empresa.dice.todavia_no_se_crear_en_twenty_un_usuario_que_gestione_usuarios_sin_ser'))
        const espacio = u.empresa ?? String(admin.datos.espacio)
        return unirse(espacio, `${u.login}@example.com`)
      },
      async quitarAcceso(admin, u) {
        const r = await gql('mutation($m: String!) { deleteUserFromWorkspace(workspaceMemberIdToDelete: $m) { id } }', { m: u.id }, String(admin.datos.llave))
        if (r.error) throw new Error(tr('motor-empresa.twenty_sacar', { error: r.error }))
      },
      async usar(s) {
        return intento(await rest(s, 'GET', '/companies?limit=1'))
      },
      async accionDeAdmin(s) {
        // crear una llave de API es solo para quien administra el espacio
        if (!rolAdmin) throw new Error(tr('motor-empresa.dice.no_encontre_el_rol_de_administrador_de_twenty'))
        const r = await gql('mutation($i: CreateApiKeyInput!) { createApiKey(input: $i) { id } }', { i: { name: `intruso ${randomBytes(2).toString('hex')}`, expiresAt: new Date(Date.now() + 86_400_000).toISOString(), roleId: rolAdmin } }, String(s.datos.llave))
        return { hecho: !r.error && !!r.data?.createApiKey, estado: r.x.estado, detalle: r.error ?? undefined }
      },
      async crearEmpresa(_admin, nombre) {
        // otra persona se registra y crea su propio espacio de trabajo
        const email = `duenio${randomBytes(3).toString('hex')}@example.com`
        const clave = `Pz-${randomBytes(10).toString('hex')}`
        const d1 = await exigirGql('mutation($e: String!, $p: String!) { signUp(email: $e, password: $p) { tokens { accessOrWorkspaceAgnosticToken { token } } } }', { e: email, p: clave })
        const agnostico = (d1.signUp as { tokens: { accessOrWorkspaceAgnosticToken: { token: string } } }).tokens.accessOrWorkspaceAgnosticToken.token
        const d2 = await exigirGql('mutation($n: String!) { signUpInNewWorkspace(input: { displayName: $n }) { loginToken { token } workspace { id workspaceUrls { subdomainUrl } } } }', { n: nombre }, agnostico)
        const r = d2.signUpInNewWorkspace as { loginToken: { token: string }; workspace: { id: string; workspaceUrls: { subdomainUrl: string } } }
        const llave = await tokensDeLogin(r.loginToken.token, r.workspace.workspaceUrls.subdomainUrl)
        await exigirGql('mutation($n: String!) { activateWorkspace(data: { displayName: $n }) { id } }', { n: nombre }, llave)
        const duenio: Sesion = { usuario: email, datos: { llave, email, clave, espacio: r.workspace.id, origen: r.workspace.workspaceUrls.subdomainUrl } }
        await conocer(duenio)
        return r.workspace.id
      },
      async crearRegistro(s, r) {
        const x = await rest(s, 'POST', '/companies', { name: r.nombre })
        const c = empresa(x, 'createCompany')
        if (!ok(x) || !c?.id) throw new Error(tr('motor-empresa.no_pude', { que: tr('motor-empresa.accion.crear_el_cliente'), error: corto(x) }))
        return c.id
      },
      async leerRegistro(s, id) {
        const x = await rest(s, 'GET', `/companies/${id}`)
        const c = empresa(x, 'company')
        return { ...intento(x), hecho: ok(x) && !!c?.name && !(c as { deletedAt?: unknown }).deletedAt, nombre: c?.name }
      },
      async editarRegistro(s, id, nombre) {
        return intento(await rest(s, 'PATCH', `/companies/${id}`, { name: nombre }))
      },
      async borrarRegistro(s, id) {
        return intento(await rest(s, 'DELETE', `/companies/${id}`))
      },
      async listarRegistros(s, texto) {
        const x = await rest(s, 'GET', `/companies?limit=200&filter=${encodeURIComponent(`name[ilike]:"%${texto.replace(/["%]/g, '')}%"`)}`)
        const cs = ((x.json as { data?: { companies?: { name?: string }[] } } | null)?.data?.companies ?? []) as { name?: string }[]
        return ok(x) ? cs.map((c) => String(c.name)) : []
      },
      async historial(s, id) {
        // la línea de tiempo la escribe el proceso de fondo: se espera un poco
        for (let i = 0; i < 20; i++) {
          const x = await rest(s, 'GET', `/timelineActivities?limit=50&filter=${encodeURIComponent(`targetCompanyId[eq]:"${id}"`)}`)
          const items = ((x.json as { data?: { timelineActivities?: { name?: string; timelineActivityTypeSnapshot?: { name?: string }; happensAt?: string; workspaceMemberId?: string; properties?: { diff?: Record<string, { before?: unknown; after?: unknown }> } }[] } } | null)?.data?.timelineActivities ?? [])
          // «company.updated» en versiones viejas; «recordUpdated» desde la 2.x
          const cambios = items.filter((a) => a.name?.endsWith('.updated') || a.timelineActivityTypeSnapshot?.name === 'recordUpdated')
          if (cambios.length)
            return cambios.flatMap((a) => Object.values(a.properties?.diff ?? {}).map((d) => ({ usuario: a.workspaceMemberId, cuando: a.happensAt, antes: d.before === undefined ? undefined : String(d.before), despues: d.after === undefined ? undefined : String(d.after) })))
          await new Promise((r) => setTimeout(r, 1500))
        }
        return []
      },
      ...(o.respaldo ? { respaldar: () => o.respaldo!.respaldar(), restaurar: () => o.respaldo!.restaurar() } : {}),
    },
  }
}

/** Crea el primer administrador y su espacio de trabajo por la API (sin pantalla). */
export async function primerAdminTwenty(base: string, email: string, clave: string, nombre: string): Promise<void> {
  const post = async (query: string, variables: Record<string, unknown>, token?: string) => {
    const x = await pedir(base, 'POST', '/metadata', { cuerpo: { query, variables }, cabeceras: token ? { authorization: `Bearer ${token}` } : {} })
    const j = x.json as { data?: Record<string, unknown>; errors?: { message: string }[] } | null
    if (!j?.data || j.errors?.length) throw new Error(`Twenty: ${j?.errors?.[0]?.message ?? corto(x)}`)
    return j.data
  }
  const d1 = await post('mutation($e: String!, $p: String!) { signUp(email: $e, password: $p) { tokens { accessOrWorkspaceAgnosticToken { token } } } }', { e: email, p: clave })
  const ag = (d1.signUp as { tokens: { accessOrWorkspaceAgnosticToken: { token: string } } }).tokens.accessOrWorkspaceAgnosticToken.token
  const d2 = await post('mutation($n: String!) { signUpInNewWorkspace(input: { displayName: $n }) { loginToken { token } workspace { id workspaceUrls { subdomainUrl } } } }', { n: nombre }, ag)
  const r = d2.signUpInNewWorkspace as { loginToken: { token: string }; workspace: { workspaceUrls: { subdomainUrl: string } } }
  const d3 = await post('mutation($t: String!, $o: String!) { getAuthTokensFromLoginToken(loginToken: $t, origin: $o) { tokens { accessOrWorkspaceAgnosticToken { token } } } }', { t: r.loginToken.token, o: r.workspace.workspaceUrls.subdomainUrl })
  const llave = (d3.getAuthTokensFromLoginToken as { tokens: { accessOrWorkspaceAgnosticToken: { token: string } } }).tokens.accessOrWorkspaceAgnosticToken.token
  await post('mutation($n: String!) { activateWorkspace(data: { displayName: $n }) { id } }', { n: nombre }, llave)
}
