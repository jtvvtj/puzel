/**
 * Detección de proveedores (servicios.ts + catalogo.ts) sobre apps mínimas escritas aquí: cada caso es una trampa de
 * docs/arquitectura/validacion.md (Firebase ≠ Postgres, Resend inventado, SMTP propio, OAuth, Tigris, SES en Go,
 * Cognito, API externa de un BFF, disco local, Gemini, Edge Functions de Supabase y webhook entrante de Postmark).
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { arquitectura } from '../../src/arquitectura/index'
import type { Arquitectura, Componente } from '../../src/arquitectura/tipos'

const dirs: string[] = []
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

function app(archivos: Record<string, string>): { a: Arquitectura; dir: string } {
  const dir = mkdtempSync(join(tmpdir(), 'puzel-prov-'))
  dirs.push(dir)
  for (const [ruta, texto] of Object.entries(archivos)) {
    mkdirSync(dirname(join(dir, ruta)), { recursive: true })
    writeFileSync(join(dir, ruta), texto)
  }
  return { a: arquitectura(dir, { fresco: true }), dir }
}
const comp = (a: Arquitectura, id: string) => a.componentes.find((c) => c.id === id)
/** evidencia real: el archivo existe y la línea cae dentro */
function evidenciaReal(dir: string, c: Componente) {
  expect(c.evidencia.length).toBeGreaterThan(0)
  for (const e of c.evidencia) {
    const n = readFileSync(join(dir, e.archivo), 'utf8').split('\n').length
    expect(e.linea).toBeLessThanOrEqual(n)
  }
}
const pkg = (deps: Record<string, string>) => JSON.stringify({ name: 'x', private: true, dependencies: deps }, null, 2)

describe('arquitectura: detección de proveedores', () => {
  it('Firebase es su propia base (no se junta con Postgres)', () => {
    const { a, dir } = app({
      'package.json': pkg({ express: '^4', pg: '^8' }),
      'src/servidor.js': "import express from 'express'\nimport pg from 'pg'\nconst db = new pg.Pool({ connectionString: process.env.DATABASE_URL })\nconst app = express()\napp.get('/api/x', async (req, res) => res.json((await db.query('select 1')).rows))\napp.listen(3000)\n",
      'src/visitas.js': "const FIREBASE_DB = 'https://demo-default-rtdb.firebaseio.com'\nexport async function visitas() {\n  const r = await fetch(`${FIREBASE_DB}/visitas.json`)\n  return r.json()\n}\n",
    })
    const fb = comp(a, 'datos:firebase')!
    expect(fb).toBeTruthy()
    expect(fb.proveedor?.id).toBe('firebase')
    expect(`${fb.nombre} ${fb.tecnologia}`).not.toMatch(/postgres/i)
    expect(fb.confianza).not.toBe('alta')
    evidenciaReal(dir, fb)
    for (const c of a.componentes) if (c.id !== 'datos:firebase') expect(c.proveedor?.id).not.toBe('firebase')
  })

  it('el SDK de Firestore crea Cloud Firestore con evidencia', () => {
    const { a, dir } = app({
      'package.json': pkg({ firebase: '^11', react: '^19' }),
      'index.html': '<div id="app"></div>',
      'src/db.js': "import { initializeApp } from 'firebase/app'\nimport { getFirestore, addDoc, collection } from 'firebase/firestore'\nconst db = getFirestore(initializeApp({}))\nexport const guardar = (x) => addDoc(collection(db, 'notas'), x)\n",
    })
    const fs = comp(a, 'datos:firestore')!
    expect(fs?.tipo).toBe('base')
    expect(fs.proveedor?.id).toBe('firebase')
    evidenciaReal(dir, fs)
  })

  it('@react-email/components solo son plantillas: no inventa Resend; el envío por SMTP sí sale', () => {
    const { a, dir } = app({
      'package.json': pkg({ '@react-email/components': '^0.0.30' }),
      'emails/bienvenida.tsx': "import { Html } from '@react-email/components'\nexport default () => <Html>Hola</Html>\n",
      'backend/pyproject.toml': '[project]\ndependencies = [\n  "fastapi>=0.100",\n  "emails>=1.1.2",\n]\n',
      'backend/app/main.py': 'from fastapi import FastAPI\napp = FastAPI()\n@app.post("/api/correo")\ndef correo():\n    return enviar("a@b.c")\n',
      'backend/app/utils.py': 'import emails\nfrom app.config import settings\n\ndef enviar(a):\n    m = emails.Message(subject="Hola", html="<p>x</p>", mail_from="x@y.z")\n    smtp_options = {"host": settings.SMTP_HOST, "port": settings.SMTP_PORT}\n    return m.send(to=a, smtp=smtp_options)\n',
    })
    expect(comp(a, 'terceros:resend')).toBeUndefined()
    const smtp = comp(a, 'terceros:smtp')!
    expect(smtp?.tipo).toBe('correo')
    evidenciaReal(dir, smtp)
    expect(smtp.evidencia.some((e) => e.archivo === 'backend/app/utils.py')).toBe(true)
    expect(a.interacciones.some((i) => i.a === 'terceros:smtp' && i.protocolo === 'smtp')).toBe(true)
  })

  it('OAuth de Google (passport) y de GitHub (nuxt-auth-utils) con su proveedor real', () => {
    const g = app({
      'package.json': pkg({ express: '^4', passport: '^0.7', 'passport-google-oauth20': '^2' }),
      'backend/config/passport.js': "import passport from 'passport'\nimport { Strategy as GoogleStrategy } from 'passport-google-oauth20'\npassport.use(new GoogleStrategy({ clientID: process.env.GOOGLE_CLIENT_ID }, () => {}))\n",
      'backend/server.js': "import express from 'express'\nimport './config/passport.js'\nconst app = express()\napp.get('/api/auth/google', (req, res) => res.end())\napp.listen(3000)\n",
    })
    const og = comp(g.a, 'terceros:oauth-google')!
    expect(og?.proveedor?.id).toBe('google')
    expect(og.capa).toBe('terceros')
    evidenciaReal(g.dir, og)
    const h = app({
      'package.json': pkg({ nuxt: '^3', 'nuxt-auth-utils': '^0.5', vue: '^3' }),
      'app.vue': '<template><NuxtPage /></template>\n',
      'server/api/auth/github.get.ts': "export default defineOAuthGitHubEventHandler({\n  async onSuccess(event, { user }) { await setUserSession(event, { user }) }\n})\n",
    })
    const gh = comp(h.a, 'terceros:oauth-github')!
    expect(gh?.proveedor?.id).toBe('github')
    expect(gh.evidencia.some((e) => e.archivo === 'server/api/auth/github.get.ts' && e.linea === 1)).toBe(true)
  })

  it('Tigris por fetch firmado: archivos S3-compatibles, no «Amazon S3»', () => {
    const { a, dir } = app({
      'package.json': pkg({ express: '^4' }),
      '.env.example': 'AWS_ACCESS_KEY_ID="x"\nAWS_ENDPOINT_URL_S3="https://fly.storage.tigris.dev"\nBUCKET_NAME="b"\n',
      'app/utils/storage.server.ts': "import { createHmac } from 'crypto'\nconst STORAGE_ENDPOINT = process.env.AWS_ENDPOINT_URL_S3\nconst STORAGE_BUCKET = process.env.BUCKET_NAME\nexport async function subir(url: string, body: Blob) {\n  const h = createHmac('sha256', 'k')\n  return fetch(url, { method: 'PUT', body })\n}\n",
      'server.js': "import express from 'express'\nconst app = express()\napp.listen(3000)\n",
    })
    const t = comp(a, 'datos:tigris')!
    expect(t?.tipo).toBe('archivos')
    expect(t.proveedor?.id).toBe('tigris')
    expect([t.id, t.nombre, t.tecnologia, t.proveedor?.nombre, t.proveedor?.servicio].join(' ').toLowerCase()).not.toContain('aws')
    evidenciaReal(dir, t)
    expect(a.componentes.some((c) => c.id.startsWith('aws:s3'))).toBe(false)
  })

  it('SES por el SDK de Go v2 y Cognito por aws-jwt-verify', () => {
    const go = app({
      'go.mod': 'module x\n\ngo 1.22\n\nrequire (\n\tgithub.com/aws/aws-sdk-go-v2/service/sesv2 v1.30.0\n)\n',
      'internal/email/send.go': 'package email\n\nimport "github.com/aws/aws-sdk-go-v2/service/sesv2"\n\nfunc Enviar(c *sesv2.Client) {\n\tinput := &sesv2.SendEmailInput{}\n\t_ = input\n}\n',
    })
    const ses = comp(go.a, 'aws:ses')!
    expect(ses?.tipo).toBe('correo')
    evidenciaReal(go.dir, ses)
    const cg = app({
      'package.json': pkg({ express: '^4', 'aws-jwt-verify': '^4' }),
      'src/auth.js': "import { CognitoJwtVerifier } from 'aws-jwt-verify'\nconst v = CognitoJwtVerifier.create({ userPoolId: process.env.COGNITO_USER_POOL_ID, tokenUse: 'access' })\nexport const exigir = async (req) => v.verify(req.headers.authorization)\n",
      'src/server.js': "import express from 'express'\nimport { exigir } from './auth.js'\nconst app = express()\napp.get('/api/yo', async (req, res) => res.json(await exigir(req)))\napp.listen(3000)\n",
    })
    const c = comp(cg.a, 'aws:cognito')!
    expect(c?.tipo).toBe('auth')
    expect(c.evidencia.some((e) => e.archivo === 'src/auth.js')).toBe(true)
  })

  it('BFF: la API externa que llama un módulo de src/lib usado solo por el servidor sale desde el servidor', () => {
    const { a, dir } = app({
      'package.json': pkg({ '@sveltejs/kit': '^2', svelte: '^5' }),
      'src/routes/+page.svelte': '<h1>Hola</h1>\n',
      'src/lib/api.js': "const base = 'https://api.realworld.show/api'\nexport async function get(path) {\n  const r = await fetch(`${base}/${path}`)\n  return r.json()\n}\nexport const post = (path, data) => fetch(`${base}/${path}`, { method: 'POST', body: JSON.stringify(data) })\n",
      'src/routes/+page.server.js': "import * as api from '$lib/api.js'\nexport const load = () => api.get('articles')\n",
    })
    const ext = a.componentes.find((c) => c.capa === 'terceros' && c.tipo === 'api')!
    expect(ext?.detalle?.recursos).toContain('api.realworld.show')
    evidenciaReal(dir, ext)
    const i = a.interacciones.find((x) => x.a === ext.id)!
    expect(i.de).not.toBe('cliente:navegador')
  })

  it('disco local por UPLOAD_PATH y Gemini por LangChain', () => {
    const { a, dir } = app({
      'package.json': pkg({ next: '^15', react: '^19', '@langchain/google-genai': '^2' }),
      'lib/files.ts': "import { readdir } from 'fs/promises'\nimport path from 'path'\nexport const FILE_UPLOAD_PATH = path.resolve(process.env.UPLOAD_PATH || './uploads')\nexport const listar = () => readdir(FILE_UPLOAD_PATH)\n",
      'ai/llm.ts': "import { ChatGoogleGenerativeAI } from '@langchain/google-genai'\nexport const modelo = () => new ChatGoogleGenerativeAI({ model: 'gemini-2.0-flash' })\n",
      'app/api/x/route.ts': "import { listar } from '@/lib/files'\nimport { modelo } from '@/ai/llm'\nexport async function GET() { modelo(); return Response.json(await listar()) }\n",
    })
    const d = comp(a, 'datos:disco')!
    expect(d?.tipo).toBe('archivos')
    expect(d.evidencia.some((e) => e.archivo === 'lib/files.ts' && e.linea === 3)).toBe(true)
    const g = comp(a, 'terceros:gemini')!
    expect(g?.tipo).toBe('ia')
    expect(g.confianza).toBe('alta')
    evidenciaReal(dir, g)
  })

  it('Edge Functions de Supabase y el webhook ENTRANTE de Postmark', () => {
    const { a, dir } = app({
      'package.json': pkg({ react: '^19', 'react-dom': '^19', vite: '^8', '@supabase/supabase-js': '^2' }),
      'index.html': '<div id="root"></div><script type="module" src="/src/main.tsx"></script>',
      'src/main.tsx': "import { createRoot } from 'react-dom/client'\nimport { fusionar } from './datos'\ncreateRoot(document.getElementById('root')!).render(<button onClick={fusionar}>Fusionar</button>)\n",
      'src/datos.ts': "import { createClient } from '@supabase/supabase-js'\nconst s = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)\nexport const fusionar = () => s.functions.invoke('merge_contacts', { body: {} })\n",
      'supabase/config.toml': '[functions.merge_contacts]\nverify_jwt = true\n[functions.postmark]\nverify_jwt = false\n',
      'supabase/functions/merge_contacts/index.ts': 'Deno.serve(async (req) => new Response("ok"))\n',
      'supabase/functions/postmark/index.ts': 'const webhookUser = Deno.env.get("POSTMARK_WEBHOOK_USER")\nDeno.serve(async (req) => {\n  const json = await req.json()\n  return new Response(json.Subject)\n})\n',
    })
    const f = comp(a, 'servidor:supabase-functions')!
    expect(f?.tipo).toBe('funcion')
    expect(f.detalle?.recursos).toEqual(expect.arrayContaining(['merge_contacts', 'postmark']))
    evidenciaReal(dir, f)
    const pm = comp(a, 'terceros:postmark')!
    expect(pm?.tipo).toBe('correo')
    evidenciaReal(dir, pm)
    expect(a.interacciones.some((i) => i.de === 'terceros:postmark' && i.a === f.id && i.protocolo === 'webhook')).toBe(true)
    expect(a.interacciones.some((i) => i.a === 'terceros:postmark')).toBe(false) // solo entra: nadie le manda correos
    expect(a.interacciones.some((i) => i.de === 'cliente:navegador' && i.a === f.id)).toBe(true)
  })
})
