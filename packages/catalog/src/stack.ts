import type { Kind, Platform, SourceName } from './schema'

/** Señales disponibles para inferir stack, tipo, plataforma y categorías. */
export interface Signals {
  name: string
  description?: string | null
  topics?: string[]
  languages?: string[]
  primaryLanguage?: string | null
  /** Dependencias (deps + devDeps) del package.json raíz, si existe. */
  deps?: string[] | null
  /** Nombres de archivos/carpetas en la raíz del repo. */
  rootFiles?: string[] | null
  isTemplate?: boolean
  sources?: SourceName[]
  /** Tags externas (p. ej. awesome-selfhosted). */
  tags?: string[]
}

interface StackRule {
  id: string
  topics?: string[]
  deps?: (string | RegExp)[]
  files?: (string | RegExp)[]
  langs?: string[]
  /** Regex sobre nombre + descripción. Se usa con cautela (falsos positivos). */
  text?: RegExp
}

/**
 * Reglas de detección de stack. El orden define el orden de salida.
 * Cada regla se activa si coincide CUALQUIERA de sus señales.
 */
export const STACK_RULES: StackRule[] = [
  { id: 'nextjs', topics: ['nextjs', 'next', 'next-js', 'nextjs-template', 'nextjs-starter', 'nextjs-boilerplate', 'next13', 'next14', 'next15', 'nextjs14', 'nextjs15', 'app-router'], deps: ['next'], files: [/^next\.config\.(js|mjs|ts|cjs)$/], text: /\bnext\.?js\b/i },
  { id: 'remix', topics: ['remix', 'remix-run', 'react-router-v7'], deps: ['@remix-run/react', '@react-router/dev'], text: /\bremix\b/i },
  { id: 'astro', topics: ['astro', 'astrojs'], deps: ['astro'], files: [/^astro\.config\./], text: /\bastro\b/i },
  { id: 'nuxt', topics: ['nuxt', 'nuxtjs', 'nuxt3', 'nuxt-template'], deps: ['nuxt'], files: [/^nuxt\.config\./], text: /\bnuxt(js)?\b/i },
  { id: 'sveltekit', topics: ['sveltekit', 'svelte-kit'], deps: ['@sveltejs/kit'], files: [/^svelte\.config\./], text: /\bsveltekit\b/i },
  { id: 'svelte', topics: ['svelte', 'svelte5', 'svelte-template'], deps: ['svelte'], langs: ['Svelte'], text: /\bsvelte\b/i },
  { id: 'react-native', topics: ['react-native', 'reactnative', 'react-native-app', 'react-native-template', 'react-native-boilerplate'], deps: ['react-native'], text: /\breact[- ]native\b/i },
  { id: 'expo', topics: ['expo', 'expo-template', 'expo-router', 'expo-starter'], deps: ['expo', 'expo-router'], files: ['eas.json'], text: /\bexpo\b/i },
  { id: 'react', topics: ['react', 'reactjs', 'react-template', 'react-boilerplate', 'react-starter'], deps: ['react'], text: /\breact(\.?js)?\b/i },
  { id: 'vue', topics: ['vue', 'vuejs', 'vue3', 'vue-template', 'vue-admin'], deps: ['vue'], langs: ['Vue'], text: /\bvue(\.?js|3)?\b/i },
  { id: 'angular', topics: ['angular', 'angular-template'], deps: ['@angular/core'], files: ['angular.json'], text: /\bangular\b/i },
  { id: 'solid', topics: ['solidjs', 'solid-js', 'solidstart'], deps: ['solid-js'], text: /\bsolid(js|start)\b/i },
  { id: 'qwik', topics: ['qwik'], deps: ['@builder.io/qwik'], text: /\bqwik\b/i },
  { id: 'electron', topics: ['electron', 'electron-app'], deps: ['electron'], text: /\belectron\b/i },
  { id: 'tauri', topics: ['tauri', 'tauri-app'], deps: ['@tauri-apps/api', '@tauri-apps/cli'], files: ['src-tauri'], text: /\btauri\b/i },
  { id: 'flutter', topics: ['flutter', 'flutter-app', 'flutter-template', 'flutter-ui'], files: ['pubspec.yaml'], langs: ['Dart'], text: /\bflutter\b/i },
  { id: 'swiftui', topics: ['swiftui', 'ios-app', 'swift'], langs: ['Swift'], text: /\bswiftui\b/i },
  { id: 'kotlin-android', topics: ['android', 'jetpack-compose', 'android-app', 'kotlin-android'], files: ['gradlew', 'settings.gradle', 'settings.gradle.kts'], langs: ['Kotlin'], text: /\bjetpack compose\b/i },
  { id: 'express', topics: ['express', 'expressjs'], deps: ['express'], text: /\bexpress(\.?js)?\b/i },
  { id: 'nestjs', topics: ['nestjs', 'nest'], deps: ['@nestjs/core'], files: ['nest-cli.json'], text: /\bnest\.?js\b/i },
  { id: 'fastify', topics: ['fastify'], deps: ['fastify'] },
  { id: 'hono', topics: ['hono'], deps: ['hono'] },
  { id: 'trpc', topics: ['trpc'], deps: ['@trpc/server'] },
  { id: 'django', topics: ['django', 'django-template', 'django-rest-framework'], files: ['manage.py'], text: /\bdjango\b/i },
  { id: 'fastapi', topics: ['fastapi'], text: /\bfastapi\b/i },
  { id: 'flask', topics: ['flask'], text: /\bflask\b/i },
  { id: 'rails', topics: ['rails', 'ruby-on-rails', 'rails-template'], files: ['config.ru'], text: /\b(ruby on )?rails\b/i },
  { id: 'laravel', topics: ['laravel', 'laravel-template', 'filament'], files: ['artisan'], text: /\blaravel\b/i },
  { id: 'symfony', topics: ['symfony'], files: ['symfony.lock'], text: /\bsymfony\b/i },
  { id: 'spring', topics: ['spring-boot', 'spring'], text: /\bspring boot\b/i },
  { id: 'dotnet', topics: ['dotnet', 'aspnetcore', 'blazor', 'csharp'], langs: ['C#'], text: /\b(asp\.net|blazor|\.net)\b/i },
  { id: 'go', langs: ['Go'], files: ['go.mod'] },
  { id: 'rust', langs: ['Rust'], files: ['Cargo.toml'] },
  { id: 'phoenix', topics: ['phoenix', 'elixir', 'phoenix-liveview'], langs: ['Elixir'], files: ['mix.exs'] },
  { id: 'supabase', topics: ['supabase'], deps: ['@supabase/supabase-js', '@supabase/ssr'], files: ['supabase'], text: /\bsupabase\b/i },
  { id: 'firebase', topics: ['firebase'], deps: ['firebase', 'firebase-admin'], files: ['firebase.json'], text: /\bfirebase\b/i },
  { id: 'prisma', topics: ['prisma'], deps: ['prisma', '@prisma/client'], files: ['prisma'], text: /\bprisma\b/i },
  { id: 'drizzle', topics: ['drizzle', 'drizzle-orm'], deps: ['drizzle-orm'], files: [/^drizzle\.config\./], text: /\bdrizzle\b/i },
  { id: 'graphql', topics: ['graphql'], deps: ['graphql'] },
  { id: 'postgres', topics: ['postgresql', 'postgres'], deps: ['pg', 'postgres', '@neondatabase/serverless'], text: /\bpostgres(ql)?\b/i },
  { id: 'mongodb', topics: ['mongodb', 'mongoose'], deps: ['mongoose', 'mongodb'], text: /\bmongo(db)?\b/i },
  { id: 'tailwind', topics: ['tailwind', 'tailwindcss', 'tailwind-css'], deps: ['tailwindcss', '@tailwindcss/vite', '@tailwindcss/postcss'], files: [/^tailwind\.config\./], text: /\btailwind(css)?\b/i },
  { id: 'shadcn', topics: ['shadcn', 'shadcn-ui', 'shadcnui'], files: ['components.json'], text: /\bshadcn\b/i },
  { id: 'stripe', topics: ['stripe'], deps: ['stripe', '@stripe/stripe-js'], text: /\bstripe\b/i },
  { id: 'typescript', langs: ['TypeScript'], deps: ['typescript'], files: ['tsconfig.json'] },
  { id: 'vite', topics: ['vite', 'vitejs'], deps: ['vite'], files: [/^vite\.config\./] },
  { id: 'docker', topics: ['docker', 'docker-compose', 'docker-image'], files: ['Dockerfile', /^(docker-)?compose\.ya?ml$/, /^docker-compose\.ya?ml$/] },
  { id: 'kubernetes', topics: ['kubernetes', 'helm', 'k8s'], files: ['helm', 'charts', 'k8s'] },
]

const lc = (s: string) => s.toLowerCase()
const MONOREPO_MARKERS = ['apps', 'packages', 'pnpm-workspace.yaml', 'turbo.json', 'lerna.json', 'nx.json']

function matchAny(value: string, pats: (string | RegExp)[]): boolean {
  return pats.some((p) => (typeof p === 'string' ? p === value : p.test(value)))
}

/**
 * Detecta el stack. Las señales fuertes (deps, archivos, topics, lenguajes) cuentan siempre;
 * el texto libre solo se usa cuando no hay package.json ni archivos raíz (para evitar
 * falsos positivos tipo "alternativa a Firebase").
 */
export function detectStack(sig: Signals): string[] {
  const topics = new Set((sig.topics ?? []).map(lc))
  const langs = new Set([...(sig.languages ?? []), ...(sig.primaryLanguage ? [sig.primaryLanguage] : [])])
  const deps = sig.deps ?? null
  const files = sig.rootFiles ?? null
  const monorepo = (files ?? []).some((f) => MONOREPO_MARKERS.includes(f))
  // En monorepos el package.json raíz no refleja el stack real: se permite también el texto.
  const haveStrongStructure = !monorepo && (deps !== null || (files !== null && files.length > 0))
  const text = `${sig.name} ${sig.description ?? ''}`
  const out: string[] = []
  for (const r of STACK_RULES) {
    let hit = false
    if (r.topics?.some((t) => topics.has(t))) hit = true
    if (!hit && deps && r.deps && deps.some((d) => matchAny(d, r.deps!))) hit = true
    if (!hit && files && r.files && files.some((f) => matchAny(f, r.files!))) hit = true
    if (!hit && r.langs?.some((l) => langs.has(l))) {
      // Lenguajes genéricos solo cuentan si son el lenguaje principal.
      hit = r.id === 'typescript' || r.id === 'svelte' || r.id === 'vue' || r.id === 'flutter' ? true : sig.primaryLanguage === r.langs[0]
    }
    if (!hit && r.text && !haveStrongStructure && r.text.test(text)) hit = true
    if (hit) out.push(r.id)
  }
  // Implicaciones.
  const has = (s: string) => out.includes(s)
  if (has('expo') && !has('react-native')) out.push('react-native')
  if ((has('nextjs') || has('remix') || has('react-native')) && !has('react')) out.push('react')
  if (has('nuxt') && !has('vue')) out.push('vue')
  if (has('sveltekit') && !has('svelte')) out.push('svelte')
  if (has('shadcn') && !has('tailwind')) out.push('tailwind')
  // 'expo' detectado solo por texto ("exposes", etc.) es ruidoso: exigir react-native o dep.
  return [...new Set(out)]
}

const WEB_STACKS = ['nextjs', 'remix', 'astro', 'nuxt', 'sveltekit', 'svelte', 'react', 'vue', 'angular', 'solid', 'qwik', 'django', 'rails', 'laravel', 'symfony', 'phoenix', 'dotnet', 'spring', 'flask', 'fastapi']

export function detectPlatforms(sig: Signals, stack: string[]): Platform[] {
  const topics = new Set((sig.topics ?? []).map(lc))
  const text = lc(`${sig.name} ${sig.description ?? ''}`)
  const p = new Set<Platform>()
  const mobileCross = stack.includes('react-native') || stack.includes('expo') || stack.includes('flutter')
  if (mobileCross) {
    p.add('ios')
    p.add('android')
  }
  if (stack.includes('swiftui') || topics.has('ios') || topics.has('ios-app') || /\biphone|\bios app\b/.test(text)) p.add('ios')
  if (stack.includes('kotlin-android') || topics.has('android') || topics.has('android-app') || /\bandroid\b/.test(text)) p.add('android')
  if (stack.includes('electron') || stack.includes('tauri') || topics.has('desktop') || topics.has('desktop-app') || /\bdesktop app\b/.test(text)) p.add('desktop')
  if (stack.includes('expo') && (topics.has('react-native-web') || topics.has('web') || /\bweb\b/.test(text))) p.add('web')
  if (stack.includes('flutter') && (topics.has('flutter-web') || /\bweb\b/.test(text))) p.add('web')
  if (stack.some((s) => WEB_STACKS.includes(s)) && !(mobileCross && !stack.some((s) => ['nextjs', 'remix', 'vue', 'angular', 'svelte', 'django', 'rails', 'laravel'].includes(s)))) p.add('web')
  if (topics.has('self-hosted') || topics.has('selfhosted') || (sig.sources ?? []).includes('awesome-selfhosted')) {
    p.add('server')
    if (!mobileCross) p.add('web')
  }
  if (topics.has('cli') || topics.has('command-line') || /\bcommand[- ]line\b|\bcli\b/.test(text)) p.add('cli')
  if (p.size === 0) p.add('web')
  const order: Platform[] = ['web', 'ios', 'android', 'desktop', 'server', 'cli']
  return order.filter((x) => p.has(x))
}

const TEMPLATE_TOPICS = ['template', 'templates', 'starter', 'starter-kit', 'starter-template', 'nextjs-template', 'react-native-template', 'expo-template', 'flutter-template', 'dashboard-template', 'admin-template', 'landing-page-template', 'react-template', 'vue-template', 'nextjs-starter', 'expo-starter', 'project-template', 'website-template', 'admin-dashboard-template', 'cookiecutter', 'scaffold', 'scaffolding']
const BOILERPLATE_TOPICS = ['boilerplate', 'saas-starter', 'saas-boilerplate', 'saas-kit', 'nextjs-boilerplate', 'react-native-boilerplate', 'react-boilerplate', 'django-boilerplate', 'laravel-boilerplate', 'starter-boilerplate', 'saas-template']
const EXAMPLE_TOPICS = ['example', 'examples', 'demo', 'sample', 'samples', 'tutorial', 'realworld', 'todomvc', 'example-app', 'demo-app', 'sample-app']

export function detectKind(sig: Signals): Kind {
  const topics = new Set((sig.topics ?? []).map(lc))
  const text = lc(`${sig.name} ${sig.description ?? ''}`)
  const src = sig.sources ?? []
  if (src.includes('realworld') || src.includes('todomvc') || src.includes('official-examples') || EXAMPLE_TOPICS.some((t) => topics.has(t)) || /\b(example|examples|demo app|sample app)\b/.test(text)) {
    // "example" solo si no es claramente una app de producción autoalojada.
    if (!src.includes('awesome-selfhosted')) return 'example'
  }
  if (BOILERPLATE_TOPICS.some((t) => topics.has(t)) || src.includes('awesome-saas-boilerplates') || /\bboilerplate\b|\bsaas (starter|kit|template)\b/.test(text)) return 'boilerplate'
  if (sig.isTemplate || TEMPLATE_TOPICS.some((t) => topics.has(t)) || /\b(template|starter[- ]kit|starter)\b/.test(text)) return 'template'
  return 'app'
}

/** Categorías funcionales (en español) inferidas de topics/descr./tags. */
export const CATEGORY_RULES: { id: string; re: RegExp }[] = [
  { id: 'saas', re: /\bsaas\b|subscription|billing|multi-?tenant/ },
  { id: 'dashboard', re: /dashboard|admin[- ]?(panel|template|dashboard)?\b|back-?office/ },
  { id: 'landing', re: /landing[- ]?page|marketing site|portfolio|personal website|homepage/ },
  { id: 'ecommerce', re: /e-?commerce|shop(ping)?\b|store\b|storefront|marketplace|checkout/ },
  { id: 'blog-cms', re: /\bblog|\bcms\b|headless|content management|publishing|wiki|static site/ },
  { id: 'docs', re: /documentation|docs site|knowledge base|note[- ]?taking|notes?\b/ },
  { id: 'chat', re: /\bchat\b|messag(ing|e)|messenger|slack alternative|discord/ },
  { id: 'social', re: /social network|fediverse|activitypub|mastodon|twitter|microblog/ },
  { id: 'productivity', re: /productivity|todo|task|kanban|project management|calendar|scheduling|time tracking/ },
  { id: 'analytics', re: /analytics|metrics|monitoring|observability|uptime|status page|logs?\b/ },
  { id: 'devtools', re: /developer tool|devtools|api client|api testing|ci\/cd|git\b|code review|low-?code|no-?code|internal tool/ },
  { id: 'ai', re: /\bai\b|\bllm|gpt|openai|machine learning|chatbot|rag\b|agent/ },
  { id: 'media', re: /photo|video|music|audio|media server|streaming|podcast|gallery|image/ },
  { id: 'files', re: /file (sharing|sync|storage)|cloud storage|backup|drive\b|nextcloud/ },
  { id: 'finance', re: /financ|budget|invoice|accounting|expense|crypto|wallet|payment/ },
  { id: 'auth', re: /\bauth(entication)?\b|identity|sso\b|oauth|password manager|passkey/ },
  { id: 'design', re: /design tool|whiteboard|diagram|drawing|figma alternative|canvas/ },
  { id: 'forms', re: /\bforms?\b|survey|feedback/ },
  { id: 'email', re: /e-?mail|newsletter|mailing list|smtp/ },
  { id: 'crm-erp', re: /\bcrm\b|\berp\b|helpdesk|customer support|ticketing|hr\b/ },
  { id: 'education', re: /\blms\b|learning|education|course|quiz/ },
  { id: 'health', re: /health|fitness|medical|workout/ },
  { id: 'iot', re: /home automation|iot\b|smart home|home assistant/ },
  { id: 'games', re: /\bgame\b|gaming/ },
  { id: 'mobile-ui', re: /\bui kit\b|ui components|clone app|app clone/ },
]

export function detectCategories(sig: Signals): string[] {
  const hay = lc(`${sig.name.replace(/[-_]/g, ' ')} ${sig.description ?? ''} ${(sig.topics ?? []).join(' ').replace(/-/g, ' ')} ${(sig.tags ?? []).join(' ')}`)
  const out: string[] = []
  for (const r of CATEGORY_RULES) if (r.re.test(hay)) out.push(r.id)
  return out.slice(0, 5)
}

export function depsFromPackageJson(text: string | null | undefined): string[] | null {
  if (!text) return null
  try {
    const pkg = JSON.parse(text) as Record<string, unknown>
    const names = new Set<string>()
    for (const k of ['dependencies', 'devDependencies', 'peerDependencies']) {
      const v = pkg[k]
      if (v && typeof v === 'object') for (const n of Object.keys(v)) names.add(n)
    }
    return [...names]
  } catch {
    return []
  }
}
