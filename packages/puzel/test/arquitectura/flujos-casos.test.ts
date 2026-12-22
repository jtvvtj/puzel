/**
 * Flujos que antes salían vacíos en el corpus (medición 2026-12-22): una app mínima por caso, con la misma forma que
 * el repo real. Nuxt + NuxtHub (atidone), SPA → Supabase + Edge Functions + webhook de Postmark (atomic-crm), Django
 * (django-celery), Go/Gin con grupos (go-gin-realworld), Laravel (koel), Rails + Sidekiq + Action Cable
 * (rails-sidekiq-cable), SvelteKit BFF (sveltekit-realworld), FastAPI con módulos (fastapi-fullstack), fetch firmado
 * a Tigris (epic-stack), NestJS con tipo de retorno en objeto (nestjs-boilerplate) y Mongoose + Redis (wanderlust).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { arquitectura } from '../../src/arquitectura/index'
import type { Arquitectura, Flujo } from '../../src/arquitectura/tipos'

const arq = (dir: string) => arquitectura(dir, { id: 'x', fresco: true })
const de = (a: Arquitectura, tipo: Flujo['tipo']) => a.flujos.filter((f) => f.tipo === tipo)
const toca = (f: Flujo | undefined) => new Set(f ? f.pasos.flatMap((p) => [p.de, p.a]) : [])
const hay = (a: Arquitectura, de: string, para: string) => a.interacciones.some((i) => i.de === de && i.a === para)

const tmp: string[] = []
function app(archivos: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), 'puzel-flujos-casos-'))
  tmp.push(d)
  for (const [r, t] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, r)), { recursive: true })
    writeFileSync(join(d, r), t)
  }
  return d
}
afterAll(() => { for (const d of tmp) rmSync(d, { recursive: true, force: true }) })

describe('flujos por caso del corpus', () => {
  it('Nuxt: funciones de server/functions (defineForm) y «Entrar con GitHub» (defineOAuthGitHubEventHandler)', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ dependencies: { nuxt: '4.0.0', '@nuxthub/core': '1.0.0', 'drizzle-orm': '0.40.0', 'nuxt-auth-utils': '0.5.0' } }),
      'nuxt.config.ts': "export default defineNuxtConfig({ modules: ['@nuxthub/core'], hub: { db: 'sqlite' } })\n",
      'server/db/schema.ts': "import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'\nexport const todos = sqliteTable('todos', { id: integer('id').primaryKey(), title: text('title') })\n",
      'server/api/auth/github.get.ts': "export default defineOAuthGitHubEventHandler({\n  async onSuccess(event, { user }) {\n    await setUserSession(event, { user })\n    return sendRedirect(event, '/todos')\n  }\n})\n",
      'server/functions/todos.ts': "import { db, schema } from 'hub:db'\nexport const listTodos = defineQuery(async ({ event }) => {\n  return db.select().from(schema.todos)\n})\n\nexport const createTodo = defineForm(newTodoSchema, async ({ title }, { event }) => {\n  const { user } = await requireUserSession(event)\n  const todos = await db.insert(schema.todos).values({ title }).returning()\n  return todos[0]\n})\n",
      '.env.example': 'NUXT_OAUTH_GITHUB_CLIENT_ID=\nNUXT_OAUTH_GITHUB_CLIENT_SECRET=\n',
    }))
    const g = de(a, 'guardar').find((f) => f.disparador === 'server action createTodo')
    expect(g, 'guardar createTodo').toBeTruthy()
    expect(g!.nombre).toBe('Guardar todo')
    expect(g!.pasos.find((p) => p.a.startsWith('datos:'))?.evidencia).toMatchObject({ archivo: 'server/functions/todos.ts', linea: 8 })
    const c = de(a, 'cuenta')[0]
    expect([...toca(c)]).toEqual(expect.arrayContaining(['servidor:web', 'terceros:oauth-github']))
    expect(c!.pasos.find((p) => p.a === 'terceros:oauth-github')?.evidencia).toMatchObject({ archivo: 'server/api/auth/github.get.ts', linea: 1 })
  })

  it('SPA + Supabase: Edge Functions como rutas, webhook entrante de Postmark, invitar usuario y subida directa al almacenamiento', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ dependencies: { react: '19.0.0', vite: '6.0.0', '@supabase/supabase-js': '2.45.0' } }),
      'index.html': '<div id="root"></div>',
      'src/supabase.ts': "import { createClient } from '@supabase/supabase-js'\nexport const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)\n",
      'src/authProvider.ts': "import { supabase } from './supabase'\nexport const login = (email, password) => supabase.auth.signInWithPassword({ email, password })\n",
      'src/dataProvider.ts': "import { supabase } from './supabase'\nexport const invitar = async (data) => {\n  const { data: u } = await supabase.functions.invoke('users', { method: 'POST', body: data })\n  return u\n}\nexport async function subirAdjunto(file) {\n  const { error } = await supabase.storage.from('attachments').upload(file.name, file)\n  return error\n}\nexport const notas = () => supabase.from('notes').select('*')\n",
      'supabase/config.toml': '[functions.users]\nverify_jwt = true\n[functions.postmark]\nverify_jwt = false\n',
      'supabase/functions/users/index.ts': "import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'\nDeno.serve(async (req) => {\n  const body = await req.json()\n  const { data } = await supabaseAdmin.auth.admin.createUser({ email: body.email })\n  await supabaseAdmin.from('sales').insert({ user_id: data.user.id })\n  return new Response('ok')\n})\n",
      'supabase/functions/_shared/supabaseAdmin.ts': "import { createClient } from 'npm:@supabase/supabase-js@2'\nexport const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))\n",
      'supabase/functions/postmark/index.ts': "import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'\nconst user = Deno.env.get('POSTMARK_WEBHOOK_USER')\nDeno.serve(async (req) => {\n  const json = await req.json()\n  const sales = await supabaseAdmin\n    .from('sales')\n    .select('email')\n  await supabaseAdmin.storage.from('attachments').upload('x', json.Attachments[0])\n  return new Response('ok')\n})\n",
    }))
    const w = de(a, 'webhook')[0]
    expect(w?.nombre).toBe('Llega un evento de Postmark')
    expect(w!.pasos[0]).toMatchObject({ de: 'terceros:postmark', a: 'servidor:supabase-functions', protocolo: 'webhook', evidencia: { archivo: 'supabase/functions/postmark/index.ts', linea: 3 } })
    expect(toca(w).has('datos:supabase-storage')).toBe(true)
    const c = de(a, 'cuenta').find((f) => f.disparador === 'POST /functions/v1/users')
    expect(c!.pasos[0]).toMatchObject({ de: 'cliente:navegador', a: 'servidor:supabase-functions', evidencia: { archivo: 'src/dataProvider.ts', linea: 3 } })
    expect(c!.pasos.some((p) => p.a === 'terceros:supabase-auth' && /admin\.createUser|createUser/.test(p.accion))).toBe(true)
    const f = de(a, 'archivo')[0]
    expect(f?.pasos[0]).toMatchObject({ de: 'cliente:navegador', a: 'datos:supabase-storage', evidencia: { archivo: 'src/dataProvider.ts', linea: 7 } })
  })

  it('Django: la portada (path("", views.home)) es un flujo «pagina» aunque la ruta no diga el método', () => {
    const a = arq(app({
      'requirements.txt': 'Django==5.1\npsycopg==3.2\n',
      'src/config/urls.py': 'from django.urls import include, path\n\nurlpatterns = [\n    path("", include("pages.urls")),\n]\n',
      'src/pages/urls.py': 'from django.urls import path\nfrom pages import views\n\nurlpatterns = [\n    path("", views.home, name="home"),\n]\n',
      'src/pages/views.py': 'from django.shortcuts import render\n\n\ndef home(request):\n    return render(request, "pages/home.html", {})\n',
    }))
    const p = de(a, 'pagina')[0]
    expect(p?.disparador).toBe('GET /')
    expect(p!.pasos[0]).toMatchObject({ de: 'cliente:navegador', a: 'servidor:api' })
  })

  it('Go/Gin: grupos de rutas (/api/articles), GORM en otro archivo del paquete y «Clientes de la API» sin front en el repo', () => {
    const a = arq(app({
      'go.mod': 'module example.com/rw\n\ngo 1.22\n\nrequire (\n\tgithub.com/gin-gonic/gin v1.10.0\n\tgorm.io/gorm v1.25.0\n\tgorm.io/driver/sqlite v1.5.0\n\tgithub.com/mattn/go-sqlite3 v1.14.22\n)\n',
      'hello.go': 'package main\n\nimport (\n\t"github.com/gin-gonic/gin"\n\t"example.com/rw/articles"\n\t"example.com/rw/users"\n)\n\nfunc main() {\n\tr := gin.Default()\n\tv1 := r.Group("/api")\n\tusers.UsersRegister(v1.Group("/users"))\n\tarticles.ArticlesRegister(v1.Group("/articles"))\n\tr.Run()\n}\n',
      'articles/routers.go': 'package articles\n\nimport "github.com/gin-gonic/gin"\n\nfunc ArticlesRegister(router *gin.RouterGroup) {\n\trouter.POST("", ArticleCreate)\n\trouter.POST("/", ArticleCreate)\n\trouter.GET("/:slug", ArticleRetrieve)\n}\n\nfunc ArticleCreate(c *gin.Context) {\n\tm := ArticleModel{}\n\tif err := SaveOne(&m); err != nil {\n\t\treturn\n\t}\n}\n\nfunc ArticleRetrieve(c *gin.Context) {\n\tFindOneArticle(&ArticleModel{Slug: c.Param("slug")})\n}\n',
      'common/database.go': 'package common\n\nimport (\n\t"gorm.io/driver/sqlite"\n\t"gorm.io/gorm"\n)\n\nfunc Init() *gorm.DB {\n\tdb, _ := gorm.Open(sqlite.Open("./gorm.db"), &gorm.Config{})\n\treturn db\n}\n',
      'articles/models.go': 'package articles\n\nimport "gorm.io/gorm"\n\ntype ArticleModel struct {\n\tgorm.Model\n\tSlug string\n}\n\nfunc SaveOne(data interface{}) error {\n\tdb := common.GetDB()\n\terr := db.Save(data).Error\n\treturn err\n}\n\nfunc FindOneArticle(condition interface{}) (ArticleModel, error) {\n\tdb := common.GetDB()\n\tvar model ArticleModel\n\terr := db.Where(condition).First(&model).Error\n\treturn model, err\n}\n',
      'users/routers.go': 'package users\n\nimport "github.com/gin-gonic/gin"\n\nfunc UsersRegister(router *gin.RouterGroup) {\n\trouter.POST("", UsersRegistration)\n\trouter.POST("/login", UsersLogin)\n}\n\nfunc UsersRegistration(c *gin.Context) {\n\tSaveOne(&UserModel{})\n}\n\nfunc UsersLogin(c *gin.Context) {\n\tFindOneUser(&UserModel{})\n}\n',
      'users/models.go': 'package users\n\nimport "gorm.io/gorm"\n\ntype UserModel struct {\n\tgorm.Model\n}\n\nfunc SaveOne(data interface{}) error {\n\tdb := common.GetDB()\n\treturn db.Save(data).Error\n}\n\nfunc FindOneUser(condition interface{}) (UserModel, error) {\n\tdb := common.GetDB()\n\tvar model UserModel\n\terr := db.Where(condition).First(&model).Error\n\treturn model, err\n}\n',
    }))
    const rutas = a.componentes.find((c) => c.id === 'servidor:api')!.detalle?.rutas?.map((r) => `${r.metodo} ${r.ruta}`) ?? []
    expect(rutas).toEqual(expect.arrayContaining(['POST /api/articles', 'GET /api/articles/:slug', 'POST /api/users', 'POST /api/users/login']))
    expect(rutas.filter((r) => r === 'POST /api/articles')).toHaveLength(1)
    const cli = a.componentes.find((c) => c.id === 'cliente:navegador')
    expect(cli).toMatchObject({ nombre: 'Clientes de la API', origen: 'config' })
    const g = de(a, 'guardar').find((f) => f.disparador === 'POST /api/articles')
    expect(g!.pasos.find((p) => p.a.startsWith('datos:'))?.evidencia).toMatchObject({ archivo: 'articles/models.go', linea: 12 })
    expect(de(a, 'cuenta').map((f) => f.disparador)).toEqual(expect.arrayContaining(['POST /api/users']))
  })

  it('Laravel: routes/api.base.php, controlador por ::class, archivo movido al disco, Schedule::job del comando y config/ sin servicios inventados', () => {
    const a = arq(app({
      'composer.json': JSON.stringify({ require: { 'laravel/framework': '^13.0' } }),
      '.env.example': 'DB_CONNECTION=mysql\nMEDIA_PATH=\nMAIL_MAILER=smtp\nQUEUE_CONNECTION=sync\nALGOLIA_APP_ID=\n',
      'config/services.php': "<?php\nreturn [\n  'stripe' => ['key' => env('STRIPE_KEY'), 'secret' => env('STRIPE_SECRET')],\n  'mailgun' => ['domain' => env('MAILGUN_DOMAIN'), 'secret' => env('MAILGUN_SECRET')],\n];\n",
      'config/ai.php': "<?php\nreturn ['openai' => ['key' => env('OPENAI_API_KEY')], 'anthropic' => ['key' => env('ANTHROPIC_API_KEY')]];\n",
      'vite.config.js': "import fs from 'node:fs'\nexport default {}\n",
      'config/koel.php': "<?php\nreturn ['media_path' => env('MEDIA_PATH')];\n",
      'routes/api.base.php': "<?php\nuse App\\Http\\Controllers\\API\\Upload\\UploadSongController;\nuse App\\Http\\Controllers\\API\\AlbumSongController;\nuse Illuminate\\Support\\Facades\\Route;\n\nRoute::post('upload', UploadSongController::class);\nRoute::apiResource('albums.songs', AlbumSongController::class)->only(['index']);\n",
      'routes/console.php': "<?php\nuse App\\Jobs\\RunCommandJob;\nuse Illuminate\\Support\\Facades\\Schedule;\n\nSchedule::job(new RunCommandJob('koel:scan'))->daily();\n",
      'app/Http/Controllers/API/Upload/UploadSongController.php': "<?php\nnamespace App\\Http\\Controllers\\API\\Upload;\n\nclass UploadSongController extends Controller\n{\n    public function __invoke(UploadSongRequest $request)\n    {\n        $file = $request->file->move(artifact_path('tmp'), $request->file->getClientOriginalName());\n        return response()->noContent();\n    }\n}\n",
      'app/Console/Commands/ScanCommand.php': "<?php\nnamespace App\\Console\\Commands;\n\nuse App\\Models\\Setting;\n\nclass ScanCommand extends Command\n{\n    protected $signature = 'koel:scan {record?}';\n\n    public function handle(): int\n    {\n        $path = Setting::get('media_path');\n        return 0;\n    }\n}\n",
      'app/Models/Setting.php': "<?php\nnamespace App\\Models;\n\nclass Setting extends Model {}\n",
      'database/migrations/2014_create_users_table.php': "<?php\nSchema::create('users', function ($t) { $t->id(); });\n",
    }))
    const ids = a.componentes.map((c) => c.id)
    for (const x of ['terceros:stripe', 'terceros:mailgun', 'terceros:openai', 'terceros:anthropic', 'datos:algolia']) expect(ids, x).not.toContain(x)
    expect(ids).toContain('terceros:smtp') // MAIL_MAILER=smtp lo elige
    const rutas = a.componentes.find((c) => c.id === 'servidor:api')!.detalle?.rutas?.map((r) => `${r.metodo} ${r.ruta}`) ?? []
    expect(rutas).toEqual(expect.arrayContaining(['POST /api/upload', 'GET /api/albums/:album/songs']))
    expect(rutas).not.toContain('POST /api/albums/:album/songs')
    const f = de(a, 'archivo')[0]
    expect(f?.disparador).toBe('POST /api/upload')
    expect(f!.pasos.find((p) => p.a === 'datos:disco')?.evidencia).toMatchObject({ archivo: 'app/Http/Controllers/API/Upload/UploadSongController.php', linea: 8 })
    const cron = a.componentes.find((c) => c.id === 'servidor:cron')
    expect(cron?.evidencia[0]).toMatchObject({ archivo: 'routes/console.php', linea: 5 })
    const t = de(a, 'tarea')[0]
    expect(t!.pasos.find((p) => p.a.startsWith('datos:'))?.evidencia).toMatchObject({ archivo: 'app/Console/Commands/ScanCommand.php', linea: 12 })
  })

  it('Rails: root to:, servicios de compose con «<<: *ancla» (depends_on heredado) y navegador → Action Cable por WebSocket', () => {
    const a = arq(app({
      Gemfile: "source 'https://rubygems.org'\ngem 'rails', '~> 8.0'\ngem 'pg'\ngem 'sidekiq'\ngem 'redis'\n",
      'config/routes.rb': 'Rails.application.routes.draw do\n  root to: "pages#home"\n  get "/up/", to: "up#index", as: :up\nend\n',
      'config/database.yml': 'default: &default\n  adapter: "postgresql"\n',
      'config/cable.yml': 'default: &default\n  adapter: "redis"\n',
      'app/controllers/pages_controller.rb': 'class PagesController < ApplicationController\n  def home\n  end\nend\n',
      'app/channels/application_cable/connection.rb': 'module ApplicationCable\n  class Connection < ActionCable::Connection::Base\n  end\nend\n',
      'compose.yaml': 'x-app: &default-app\n  build:\n    context: "."\n  depends_on:\n    postgres:\n      condition: "service_started"\n    redis:\n      condition: "service_started"\n\nservices:\n  postgres:\n    image: "postgres:17"\n  redis:\n    image: "redis:8"\n  web:\n    <<: *default-app\n    command: "rails s"\n  worker:\n    <<: *default-app\n    command: "bundle exec sidekiq -C config/sidekiq.yml"\n  cable:\n    <<: *default-app\n    command: "puma -p 28080 cable/config.ru"\n',
    }))
    expect(de(a, 'pagina')[0]?.disparador).toBe('GET /')
    expect(hay(a, 'servidor:worker', 'datos:redis')).toBe(true)
    expect(hay(a, 'servidor:ws', 'datos:redis')).toBe(true)
    expect(hay(a, 'servidor:api', 'datos:redis')).toBe(true)
    const ws = a.interacciones.find((i) => i.de === 'cliente:navegador' && i.a === 'servidor:ws')
    expect(ws).toMatchObject({ protocolo: 'websocket' })
    expect(ws!.evidencia[0]).toMatchObject({ archivo: 'app/channels/application_cable/connection.rb', linea: 2 })
  })

  it('SvelteKit BFF: import * as api from "$lib/api" y la API externa en una constante', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ devDependencies: { '@sveltejs/kit': '2.0.0', '@sveltejs/adapter-vercel': '5.0.0', svelte: '5.0.0' } }),
      'svelte.config.js': "import adapter from '@sveltejs/adapter-vercel'\nexport default { kit: { adapter: adapter() } }\n",
      'src/lib/api.js': "const base = 'https://api.realworld.show/api';\n\nasync function send({ method, path, data }) {\n\tconst opts = { method, headers: {} };\n\tconst res = await fetch(`${base}/${path}`, opts);\n\treturn res.json();\n}\n\nexport function get(path) {\n\treturn send({ method: 'GET', path });\n}\n\nexport function post(path, data) {\n\treturn send({ method: 'POST', path, data });\n}\n",
      'src/routes/+page.server.js': "import * as api from '$lib/api';\n\nexport async function load() {\n\tconst { articles } = await api.get('articles');\n\treturn { articles };\n}\n",
      'src/routes/login/+page.server.js': "import * as api from '$lib/api.js';\n\nexport async function load({ locals }) {\n\treturn {};\n}\n\nexport const actions = {\n\tdefault: async ({ cookies, request }) => {\n\t\tconst body = await api.post('users/login', {});\n\t\tcookies.set('jwt', body.user.token, { path: '/' });\n\t}\n};\n",
      'src/routes/login/+page.svelte': '<form method="POST"></form>',
    }))
    const ext = a.componentes.find((c) => c.id === 'terceros:api-realworld.show')
    expect(ext).toBeTruthy()
    const p = de(a, 'pagina')[0]
    expect(p!.pasos.find((x) => x.a === ext!.id)?.evidencia).toMatchObject({ archivo: 'src/lib/api.js', linea: 5 })
    const c = de(a, 'cuenta')[0]
    expect(c?.disparador).toBe('POST /login')
    expect(toca(c).has(ext!.id)).toBe(true)
  })

  it('FastAPI: crud.create_user / crud.authenticate (módulo importado) y dos puertas de la cuenta (crear usuario y entrar)', () => {
    const a = arq(app({
      'backend/pyproject.toml': '[project]\nname = "app"\ndependencies = ["fastapi", "sqlmodel", "emails", "psycopg"]\n',
      'backend/app/main.py': 'from fastapi import FastAPI\nfrom app.api.routes import users, login\napp = FastAPI()\napp.include_router(users.router)\napp.include_router(login.router)\n',
      'backend/app/crud.py': 'from sqlmodel import Session, select\n\n\ndef create_user(*, session: Session, user_create):\n    db_obj = User.model_validate(user_create)\n    session.add(db_obj)\n    session.commit()\n    return db_obj\n\n\ndef authenticate(*, session: Session, email: str):\n    user = session.exec(select(User).where(User.email == email)).first()\n    return user\n',
      'backend/app/utils.py': 'import emails\n\n\ndef send_email(*, email_to: str, subject: str = ""):\n    message = emails.Message(subject=subject)\n    message.send(to=email_to, smtp={"host": settings.SMTP_HOST})\n',
      'backend/app/api/routes/users.py': 'from fastapi import APIRouter\n\nfrom app import crud\nfrom app.utils import (\n    send_email,\n)\n\nrouter = APIRouter(prefix="/users")\n\n\n@router.post("/")\ndef create_user(*, session, user_in):\n    user = crud.create_user(session=session, user_create=user_in)\n    send_email(email_to=user_in.email)\n    return user\n',
      'backend/app/api/routes/login.py': 'from fastapi import APIRouter\n\nfrom app import crud\n\nrouter = APIRouter()\n\n\n@router.post("/login/access-token")\ndef login_access_token(session, form_data):\n    user = crud.authenticate(session=session, email=form_data.username)\n    return user\n',
      '.env.example': 'SMTP_HOST=\nDATABASE_URL=postgresql://localhost/app\n',
    }))
    const cs = de(a, 'cuenta')
    expect(cs.map((f) => f.disparador)).toEqual(expect.arrayContaining(['POST /users', 'POST /login/access-token']))
    const alta = cs.find((f) => f.disparador === 'POST /users')!
    expect(alta.pasos.find((p) => p.a.startsWith('datos:'))?.evidencia).toMatchObject({ archivo: 'backend/app/crud.py', linea: 6 })
    expect(toca(alta).has('terceros:smtp')).toBe(true)
    const entrar = cs.find((f) => f.disparador === 'POST /login/access-token')!
    expect(entrar.pasos.find((p) => p.a.startsWith('datos:'))?.evidencia).toMatchObject({ archivo: 'backend/app/crud.py', linea: 12 })
    // cada puerta con su nombre, no dos veces «Crear cuenta o entrar»
    expect(de(a, 'cuenta').map((f) => f.nombre).sort()).toEqual(['Crear cuenta', 'Entrar'])
  })

  it('Remix/Epic Stack: «#app/…» y PUT firmado por fetch a Tigris → flujo de archivo', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ imports: { '#app/*': './app/*' }, dependencies: { '@react-router/node': '7.0.0', react: '19.0.0', '@prisma/client': '6.0.0' } }),
      'prisma/schema.prisma': 'datasource db {\n  provider = "sqlite"\n  url = env("DATABASE_URL")\n}\n',
      '.env.example': 'AWS_ENDPOINT_URL_S3=https://fly.storage.tigris.dev\nAWS_ACCESS_KEY_ID=\nBUCKET_NAME=\n',
      'app/utils/storage.server.ts': "async function uploadToStorage(file: File, key: string) {\n\tconst { url, headers } = getSignedPutRequestInfo(key)\n\tconst res = await fetch(url, {\n\t\tmethod: 'PUT',\n\t\theaders,\n\t\tbody: file,\n\t})\n\treturn key\n}\n\nexport async function uploadProfileImage(userId: string, file: File) {\n\treturn uploadToStorage(file, `users/${userId}`)\n}\n\nfunction getSignedPutRequestInfo(key: string) {\n\tconst url = `${process.env.AWS_ENDPOINT_URL_S3}/${process.env.BUCKET_NAME}/${key}`\n\treturn { url, headers: {} }\n}\n",
      'app/routes/settings/profile/photo.tsx': "import { uploadProfileImage } from '#app/utils/storage.server.ts'\nimport { prisma } from '#app/utils/db.server.ts'\n\nexport async function action({ request }) {\n\tconst form = await request.formData()\n\tconst key = await uploadProfileImage('1', form.get('photo'))\n\tawait prisma.user.update({ where: { id: '1' }, data: { image: key } })\n\treturn null\n}\n",
      'app/utils/db.server.ts': "import { PrismaClient } from '@prisma/client'\nexport const prisma = new PrismaClient()\n",
    }))
    const tigris = a.componentes.find((c) => c.capa === 'datos' && c.tipo === 'archivos')
    expect(tigris, 'almacenamiento S3-compatible').toBeTruthy()
    const f = de(a, 'archivo')[0]
    expect(f?.disparador).toBe('POST /settings/profile/photo')
    expect(f!.pasos.find((p) => p.a === tigris!.id)?.evidencia.archivo).toBe('app/utils/storage.server.ts')
  })

  it('NestJS: método con tipo de retorno «Promise<{ … }>» (el cuerpo es lo que sigue, no el tipo)', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ dependencies: { '@nestjs/core': '11.0.0', '@nestjs/common': '11.0.0', '@aws-sdk/client-s3': '3.0.0', '@aws-sdk/s3-request-presigner': '3.0.0', typeorm: '0.3.0', pg: '8.0.0' } }),
      '.env.example': 'DATABASE_URL=postgres://localhost/app\nAWS_S3_REGION=\nAWS_DEFAULT_S3_BUCKET=\n',
      'src/files/files.controller.ts': "import { Controller, Post, Body } from '@nestjs/common'\nimport { FilesS3PresignedService } from './files.service'\n\n@Controller({ path: 'files' })\nexport class FilesController {\n  constructor(private readonly filesService: FilesS3PresignedService) {}\n\n  @Post('upload')\n  async uploadFile(@Body() file: any) {\n    return this.filesService.create(file)\n  }\n}\n",
      'src/files/files.service.ts': "import { Injectable } from '@nestjs/common'\nimport { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'\nimport { getSignedUrl } from '@aws-sdk/s3-request-presigner'\n\n@Injectable()\nexport class FilesS3PresignedService {\n  private s3: S3Client\n  constructor(private readonly fileRepository: FileRepository) {}\n\n  async create(\n    file: any,\n  ): Promise<{ file: any; uploadSignedUrl: string }> {\n    const command = new PutObjectCommand({ Bucket: 'b', Key: file.name })\n    const signedUrl = await getSignedUrl(this.s3, command, { expiresIn: 3600 })\n    const data = await this.fileRepository.create({ path: file.name })\n    return { file: data, uploadSignedUrl: signedUrl }\n  }\n}\n",
    }))
    const f = de(a, 'archivo')[0]
    expect(f?.disparador).toBe('POST /files/upload')
    expect(f!.pasos.find((p) => p.a.startsWith('aws:s3'))?.evidencia).toMatchObject({ archivo: 'src/files/files.service.ts', linea: 13 })
  })

  it('Express + Mongoose + Redis: post.save(), findByIdAndUpdate y getRedisClient().del → «guardar» elige crear antes que borrar', () => {
    const a = arq(app({
      'backend/package.json': JSON.stringify({ dependencies: { express: '4.21.0', mongoose: '8.0.0', redis: '4.6.0' } }),
      'backend/.env.example': 'MONGODB_URI=mongodb://localhost/app\nREDIS_URL=redis://localhost:6379\n',
      'backend/app.ts': "import express from 'express'\nimport postsRouter from './routes/posts.js'\nconst app = express()\napp.use('/api/posts', postsRouter)\napp.listen(8080)\n",
      'backend/routes/posts.ts': "import { Router } from 'express'\nimport { createPostHandler, deletePostByIdHandler } from '../controllers/posts-controller.js'\nconst router = Router()\n\nrouter.post('/', createPostHandler)\n\nrouter.delete('/:id', deletePostByIdHandler)\nexport default router\n",
      'backend/controllers/posts-controller.ts': "import Post from '../models/post.js'\nimport User from '../models/user.js'\nimport { deleteDataFromCache } from '../utils/cache-posts.js'\nexport const createPostHandler = async (req, res) => {\n  const post = new Post({ title: req.body.title })\n  const [saved] = await Promise.all([\n    post.save(),\n    deleteDataFromCache('all'),\n  ])\n  await User.findByIdAndUpdate(req.user._id, { $push: { posts: saved._id } })\n  res.json(saved)\n}\nexport const deletePostByIdHandler = async (req, res) => {\n  await Post.findByIdAndDelete(req.params.id)\n  await Post.findByIdAndDelete(req.params.id)\n  await Post.findByIdAndDelete(req.params.id)\n  res.end()\n}\n",
      'backend/utils/cache-posts.ts': "import { getRedisClient } from '../services/redis.js'\nexport async function deleteDataFromCache(key) {\n  await getRedisClient().del(key)\n}\n",
      'backend/services/redis.ts': "import { createClient } from 'redis'\nlet c = null\nexport const getRedisClient = () => c\n",
      'backend/models/post.ts': "import mongoose from 'mongoose'\nexport default mongoose.model('Post', new mongoose.Schema({ title: String }))\n",
      'backend/models/user.ts': "import mongoose from 'mongoose'\nexport default mongoose.model('User', new mongoose.Schema({ posts: [String] }))\n",
    }))
    const g = de(a, 'guardar')[0]
    expect(g?.disparador).toBe('POST /api/posts')
    expect(g!.pasos.find((p) => p.accion.includes('post.save'))?.evidencia).toMatchObject({ archivo: 'backend/controllers/posts-controller.ts', linea: 7 })
    expect(g!.pasos.some((p) => p.a === 'datos:redis' && p.evidencia.archivo === 'backend/utils/cache-posts.ts')).toBe(true)
    expect(g!.pasos.some((p) => /findByIdAndUpdate/.test(p.accion))).toBe(true)
  })

  it('«accounts» de negocio no es la cuenta del usuario (POST /accounts es «guardar»)', () => {
    const a = arq(app({
      'package.json': JSON.stringify({ dependencies: { express: '4.21.0', '@prisma/client': '5.0.0' } }),
      'prisma/schema.prisma': 'datasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n}\n',
      'src/server.ts': "import express from 'express'\nimport { PrismaClient } from '@prisma/client'\nconst prisma = new PrismaClient()\nconst app = express()\napp.post('/accounts', async (req, res) => {\n  res.json(await prisma.account.create({ data: req.body }))\n})\napp.get('/accounts', async (req, res) => {\n  res.json(await prisma.account.findMany())\n})\napp.listen(3000)\n",
    }))
    expect(de(a, 'cuenta')).toHaveLength(0)
    expect(de(a, 'guardar')[0]?.disparador).toBe('POST /accounts')
  })
})
