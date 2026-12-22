/**
 * Servicios de terceros que Puzel reconoce: por paquete (npm, Python, Go, Ruby, PHP), variable de entorno y dominio al
 * que se llama. `logo` = archivo en data/infra/logos (solo los que tienen permiso); `conexion` = id en data/conexiones.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { PUZEL_ROOT } from '../paths'
import type { Capa, Protocolo, TipoComponente } from './tipos'

export interface DefTercero {
  id: string
  nombre: string
  tipo: TipoComponente
  capa?: Capa
  paquetes?: RegExp
  env?: RegExp
  dominios?: RegExp
  logo?: string
  conexion?: string
  /** llamadas típicas del SDK (para la nota de la interacción y los flujos) */
  llamadas?: RegExp
  protocolo?: Protocolo
  /** escribe (manda un correo, cobra) o lee */
  escribe?: boolean
  /** uso en el código sin paquete propio (p. ej. SMTP por la librería estándar): cuenta como evidencia alta */
  codigo?: RegExp
  /** id del proveedor cuando no es el id del servicio (OAuth de Google → «google», para su logo y su conexión) */
  proveedor?: string
  servicio?: string
}

export const TERCEROS: DefTercero[] = [
  // pagos
  { id: 'stripe', nombre: 'Stripe', tipo: 'pagos', paquetes: /^(stripe|@stripe\/[\w-]+|github\.com\/stripe\/stripe-go.*|stripe\/stripe-php)$/, env: /^(STRIPE_[A-Z_]+|NEXT_PUBLIC_STRIPE_\w+)$/, dominios: /api\.stripe\.com|checkout\.stripe\.com|js\.stripe\.com/, logo: 'stripe', conexion: 'stripe', llamadas: /\bstripe\w*\s*\.\s*(checkout\.sessions|paymentIntents|subscriptions|customers|invoices|billingPortal\.sessions|prices|products|refunds|webhooks)\s*\.\s*(\w+)\s*\(/, escribe: true },
  { id: 'mercadopago', nombre: 'Mercado Pago', tipo: 'pagos', paquetes: /^(mercadopago|@mercadopago\/[\w-]+)$/, env: /^(MP_ACCESS_TOKEN|MERCADOPAGO_\w+|MERCADO_PAGO_\w+|MP_PUBLIC_KEY)$/, dominios: /api\.mercadopago\.com/, conexion: 'mercado-pago', llamadas: /\b(preference|payment|Preference|Payment|mercadopago\.\w+)\s*\.\s*(create|get|search)\s*\(/, escribe: true },
  { id: 'transbank', nombre: 'Webpay (Transbank)', tipo: 'pagos', paquetes: /^(transbank-sdk|transbank\/transbank-sdk)$/, env: /^(TBK_\w+|TRANSBANK_\w+|WEBPAY_\w+)$/, dominios: /webpay3g(int)?\.transbank\.cl/, conexion: 'transbank-webpay', llamadas: /\b(WebpayPlus|Transaction|tx)\s*\.\s*(create|commit|status|refund)\s*\(/, escribe: true },
  { id: 'paypal', nombre: 'PayPal', tipo: 'pagos', paquetes: /^(@paypal\/[\w-]+|paypal-rest-sdk|paypalrestsdk)$/, env: /^PAYPAL_\w+$/, dominios: /api(-m)?\.(sandbox\.)?paypal\.com/, conexion: 'paypal', escribe: true },
  { id: 'lemonsqueezy', nombre: 'Lemon Squeezy', tipo: 'pagos', paquetes: /^@lemonsqueezy\/[\w-]+$/, env: /^LEMON_?SQUEEZY_\w+$/, dominios: /api\.lemonsqueezy\.com/, escribe: true },
  { id: 'paddle', nombre: 'Paddle', tipo: 'pagos', paquetes: /^@paddle\/[\w-]+$/, env: /^PADDLE_\w+$/, escribe: true },
  { id: 'flow', nombre: 'Flow', tipo: 'pagos', env: /^FLOW_(API_KEY|SECRET_KEY)$/, dominios: /(www|sandbox)\.flow\.cl\/api/, conexion: 'flow', escribe: true },
  { id: 'khipu', nombre: 'Khipu', tipo: 'pagos', env: /^KHIPU_\w+$/, dominios: /payment-api\.khipu\.com|khipu\.com\/api/, conexion: 'khipu', escribe: true },
  { id: 'adyen', nombre: 'Adyen', tipo: 'pagos', paquetes: /^(@adyen\/[\w-]+|adyen)$/, env: /^ADYEN_\w+$/, conexion: 'adyen', escribe: true },
  { id: 'square', nombre: 'Square', tipo: 'pagos', paquetes: /^square$/, env: /^SQUARE_\w+$/, conexion: 'square', escribe: true },
  // correo
  { id: 'resend', nombre: 'Resend', tipo: 'correo', paquetes: /^resend$/, env: /^RESEND_\w+$/, dominios: /api\.resend\.com/, logo: 'resend', conexion: 'correo-resend', llamadas: /\bresend\s*\.\s*(emails|batch)\s*\.\s*(send|create)\s*\(/, escribe: true },
  { id: 'sendgrid', nombre: 'SendGrid', tipo: 'correo', paquetes: /^(@sendgrid\/mail|sendgrid)$/, env: /^SENDGRID_\w+$/, dominios: /api\.sendgrid\.com/, llamadas: /\bsgMail\s*\.\s*send\w*\s*\(|\.send\(\s*msg\s*\)/, escribe: true },
  { id: 'postmark', nombre: 'Postmark', tipo: 'correo', paquetes: /^(postmark|postmarker|postmark-rails|wildbit\/postmark-php)$/, env: /^POSTMARK_\w+$/, dominios: /api\.postmarkapp\.com/, escribe: true },
  { id: 'mailgun', nombre: 'Mailgun', tipo: 'correo', paquetes: /^(mailgun\.js|mailgun-js)$/, env: /^MAILGUN_\w+$/, dominios: /api\.(eu\.)?mailgun\.net/, escribe: true },
  { id: 'brevo', nombre: 'Brevo', tipo: 'correo', paquetes: /^(@getbrevo\/brevo|sib-api-v3-sdk)$/, env: /^(BREVO|SENDINBLUE)_\w+$/, escribe: true },
  { id: 'loops', nombre: 'Loops', tipo: 'correo', paquetes: /^loops$/, env: /^LOOPS_\w+$/, escribe: true },
  { id: 'mailchimp', nombre: 'Mailchimp', tipo: 'correo', paquetes: /^(@mailchimp\/[\w-]+)$/, env: /^MAILCHIMP_\w+$/, conexion: 'mailchimp', escribe: true },
  { id: 'smtp', nombre: 'Correo SMTP', tipo: 'correo', paquetes: /^(nodemailer|django-anymail|flask-mail|flask-mailman|aiosmtplib|fastapi-mail|emails|github\.com\/wneessen\/go-mail|gopkg\.in\/gomail\.v2|github\.com\/jordan-wright\/email)$/, env: /^(SMTP_(?!FROM\b|SENDER\b)\w+|EMAIL_SERVER\w*|EMAIL_HOST(_\w+)?|MAIL_(HOST|MAILER|USERNAME|SERVER|PORT))$/, codigo: /\bsmtplib\.SMTP(?:_SSL)?\(|\bsmtp_options\s*=|\.send\([^)]*\bsmtp\s*=|\bsmtp\.SendMail\(|\bsmtp\.Dial\(|\bnodemailer\.createTransport\(|\bcreateTransport\(\s*\{[^}]*\bhost\b|delivery_method\s*=\s*:smtp|\bsmtp_settings\s*=|backends\.smtp\.EmailBackend|\bMAIL_MAILER\s*=\s*smtp|\bSMTP_HOST\b\s*:\s*\w/, llamadas: /\b(transporter|transport|mailer)\s*\.\s*sendMail\s*\(|send_mail\(|\.send\([^)]*smtp\s*=|smtplib\.SMTP\w*\(|smtp\.SendMail\(/, protocolo: 'smtp', escribe: true },
  // sms y mensajes
  { id: 'twilio', nombre: 'Twilio', tipo: 'sms', paquetes: /^(twilio|github\.com\/twilio\/twilio-go)$/, env: /^TWILIO_\w+$/, dominios: /api\.twilio\.com/, conexion: 'twilio', llamadas: /\.messages\s*\.\s*create\s*\(/, escribe: true },
  { id: 'vonage', nombre: 'Vonage', tipo: 'sms', paquetes: /^@vonage\/[\w-]+$/, env: /^(VONAGE|NEXMO)_\w+$/, escribe: true },
  { id: 'slack', nombre: 'Slack', tipo: 'tercero', paquetes: /^(@slack\/[\w-]+|slack-sdk|slack_sdk)$/, env: /^SLACK_\w+$/, dominios: /hooks\.slack\.com|slack\.com\/api/, conexion: 'slack', escribe: true },
  { id: 'discord', nombre: 'Discord', tipo: 'tercero', paquetes: /^(discord\.js|discord\.py|discord)$/, env: /^DISCORD_\w+$/, dominios: /discord(app)?\.com\/api/, conexion: 'discord', escribe: true },
  { id: 'telegram', nombre: 'Telegram', tipo: 'tercero', paquetes: /^(telegraf|grammy|node-telegram-bot-api|python-telegram-bot|aiogram)$/, env: /^TELEGRAM_\w+$/, dominios: /api\.telegram\.org/, logo: 'telegram', conexion: 'telegram', escribe: true },
  { id: 'whatsapp', nombre: 'WhatsApp Business', tipo: 'tercero', env: /^(WHATSAPP_\w+|WA_PHONE_NUMBER_ID)$/, dominios: /graph\.facebook\.com\/v[\d.]+\/\S*messages/, conexion: 'whatsapp-business', escribe: true },
  // IA
  { id: 'openai', nombre: 'OpenAI', tipo: 'ia', paquetes: /^(openai|@ai-sdk\/openai|@langchain\/openai|langchain-openai|github\.com\/sashabaranov\/go-openai)$/, env: /^OPENAI_\w+$/, dominios: /api\.openai\.com/, llamadas: /\b(openai|client|ai)\s*\.\s*(chat\.completions|completions|responses|embeddings|images|audio\.\w+)\s*\.\s*(create|generate)\s*\(/, escribe: false },
  { id: 'anthropic', nombre: 'Anthropic', tipo: 'ia', paquetes: /^(@anthropic-ai\/sdk|@ai-sdk\/anthropic|anthropic|@langchain\/anthropic|langchain-anthropic)$/, env: /^ANTHROPIC_\w+$/, dominios: /api\.anthropic\.com/, llamadas: /\b(anthropic|client)\s*\.\s*messages\s*\.\s*(create|stream)\s*\(/ },
  { id: 'openrouter', nombre: 'OpenRouter', tipo: 'ia', paquetes: /^@openrouter\/[\w-]+$/, env: /^OPENROUTER_\w+$/, dominios: /openrouter\.ai\/api/, logo: 'openrouter', conexion: 'openrouter' },
  { id: 'gemini', nombre: 'Google Gemini', tipo: 'ia', paquetes: /^(@google\/generative-ai|@google\/genai|@ai-sdk\/google|google-generativeai|google-genai|@langchain\/google-genai|langchain-google-genai|github\.com\/google\/generative-ai-go|google\.golang\.org\/genai)$/, env: /^(GEMINI_\w+|GOOGLE_GENERATIVE_AI_API_KEY|GOOGLE_AI_\w+)$/, dominios: /generativelanguage\.googleapis\.com/, codigo: /\bnew\s+(?:ChatGoogleGenerativeAI|GoogleGenerativeAI|GoogleGenAI)\(|\bgenai\.(?:configure|Client|GenerativeModel)\(/, conexion: 'google-ai-studio', llamadas: /\bnew\s+(?:ChatGoogleGenerativeAI|GoogleGenerativeAI|GoogleGenAI)\(|\.generateContent\(|\bgenai\.\w+\(/ },
  { id: 'groq', nombre: 'Groq', tipo: 'ia', paquetes: /^(groq-sdk|groq|@ai-sdk\/groq)$/, env: /^GROQ_\w+$/, dominios: /api\.groq\.com/, conexion: 'groq' },
  { id: 'mistral', nombre: 'Mistral', tipo: 'ia', paquetes: /^(@mistralai\/mistralai|mistralai|@ai-sdk\/mistral)$/, env: /^MISTRAL_\w+$/, dominios: /api\.mistral\.ai/, conexion: 'mistral' },
  { id: 'replicate', nombre: 'Replicate', tipo: 'ia', paquetes: /^replicate$/, env: /^REPLICATE_\w+$/, dominios: /api\.replicate\.com/ },
  { id: 'huggingface', nombre: 'Hugging Face', tipo: 'ia', paquetes: /^(@huggingface\/[\w-]+|huggingface-hub|transformers)$/, env: /^(HF_TOKEN|HUGGINGFACE\w*)$/, dominios: /api-inference\.huggingface\.co|router\.huggingface\.co/, logo: 'hugging-face', conexion: 'hugging-face' },
  { id: 'cohere', nombre: 'Cohere', tipo: 'ia', paquetes: /^(cohere-ai|cohere)$/, env: /^COHERE_\w+$/ },
  { id: 'elevenlabs', nombre: 'ElevenLabs', tipo: 'ia', paquetes: /^(elevenlabs|@elevenlabs\/[\w-]+)$/, env: /^ELEVEN_?LABS_\w+$/ },
  { id: 'pinecone', nombre: 'Pinecone', tipo: 'busqueda', capa: 'datos', paquetes: /^(@pinecone-database\/pinecone|pinecone-client|pinecone)$/, env: /^PINECONE_\w+$/ },
  // búsqueda
  { id: 'algolia', nombre: 'Algolia', tipo: 'busqueda', capa: 'datos', paquetes: /^(algoliasearch|@algolia\/[\w-]+|react-instantsearch)$/, env: /^(ALGOLIA_\w+|NEXT_PUBLIC_ALGOLIA_\w+)$/, dominios: /algolia\.net|algolianet\.com/ },
  { id: 'meilisearch', nombre: 'Meilisearch', tipo: 'busqueda', capa: 'datos', paquetes: /^(meilisearch|meilisearch-python)$/, env: /^MEILI\w*$/ },
  { id: 'typesense', nombre: 'Typesense', tipo: 'busqueda', capa: 'datos', paquetes: /^typesense$/, env: /^TYPESENSE_\w+$/ },
  { id: 'elasticsearch', nombre: 'Elasticsearch', tipo: 'busqueda', capa: 'datos', paquetes: /^(@elastic\/elasticsearch|elasticsearch|@opensearch-project\/opensearch|opensearch-py)$/, env: /^(ELASTIC\w*|OPENSEARCH\w*)$/ },
  // archivos (S3 va por aws.ts; los S3-compatibles por fetch firmado, en servicios.ts)
  { id: 'tigris', nombre: 'Tigris', tipo: 'archivos', capa: 'datos', paquetes: /^@tigrisdata\/[\w-]+$/, env: /^TIGRIS_\w+$/, dominios: /\b(?:fly\.)?storage\.tigris\.dev\b|\bt3\.storage\.dev\b/, escribe: true },
  { id: 'cloudinary', nombre: 'Cloudinary', tipo: 'archivos', capa: 'terceros', paquetes: /^(cloudinary|next-cloudinary|@cloudinary\/[\w-]+)$/, env: /^(CLOUDINARY_\w+|NEXT_PUBLIC_CLOUDINARY_\w+)$/, dominios: /api\.cloudinary\.com|res\.cloudinary\.com/, llamadas: /cloudinary\.(v2\.)?uploader\.\w+\(/, escribe: true },
  { id: 'uploadthing', nombre: 'UploadThing', tipo: 'archivos', capa: 'terceros', paquetes: /^(uploadthing|@uploadthing\/[\w-]+)$/, env: /^UPLOADTHING_\w+$/, escribe: true },
  { id: 'vercel-blob', nombre: 'Vercel Blob', tipo: 'archivos', capa: 'terceros', paquetes: /^@vercel\/blob$/, env: /^BLOB_READ_WRITE_TOKEN$/, logo: 'vercel', llamadas: /\b(put|del|list|head)\(\s*[^)]*\{\s*access/, escribe: true },
  { id: 'gcs', nombre: 'Google Cloud Storage', tipo: 'archivos', capa: 'terceros', paquetes: /^(@google-cloud\/storage|google-cloud-storage)$/, env: /^(GCS_\w+|GOOGLE_CLOUD_BUCKET\w*)$/, conexion: 'google-cloud', escribe: true },
  // mapas y otros
  { id: 'google-maps', nombre: 'Google Maps', tipo: 'mapas', paquetes: /^(@googlemaps\/[\w-]+|@react-google-maps\/api|@vis\.gl\/react-google-maps|googlemaps)$/, env: /^(GOOGLE_MAPS_\w+|NEXT_PUBLIC_GOOGLE_MAPS_\w+|VITE_GOOGLE_MAPS_\w+)$/, dominios: /maps\.googleapis\.com/, conexion: 'google-maps' },
  { id: 'mapbox', nombre: 'Mapbox', tipo: 'mapas', paquetes: /^(mapbox-gl|@mapbox\/[\w-]+|react-map-gl)$/, env: /^(MAPBOX_\w+|NEXT_PUBLIC_MAPBOX_\w+|VITE_MAPBOX_\w+)$/, dominios: /api\.mapbox\.com/ },
  { id: 'github-api', nombre: 'GitHub', tipo: 'tercero', paquetes: /^(@octokit\/[\w-]+|octokit|PyGithub)$/, env: /^GITHUB_(TOKEN|APP_\w+)$/, dominios: /api\.github\.com/, logo: 'github', protocolo: 'https' },
  { id: 'shopify', nombre: 'Shopify', tipo: 'tercero', paquetes: /^(@shopify\/[\w-]+|shopify-api-node)$/, env: /^SHOPIFY_\w+$/, conexion: 'shopify' },
  { id: 'notion', nombre: 'Notion', tipo: 'tercero', paquetes: /^@notionhq\/client$/, env: /^NOTION_\w+$/, dominios: /api\.notion\.com/, conexion: 'notion' },
  { id: 'airtable', nombre: 'Airtable', tipo: 'tercero', paquetes: /^airtable$/, env: /^AIRTABLE_\w+$/, dominios: /api\.airtable\.com/, conexion: 'airtable' },
  { id: 'google-sheets', nombre: 'Google Sheets', tipo: 'tercero', paquetes: /^(googleapis|google-spreadsheet|gspread)$/, env: /^(GOOGLE_SHEETS?_\w+|SPREADSHEET_ID)$/, dominios: /sheets\.googleapis\.com/, conexion: 'google-sheets' },
  { id: 'cal', nombre: 'Cal.com', tipo: 'tercero', paquetes: /^@calcom\/embed-react$/, env: /^CAL_\w+$/ },
  { id: 'liveblocks', nombre: 'Liveblocks', tipo: 'tiempo-real', capa: 'terceros', paquetes: /^@liveblocks\/[\w-]+$/, env: /^(LIVEBLOCKS_\w+|NEXT_PUBLIC_LIVEBLOCKS_\w+)$/ },
  { id: 'pusher', nombre: 'Pusher', tipo: 'tiempo-real', capa: 'terceros', paquetes: /^(pusher|pusher-js|pusher-http-python)$/, env: /^(PUSHER_\w+|NEXT_PUBLIC_PUSHER_\w+)$/, protocolo: 'websocket' },
  { id: 'ably', nombre: 'Ably', tipo: 'tiempo-real', capa: 'terceros', paquetes: /^ably$/, env: /^ABLY_\w+$/, protocolo: 'websocket' },
  // auth externa (los botones «Entrar con Google/GitHub» se detectan también por patrón en servicios.ts → oauth())
  { id: 'oauth-google', nombre: 'Google Sign-In', proveedor: 'google', servicio: 'Google OAuth 2.0', tipo: 'auth', paquetes: /^(passport-google-oauth20|passport-google-oauth2|passport-google-oauth|google-auth-library|@react-oauth\/google|remix-auth-google|@coji\/remix-auth-google|omniauth-google-oauth2|google-auth-oauthlib|laravel\/socialite-google)$/, env: /^(GOOGLE_CLIENT_(ID|SECRET)|GOOGLE_OAUTH_\w+|AUTH_GOOGLE_(ID|SECRET)|NUXT_OAUTH_GOOGLE_\w+|GOOGLE_REDIRECT_URI|GOOGLE_CALLBACK_URL)$/, dominios: /accounts\.google\.com\/o\/oauth2|oauth2\.googleapis\.com|www\.googleapis\.com\/oauth2/, protocolo: 'https' },
  { id: 'oauth-github', nombre: 'GitHub OAuth', proveedor: 'github', servicio: 'GitHub OAuth', tipo: 'auth', logo: 'github', paquetes: /^(passport-github2?|remix-auth-github|@octokit\/oauth-app|@octokit\/auth-oauth-(app|user)|omniauth-github)$/, env: /^(GITHUB_CLIENT_(ID|SECRET)|GITHUB_OAUTH_\w+|AUTH_GITHUB_(ID|SECRET)|NUXT_OAUTH_GITHUB_\w+|GITHUB_CALLBACK_URL)$/, dominios: /github\.com\/login\/oauth/, protocolo: 'https' },
  { id: 'clerk', nombre: 'Clerk', tipo: 'auth', paquetes: /^@clerk\/[\w-]+$/, env: /^(CLERK_\w+|NEXT_PUBLIC_CLERK_\w+)$/, dominios: /api\.clerk\.(com|dev)/ },
  { id: 'auth0', nombre: 'Auth0', tipo: 'auth', paquetes: /^(@auth0\/[\w-]+|auth0|auth0-python)$/, env: /^AUTH0_\w+$/, dominios: /\.auth0\.com/ },
  { id: 'kinde', nombre: 'Kinde', tipo: 'auth', paquetes: /^@kinde-oss\/[\w-]+$/, env: /^KINDE_\w+$/ },
  { id: 'workos', nombre: 'WorkOS', tipo: 'auth', paquetes: /^@workos-inc\/[\w-]+$/, env: /^WORKOS_\w+$/ },
  { id: 'stack-auth', nombre: 'Stack Auth', tipo: 'auth', paquetes: /^@stackframe\/[\w-]+$/, env: /^(STACK_\w+|NEXT_PUBLIC_STACK_\w+)$/ },
  // asincronía administrada
  { id: 'inngest', nombre: 'Inngest', tipo: 'cola', capa: 'terceros', paquetes: /^inngest$/, env: /^INNGEST_\w+$/, protocolo: 'cola', escribe: true },
  { id: 'trigger', nombre: 'Trigger.dev', tipo: 'cola', capa: 'terceros', paquetes: /^@trigger\.dev\/[\w-]+$/, env: /^TRIGGER_\w+$/, protocolo: 'cola', escribe: true },
  { id: 'qstash', nombre: 'Upstash QStash', tipo: 'cola', capa: 'terceros', paquetes: /^@upstash\/qstash$/, env: /^QSTASH_\w+$/, protocolo: 'cola', escribe: true },
  // observabilidad
  { id: 'sentry', nombre: 'Sentry', tipo: 'errores', capa: 'observabilidad', paquetes: /^(@sentry\/[\w-]+|sentry-sdk|sentry-ruby|sentry-rails|github\.com\/getsentry\/sentry-go|sentry\/sentry-laravel)$/, env: /^(SENTRY_\w+|NEXT_PUBLIC_SENTRY_\w+|VITE_SENTRY_\w+)$/, dominios: /ingest\.(\w+\.)?sentry\.io/, logo: 'sentry', escribe: true },
  { id: 'posthog', nombre: 'PostHog', tipo: 'analitica', capa: 'observabilidad', paquetes: /^(posthog-js|posthog-node|posthog)$/, env: /^(POSTHOG_\w+|NEXT_PUBLIC_POSTHOG_\w+|VITE_POSTHOG_\w+)$/, dominios: /(us|eu|app)\.(i\.)?posthog\.com/, escribe: true },
  { id: 'google-analytics', nombre: 'Google Analytics', tipo: 'analitica', capa: 'observabilidad', paquetes: /^(@next\/third-parties|react-ga4|vue-gtag)$/, env: /^(NEXT_PUBLIC_GA\w*|GA_MEASUREMENT_ID|VITE_GA\w*|GOOGLE_ANALYTICS\w*)$/, dominios: /googletagmanager\.com\/gtag|google-analytics\.com/, escribe: true },
  { id: 'plausible', nombre: 'Plausible', tipo: 'analitica', capa: 'observabilidad', paquetes: /^(next-plausible|plausible-tracker)$/, dominios: /plausible\.io\/js/, escribe: true },
  { id: 'vercel-analytics', nombre: 'Vercel Analytics', tipo: 'analitica', capa: 'observabilidad', paquetes: /^@vercel\/(analytics|speed-insights)$/, logo: 'vercel', escribe: true },
  { id: 'mixpanel', nombre: 'Mixpanel', tipo: 'analitica', capa: 'observabilidad', paquetes: /^(mixpanel|mixpanel-browser)$/, env: /^MIXPANEL_\w+$/, escribe: true },
  { id: 'segment', nombre: 'Segment', tipo: 'analitica', capa: 'observabilidad', paquetes: /^(@segment\/[\w-]+|analytics-node)$/, env: /^SEGMENT_\w+$/, escribe: true },
  { id: 'datadog', nombre: 'Datadog', tipo: 'metricas', capa: 'observabilidad', paquetes: /^(dd-trace|@datadog\/[\w-]+|ddtrace|datadog)$/, env: /^(DD_API_KEY|DD_\w+|DATADOG_\w+)$/, escribe: true },
  { id: 'newrelic', nombre: 'New Relic', tipo: 'metricas', capa: 'observabilidad', paquetes: /^(newrelic)$/, env: /^NEW_RELIC_\w+$/, escribe: true },
  { id: 'opentelemetry', nombre: 'OpenTelemetry', tipo: 'metricas', capa: 'observabilidad', paquetes: /^(@opentelemetry\/(sdk-node|api|sdk-trace-node)|@vercel\/otel|opentelemetry-sdk)$/, env: /^OTEL_\w+$/, escribe: true },
  { id: 'betterstack', nombre: 'Better Stack', tipo: 'logs', capa: 'observabilidad', paquetes: /^(@logtail\/[\w-]+|logtail-python)$/, env: /^(LOGTAIL_\w+|BETTERSTACK_\w+)$/, escribe: true },
  { id: 'axiom', nombre: 'Axiom', tipo: 'logs', capa: 'observabilidad', paquetes: /^(@axiomhq\/[\w-]+|next-axiom)$/, env: /^AXIOM_\w+$/, escribe: true },
  { id: 'logrocket', nombre: 'LogRocket', tipo: 'errores', capa: 'observabilidad', paquetes: /^logrocket$/, escribe: true },
  { id: 'prometheus', nombre: 'Prometheus', tipo: 'metricas', capa: 'observabilidad', paquetes: /^(prom-client|prometheus-client|prometheus_client|github\.com\/prometheus\/client_golang)$/ },
]

/** Hostnames de plataformas y nubes que delatan servicios configurados fuera del repo. */
export interface DefHost {
  re: RegExp; proveedor: string; nombre: string; servicio: string; tipo: TipoComponente; capa: Capa; aws?: string
  /** motor de la base: solo se junta con una base ya detectada del mismo motor (Firebase nunca es Postgres) */
  motor?: 'postgres' | 'mysql' | 'sqlite' | 'mongo' | 'firebase' | 'firestore'
}
export const HOSTS: DefHost[] = [
  { re: /\b[\w-]+\.(?:[\w-]+\.)?rds\.amazonaws\.com\b/, proveedor: 'aws', nombre: 'Amazon RDS', servicio: 'Amazon RDS', tipo: 'base', capa: 'datos', aws: 'rds' },
  { re: /\b[\w-]+\.execute-api\.[\w-]+\.amazonaws\.com\b/, proveedor: 'aws', nombre: 'API Gateway', servicio: 'Amazon API Gateway', tipo: 'proxy', capa: 'borde', aws: 'apigateway' },
  { re: /\b[\w-]+\.lambda-url\.[\w-]+\.on\.aws\b/, proveedor: 'aws', nombre: 'Lambda', servicio: 'AWS Lambda', tipo: 'funcion', capa: 'servidor', aws: 'lambda' },
  { re: /\b[\w-]+\.cloudfront\.net\b/, proveedor: 'aws', nombre: 'CloudFront', servicio: 'Amazon CloudFront', tipo: 'cdn', capa: 'borde', aws: 'cloudfront' },
  { re: /\b[\w-]+\.amplifyapp\.com\b/, proveedor: 'aws', nombre: 'Amplify Hosting', servicio: 'AWS Amplify', tipo: 'cdn', capa: 'borde' },
  { re: /\b[\w.-]+\.s3[.-](?:[\w-]+\.)?amazonaws\.com\b|\bs3[.-][\w-]+\.amazonaws\.com\/[\w.-]+/, proveedor: 'aws', nombre: 'S3', servicio: 'Amazon S3', tipo: 'archivos', capa: 'datos', aws: 's3' },
  { re: /\bsqs\.[\w-]+\.amazonaws\.com\/\d+\/[\w-]+/, proveedor: 'aws', nombre: 'SQS', servicio: 'Amazon SQS', tipo: 'cola', capa: 'datos', aws: 'sqs' },
  { re: /\b[\w-]+\.cache\.amazonaws\.com\b/, proveedor: 'aws', nombre: 'ElastiCache', servicio: 'Amazon ElastiCache', tipo: 'cache', capa: 'datos', aws: 'elasticache' },
  { re: /\bcognito-idp\.[\w-]+\.amazonaws\.com\b|\b[\w-]+\.auth\.[\w-]+\.amazoncognito\.com\b/, proveedor: 'aws', nombre: 'Cognito', servicio: 'Amazon Cognito', tipo: 'auth', capa: 'terceros', aws: 'cognito' },
  { re: /\b[\w-]+\.supabase\.co\b/, proveedor: 'supabase', nombre: 'Supabase', servicio: 'Supabase', tipo: 'base', capa: 'datos', motor: 'postgres' },
  { re: /\b[\w-]+\.vercel\.app\b/, proveedor: 'vercel', nombre: 'Vercel', servicio: 'Vercel', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.up\.railway\.app\b|\b[\w-]+\.railway\.internal\b/, proveedor: 'railway', nombre: 'Railway', servicio: 'Railway', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.onrender\.com\b/, proveedor: 'render', nombre: 'Render', servicio: 'Render', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.netlify\.app\b/, proveedor: 'netlify', nombre: 'Netlify', servicio: 'Netlify', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.fly\.dev\b/, proveedor: 'fly', nombre: 'Fly.io', servicio: 'Fly.io', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.herokuapp\.com\b/, proveedor: 'heroku', nombre: 'Heroku', servicio: 'Heroku', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.workers\.dev\b/, proveedor: 'cloudflare', nombre: 'Cloudflare Workers', servicio: 'Workers', tipo: 'funcion', capa: 'servidor' },
  { re: /\b[\w-]+\.pages\.dev\b/, proveedor: 'cloudflare', nombre: 'Cloudflare Pages', servicio: 'Pages', tipo: 'cdn', capa: 'borde' },
  { re: /\b[\w-]+\.r2\.cloudflarestorage\.com\b|\bpub-[\w]+\.r2\.dev\b/, proveedor: 'cloudflare', nombre: 'Cloudflare R2', servicio: 'R2', tipo: 'archivos', capa: 'datos' },
  { re: /\b[\w-]+\.firebaseio\.com\b|\b[\w-]+\.firebasedatabase\.app\b/, proveedor: 'firebase', nombre: 'Firebase Realtime Database', servicio: 'Firebase Realtime Database', tipo: 'base', capa: 'datos', motor: 'firebase' },
  { re: /\bfirestore\.googleapis\.com\b/, proveedor: 'firebase', nombre: 'Cloud Firestore', servicio: 'Cloud Firestore', tipo: 'base', capa: 'datos', motor: 'firestore' },
  { re: /\b(?:fly\.)?storage\.tigris\.dev\b|\bt3\.storage\.dev\b/, proveedor: 'tigris', nombre: 'Tigris', servicio: 'Tigris (S3-compatible)', tipo: 'archivos', capa: 'datos' },
  { re: /\b[\w-]+\.neon\.tech\b/, proveedor: 'neon', nombre: 'Neon', servicio: 'Neon Postgres', tipo: 'base', capa: 'datos', motor: 'postgres' },
  { re: /\b[\w-]+\.upstash\.io\b/, proveedor: 'upstash', nombre: 'Upstash', servicio: 'Upstash Redis', tipo: 'cache', capa: 'datos' },
  { re: /\b[\w-]+\.mongodb\.net\b/, proveedor: 'mongodb', nombre: 'MongoDB Atlas', servicio: 'MongoDB Atlas', tipo: 'base', capa: 'datos', motor: 'mongo' },
  { re: /\b[\w-]+\.(?:psdb\.cloud|connect\.psdb\.cloud)\b/, proveedor: 'planetscale', nombre: 'PlanetScale', servicio: 'PlanetScale', tipo: 'base', capa: 'datos', motor: 'mysql' },
  { re: /\b[\w-]+\.turso\.io\b/, proveedor: 'turso', nombre: 'Turso', servicio: 'Turso', tipo: 'base', capa: 'datos', motor: 'sqlite' },
  { re: /\b[\w-]+\.run\.app\b/, proveedor: 'gcp', nombre: 'Cloud Run', servicio: 'Cloud Run', tipo: 'web', capa: 'servidor' },
  { re: /\b[\w-]+\.azurewebsites\.net\b/, proveedor: 'azure', nombre: 'Azure App Service', servicio: 'App Service', tipo: 'web', capa: 'servidor' },
]

/** Logos con permiso (data/infra/logos/logos.yml «con_logo»). Los demás van con ícono neutro. */
export const CON_LOGO = new Set(['supabase', 'neon', 'render', 'netlify', 'stripe', 'sentry', 'github', 'resend', 'vercel', 'railway', 'telegram', 'openrouter', 'hugging-face', 'opencode'])
const LOGOS = join(PUZEL_ROOT, 'data', 'infra', 'logos')
/** Archivos del logo oficial (claro = para fondo claro; oscuro = logo blanco para fondo oscuro), o null. */
export function logo(id: string | undefined): { claro: string; oscuro: string } | null {
  if (!id || !CON_LOGO.has(id)) return null
  return { claro: `${id}.svg`, oscuro: existsSync(join(LOGOS, `${id}-oscuro.svg`)) ? `${id}-oscuro.svg` : `${id}.svg` }
}
