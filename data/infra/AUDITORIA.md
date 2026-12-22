# Auditoría de los arquetipos de infraestructura

Generada el 2026-12-16 con `pnpm --filter @puzel/catalog exec tsx src/infra-audit.ts`. Sin red: usa la configuración ya leída de cada repo.

## Resumen

- Apps del catálogo: 11605. Con hosting detectado y web/servidor: **3335**, en **143 arquetipos**.
- Fundidas con un grupo parecido (mismo hosting y familia): 916. Sin arquetipo: 0 (toda app con infra real entra en alguno; un hosting sin grupos grandes forma el suyo).
- Con hosting pero que no son web ni servidor (CLI, escritorio, móvil), fuera de los arquetipos: 117. Siguen en el catálogo.
- Repos solo de infraestructura (charts de Helm, providers de Terraform, GitOps, recetas de compose), fuera de los arquetipos: 41.
- Ninguna app se borra del catálogo: las reglas solo deciden qué cuenta como infraestructura de la app.

## Reglas de ruido (cuántas apps tocó cada una)

| Regla | Apps | Ejemplos |
|---|---|---|
| variables de .env.example en un bloque «opcional» | 756 | huginn/huginn (.env.example: AGENT_PROXY en un bloque opcional); OpenByteInc/QuantDinger (.env.example: FRONTEND_HOST en un bloque opcional); LycheeOrg/Lychee (.env.example: REQUIRE_CONTENT_TYPE_ENABLED en un bloque opcional) |
| docker-compose que no publica la app (solo dependencias de desarrollo o matriz de pruebas) | 128 | laradock/laradock (docker-compose.yml: solo dependencias de desarrollo); zed-industries/zed (compose.yml: solo dependencias de desarrollo); coollabsio/coolify (docker-compose.yml: solo dependencias de desarrollo) |
| app que admite varias bases: se cuenta solo la que nombra su URL de conexión (o la del compose) | 48 | NodeBB/NodeBB (admite varias bases; se queda postgres); bagisto/bagisto (admite varias bases; se queda mysql); directus/directus (admite varias bases; se queda postgres) |
| netlify.toml que publica la documentación o el sitio | 14 | changesets/changesets (netlify.toml publica la documentación o el sitio); hairyhenderson/gomplate (netlify.toml publica la documentación o el sitio); blakeblackshear/frigate (netlify.toml publica la documentación o el sitio) |
| vercel.json que publica la documentación o el sitio | 11 | Downvid/downvid (vercel.json publica la documentación o el sitio); Rikinshah787/dotpals (vercel.json publica la documentación o el sitio); needsbuilder/easyclaw (vercel.json publica la documentación o el sitio) |
| Procfile de desarrollo (foreman/overmind), no Heroku | 9 | zed-industries/zed (Procfile de desarrollo (foreman/overmind)); FuzzyGrim/Yamtrack (Procfile de desarrollo (foreman/overmind)); ddyy/minshop (Procfile de desarrollo (foreman/overmind)) |

## Antes y después

- Arquetipos: 123 → 143.
- Apps agrupadas: 3618 → 3335 (283 salieron de los arquetipos; 427 cambiaron de arquetipo).

## Casos revisados a mano

| Repo | Arquetipo ahora |
|---|---|
| zed-industries/zed | — (sin arquetipo) |
| blakeblackshear/frigate | vps|python| |
| beekeeper-studio/beekeeper-studio | — (sin arquetipo) |
| slidevjs/slidev | — (sin arquetipo) |
| SkBlaz/py3plex | — (sin arquetipo) |
| birobirobiro/awesome-shadcn-ui | cloudflare|nextjs| |
| outline/outline | vps|js-static|svc:postgres |
| coollabsio/coolify | — (sin arquetipo) |
| bagisto/bagisto | vps|php|svc:mysql+svc:realtime+svc:redis+svc:s3 |

## Límites conocidos (revisión a mano del 15-dic-2026)

- Librerías y herramientas que publican su **demo o documentación** con el mismo archivo que usaría una app (p. ej. Lighthouse, Plate y Payload en Vercel/Cloudflare): sin leer su código no se distinguen de una app publicada. Pesan poco: el arquetipo se compara como grupo.
- Plantillas que usan Docker solo para verse en local pero construyen una imagen (p. ej. al-folio): cuentan como «en un VPS».
- Una app que lee una variable opcional en su código (p. ej. el Redis de Upstash de un backend que nunca lo activó) cuenta como que usa ese servicio.
- Los `.env.example` sin comentarios no permiten saber qué es opcional: todo lo declarado cuenta (solo en el catálogo; en tu proyecto, Puzel verifica el código).

## Muestra fija al azar (40 apps) para revisar a mano

| Repo | Arquetipo | Evidencia |
|---|---|---|
| Adamant-im/ETH-transactions-storage | vps|python|svc:postgres | host:vps ← archivos de docker en la raíz; svc:postgres ← docker-compose.yml: imagen postgres:14 |
| restarone/violet_rails | vps|ruby|svc:postgres+svc:redis+svc:worker | host:heroku ← archivos de heroku en la raíz; host:vps ← archivos de docker en la raíz; svc:worker ← Procfile: worker; svc:redis ← docker-compose.yml: imagen redis:4.0-alpine; svc:postgres ← docker-compose.yml: imagen pos |
| ruixenui/ruixen.com | vps|nextjs|svc:worker | host:vps ← archivos de docker en la raíz; svc:worker ← docker-compose.yml: 2 servicios propios; svc:observability ← dependencia posthog-js |
| sharu725/online-cv | vps|node-api| | host:vps ← archivos de docker en la raíz |
| ulsklyc/yuvomi | vps|node-api| | host:vps ← archivos de docker en la raíz; svc:cron ← dependencia node-cron; svc:email ← dependencia nodemailer |
| Teycir/Timeseal | cloudflare|node-api|cf:d1 | host:cloudflare ← archivos de cloudflare en la raíz; cf:d1 ← wrangler.jsonc: d1_databases; cf:static ← wrangler.jsonc: estáticos |
| passwordcockpit/passwordcockpit | vps|otro|svc:mysql | host:vps ← archivos de docker en la raíz; svc:mysql ← docker-compose.yml: imagen mariadb:10 |
| hoangtien2k3/shopapp-backend | vps|node-api|svc:mysql+svc:redis | host:vps ← Dockerfile en la raíz (el compose solo levanta dependencias); svc:mysql ← docker-compose.yml: imagen mysql:${mysql_tag}; svc:redis ← docker-compose.yml: imagen redis:${redis_tag} |
| saisilinus/node-express-mongoose-typescript-boilerplate | vps|node-api|svc:mongodb | host:vps ← archivos de docker en la raíz; svc:email ← .env.example: SMTP_HOST; svc:mongodb ← docker-compose.yml: imagen mongo:4.2.1-bionic |
| xinity-ai/xinity-ai | vps|node-api|svc:postgres+svc:redis+svc:s3 | host:vps ← archivos de docker en la raíz; svc:redis ← compose.yaml: imagen redis:7-alpine; svc:postgres ← compose.yaml: imagen postgres:17.4-alpine; svc:s3 ← compose.yaml: imagen chrislusf/seaweedfs:3.75 |
| convex/convex-saas | netlify|js-static| | host:netlify ← archivos de netlify en la raíz; svc:auth ← dependencia @auth/core; svc:email ← dependencia resend; svc:payments ← dependencia stripe |
| kittendevv/Invio | vps|node-api| | host:vps ← archivos de docker en la raíz |
| vue-zone/vue3-vant-mobile | netlify|js-static| | host:netlify ← archivos de netlify en la raíz |
| Hainrixz/auto-crm | vps|nextjs|svc:sqlite | host:vps ← archivos de docker en la raíz; svc:ai ← dependencia @anthropic-ai/sdk; svc:sqlite ← dependencia better-sqlite3 |
| keenthemes/reui | vercel|nextjs| | host:vercel ← archivos de vercel en la raíz |
| tabler/tabler | vps|js-static| | host:vps ← archivos de docker en la raíz |
| kirklin/boot-vue | netlify|js-static| | host:netlify ← archivos de netlify en la raíz |
| giienew/9router-pro | vps|nextjs| | host:vps ← archivos de docker en la raíz |
| nojusmorkunas/conatus | vps|nextjs|svc:postgres+svc:s3 | host:vps ← archivos de docker en la raíz; svc:postgres ← .env.example: DATABASE_URL; svc:auth ← .env.example: AUTH_SECRET; svc:s3 ← dependencia minio; svc:email ← dependencia nodemailer |
| llm-ring/lmring | vps|nextjs|svc:postgres+svc:s3 | svc:supabase ← carpeta supabase/ o dependencia @supabase; host:vps ← archivos de docker en la raíz; svc:auth ← .env.example: BETTER_AUTH_SECRET; svc:postgres ← .env.example: DATABASE_URL; svc:observability ← .env.example |
| julianpoy/RecipeSage | vps|node-api|svc:postgres+svc:redis+svc:worker | host:vps ← archivos de docker en la raíz; svc:postgres ← docker-compose.yml: imagen postgres:16.1; svc:redis ← docker-compose.yml: imagen valkey/valkey; svc:worker ← docker-compose.yml: 4 servicios propios; svc:payments  |
| jonathaneoliver/infinite-streaming | vps|go|svc:worker | host:vps ← archivos de docker en la raíz; svc:clickhouse ← docker-compose.yml: imagen clickhouse/clickhouse-server:24.8-alpine; svc:observability ← docker-compose.yml: imagen grafana/grafana-oss:11.3.0; svc:worker ← dock |
| MertJSX/folderhost | vps|go|svc:worker | host:vps ← archivos de docker en la raíz; svc:worker ← docker-compose.yml: 2 servicios propios |
| arquillian/arquillian-cube | k8s|jvm| | host:k8s ← archivos de kubernetes en la raíz |
| PixelPaw-Labs/codex-trace | vps|rust| | host:vps ← archivos de docker en la raíz |
| list-jonas/shadcn-ui-animated-tabs | vercel|nextjs| | host:vercel ← archivos de vercel en la raíz |
| Totonyus/ydl_api_ng | vps|python|svc:redis | host:vps ← archivos de docker en la raíz; svc:redis ← docker-compose.yml: imagen redis |
| MoeShinX/relay-panel | vps|rust|svc:postgres+svc:worker | host:vps ← archivos de docker en la raíz; svc:postgres ← docker-compose.yaml: imagen postgres:16-alpine; svc:worker ← docker-compose.yaml: 2 servicios propios |
| agustinusnathaniel/nextarter-chakra | vercel|nextjs| | host:cloudflare ← archivos de cloudflare en la raíz; host:vercel ← archivos de vercel en la raíz; host:netlify ← archivos de netlify en la raíz |
| Hesper-Labs/owly | vps|nextjs|svc:postgres | host:vps ← archivos de docker en la raíz; host:k8s ← archivos de kubernetes en la raíz; svc:postgres ← .env.example: DATABASE_URL; svc:ai ← .env.example: OPENAI_API_KEY; svc:email ← dependencia nodemailer |
| graphcommerce-org/graphcommerce | vercel|nextjs| | host:vercel ← archivos de vercel en la raíz |
| cosZone/astro-koharu | vercel|js-static| | host:vercel ← archivos de vercel en la raíz |
| pastelsky/prettyfish | cloudflare|js-static| | host:cloudflare ← archivos de cloudflare en la raíz; cf:durable-objects ← wrangler.jsonc: durable_objects; cf:static ← wrangler.jsonc: estáticos; svc:observability ← dependencia posthog-js |
| open-nvr/open-nvr | vps|python|svc:postgres | host:vps ← archivos de docker en la raíz; svc:postgres ← docker-compose.yml: imagen postgres:15-alpine; svc:queue ← docker-compose.yml: imagen nats:2-alpine |
| trylonai/gateway | vps|python| | host:vps ← archivos de docker en la raíz |
| cheapsteak/npmcharts.com | vercel|node-api| | host:vercel ← archivos de vercel en la raíz; host:netlify ← archivos de netlify en la raíz |
| deeplethe/utopia | vps|rust|svc:postgres | host:vps ← archivos de docker en la raíz; svc:postgres ← docker-compose.yml: imagen ${utopia_db_image:-pgvector/pgvector:pg16} |
| Leantime/leantime | k8s|otro| | host:k8s ← archivos de kubernetes en la raíz |
| danything/denpa | vps|otro|svc:worker | host:vps ← archivos de docker en la raíz; host:k8s ← archivos de kubernetes en la raíz; svc:worker ← compose.yml: 5 servicios propios |
| victorcodess/nexus-ui | vercel|nextjs|svc:redis | host:vercel ← archivos de vercel en la raíz; svc:ai ← dependencia @ai-sdk/openai; svc:redis ← dependencia @upstash/redis |
