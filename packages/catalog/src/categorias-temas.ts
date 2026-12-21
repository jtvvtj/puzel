/**
 * Categorías «de siempre» (tienda, blog, panel, chat…) decididas por los TEMAS (topics) que el autor le puso a su repo
 * en GitHub y por las etiquetas de awesome-selfhosted, nunca por palabras sueltas de la descripción.
 * Antes se buscaban palabras en la descripción («log» cazaba «blog», «image» cazaba cualquier cosa) y el acierto medido
 * a mano andaba entre 30 % y 80 %. Sin red ni disco: lo usan stack.ts, scripts/reclasificar.ts y las pruebas.
 */
import type { Regla } from './categorias-ia'

export const tieneTema = (topics: readonly string[], regla: Regla) => topics.some((x) => regla.some((r) => (typeof r === 'string' ? r === x : r.test(x))))

/** Temas de cada categoría (exactos o con patrón). */
export const TEMAS: Record<string, Regla> = {
  saas: ['saas-boilerplate', 'saas-starter', 'saas-starter-kit', 'saas-kit', 'saas-template', 'saas-boilerplates', 'nextjs-saas', 'multi-tenant', 'multi-tenancy', 'multitenancy', 'multitenant', 'stripe-subscriptions', 'subscription-billing', 'saas-application', 'b2b-saas', 'tenancy'],
  dashboard: ['dashboard', 'admin-dashboard', 'admin-panel', 'admin-template', 'admin', 'dashboard-template', 'admin-dashboard-template', 'backoffice', 'back-office', 'admin-ui', 'personal-dashboard', 'analytics-dashboard', 'monitoring-dashboard', 'startpage', 'homelab-dashboard', 'react-admin', 'vue-admin', 'admin-system', 'nextjs-dashboard', 'nextjs-admin', 'dashboard-ui'],
  landing: ['landing-page', 'landing-page-template', 'landing', 'landingpage', 'portfolio', 'portfolio-website', 'portfolio-template', 'personal-website', 'developer-portfolio', 'marketing-website', 'website-template', 'resume-website', 'personal-site', 'link-in-bio', 'linktree-alternative', 'portfolio-site', 'personal-portfolio', 'free-portfolio-template', 'landing-template'],
  ecommerce: ['ecommerce', 'e-commerce', 'ecommerce-platform', 'shop', 'shopping-cart', 'storefront', 'online-store', 'headless-commerce', 'commerce', 'woocommerce', 'shopify', 'magento', 'magento2', 'medusa', 'medusajs', 'saleor', 'bagisto', 'ecommerce-store', 'ecommerce-website', 'ecommerce-application', 'ecommerce-framework', 'cart', 'checkout', 'ecommerce-api', 'online-shop', 'webshop', 'prestashop', 'opencart', 'sylius', 'solidus', 'spree', 'shopping', 'store'],
  'blog-cms': ['blog', 'cms', 'headless-cms', 'blog-engine', 'blog-theme', 'blog-template', 'content-management', 'content-management-system', 'static-site-generator', 'blogging', 'blogging-platform', 'ghost', 'wordpress', 'hugo-theme', 'jekyll-theme', 'hexo-theme', 'astro-blog', 'nextjs-blog', 'publishing', 'blog-platform', 'cms-framework', 'payload-cms', 'payloadcms', 'strapi', 'directus', 'news', 'magazine', 'newsletter-platform'],
  docs: ['documentation', 'docs', 'documentation-generator', 'documentation-site', 'documentation-tool', 'docs-site', 'wiki', 'knowledge-base', 'knowledge-management', 'note-taking', 'notes', 'notes-app', 'note-taking-app', 'markdown-editor', 'pkm', 'second-brain', 'zettelkasten', 'personal-knowledge-management', 'outliner', 'document-management', 'notebook', 'note', 'wiki-engine', 'docusaurus', 'vitepress', 'mkdocs', 'notion-alternative', 'obsidian-alternative', 'evernote-alternative'],
  chat: ['chat', 'chat-application', 'chat-app', 'messenger', 'instant-messaging', 'team-chat', 'slack-alternative', 'discord-alternative', 'matrix', 'matrix-org', 'xmpp', 'irc', 'irc-client', 'video-chat', 'voice-chat', 'video-conferencing', 'chatbot', 'chat-ui', 'ai-chat', 'livechat', 'live-chat', 'chat-client', 'chat-server', 'chatroom', 'group-chat', 'chat-system', 'chatgpt-ui', 'llm-ui', 'ollama-gui', 'ollama-client'],
  social: ['social-network', 'social-media', 'social-networking', 'fediverse', 'activitypub', 'mastodon', 'microblog', 'microblogging', 'forum', 'forum-software', 'community', 'community-platform', 'lemmy', 'reddit-alternative', 'twitter-alternative', 'bluesky', 'nostr', 'comments', 'comment-system', 'commenting-system', 'bbs', 'pixelfed', 'misskey', 'decentralized-social', 'atproto', 'discourse', 'reddit', 'twitter-client', 'mastodon-client'],
  productivity: ['productivity', 'todo', 'todo-app', 'todolist', 'todo-list', 'to-do', 'task-manager', 'task-management', 'tasks', 'kanban', 'kanban-board', 'project-management', 'calendar', 'scheduling', 'time-tracking', 'timetracker', 'time-tracker', 'habit-tracker', 'habit-tracking', 'habits', 'pomodoro', 'gtd', 'booking', 'appointment-scheduling', 'planner', 'agenda', 'trello-alternative', 'jira-alternative', 'notion-alternative', 'caldav', 'reminders', 'scrum', 'agile', 'issue-tracker'],
  analytics: ['analytics', 'web-analytics', 'product-analytics', 'google-analytics-alternative', 'google-analytics', 'metrics', 'monitoring', 'observability', 'uptime-monitoring', 'uptime', 'uptime-monitor', 'status-page', 'statuspage', 'log-analysis', 'log-management', 'logging', 'logs', 'apm', 'error-tracking', 'statistics', 'network-monitoring', 'server-monitoring', 'system-monitoring', 'prometheus', 'grafana', 'telemetry', 'privacy-analytics', 'self-hosted-analytics', 'website-analytics', 'tracking', 'stats', 'speedtest', 'performance-monitoring', 'infrastructure-monitoring', 'docker-monitoring', 'llm-observability'],
  devtools: ['developer-tools', 'devtools', 'dev-tools', 'developer-tool', 'api-client', 'api-testing', 'http-client', 'git', 'git-client', 'git-gui', 'code-editor', 'ide', 'text-editor', 'debugging', 'debugger', 'testing-tools', 'ci-cd', 'cicd', 'continuous-integration', 'devops-tools', 'low-code', 'no-code', 'lowcode', 'nocode', 'internal-tools', 'code-review', 'database-gui', 'database-client', 'database-management', 'sql-client', 'coding-agent', 'coding-agents', 'ai-coding', 'ai-coding-agent', 'lsp', 'linter', 'formatter', 'postman-alternative', 'mock-server', 'developer-productivity', 'terminal-emulator', 'build-tool', 'task-runner', 'package-manager', 'version-control', 'gitops', 'code-search', 'regex', 'json-viewer', 'vscode-extension', 'neovim', 'vim', 'emacs', 'repl', 'profiler', 'claude-code', 'agentic-coding', 'vibe-coding', 'cli-tool', 'devops', 'feature-flags', 'feature-toggles', 'api-gateway', 'api-management'],
  media: ['photo', 'photos', 'photography', 'photo-gallery', 'gallery', 'image-gallery', 'photo-management', 'video', 'videos', 'video-player', 'video-editor', 'video-editing', 'video-streaming', 'music', 'music-player', 'music-streaming', 'audio', 'audio-player', 'podcast', 'podcasts', 'media-server', 'streaming-server', 'jellyfin', 'plex', 'emby', 'image-editor', 'image-processing', 'ffmpeg', 'youtube-downloader', 'yt-dlp', 'manga', 'manga-reader', 'comics', 'screen-recording', 'screen-recorder', 'live-streaming', 'iptv', 'subsonic', 'navidrome', 'image-hosting', 'screenshot', 'radio', 'spotify', 'youtube', 'webtoon', 'image-viewer', 'audio-processing', 'mp3', 'flac', 'lyrics', 'movies', 'tv-shows', 'sonarr', 'radarr', 'lidarr', 'immich', 'photoprism', 'media', 'media-player', 'media-center', 'video-downloader', 'audiobooks', 'image-compression', 'image-converter', 'image-upload', 'ocr'],
  files: ['file-sharing', 'file-manager', 'file-storage', 'cloud-storage', 'file-sync', 'file-synchronization', 'backup', 'backups', 'backup-tool', 'nextcloud', 'webdav', 'sftp', 'ftp', 'file-upload', 'file-transfer', 'file-hosting', 'file-server', 'dropbox-alternative', 'google-drive', 'airdrop', 'airdrop-alternative', 'p2p-file-sharing', 'object-storage', 'nas', 'filesharing', 'pastebin', 'file-browser', 'filemanager', 'syncthing', 'rclone', 'disaster-recovery', 'snapshot', 'sharex'],
  finance: ['finance', 'personal-finance', 'budgeting', 'budget', 'expense-tracker', 'expenses', 'expense-manager', 'accounting', 'invoicing', 'invoice', 'invoices', 'payments', 'payment', 'payment-gateway', 'payment-processing', 'banking', 'fintech', 'stocks', 'stock-market', 'portfolio-tracker', 'wealth-management', 'billing', 'bookkeeping', 'money', 'money-manager', 'financial', 'financial-analysis', 'investment', 'investing', 'net-worth', 'budget-app', 'finance-tracker', 'subscription-tracker', 'tax', 'taxes', 'double-entry', 'ledger', 'plain-text-accounting'],
  auth: ['authentication', 'auth', 'oauth', 'oauth2', 'oidc', 'openid-connect', 'openid', 'sso', 'single-sign-on', 'identity', 'identity-provider', 'iam', 'passkey', 'passkeys', 'webauthn', 'password-manager', '2fa', 'mfa', 'totp', 'better-auth', 'next-auth', 'nextauth', 'authjs', 'auth0', 'clerk', 'keycloak', 'saml', 'ldap', 'login', 'authorization', 'user-management', 'authentication-server', 'identity-management', 'credentials', 'secrets-management', 'password', 'passwordless', 'magic-link', 'lucia-auth', 'supabase-auth', 'firebase-auth'],
  design: ['design', 'design-tool', 'design-tools', 'whiteboard', 'diagram', 'diagrams', 'diagramming', 'drawing', 'figma', 'figma-alternative', 'excalidraw', 'tldraw', 'wireframe', 'wireframing', 'prototyping', 'ui-design', 'graphic-design', 'vector-graphics', 'svg-editor', 'design-system', 'design-systems', 'mockup', 'mockups', 'pixel-art', 'paint', 'drawing-app', 'infinite-canvas', 'mind-map', 'mindmap', 'flowchart', 'uml', 'erd', 'page-builder', 'website-builder', 'visual-builder', 'design-tokens', 'icons', 'icon-set', 'color-palette', 'logo', 'canva-alternative', 'photoshop-alternative', 'illustration'],
  forms: ['forms', 'form', 'form-builder', 'survey', 'surveys', 'feedback', 'questionnaire', 'typeform-alternative', 'google-forms-alternative', 'polls', 'poll', 'contact-form', 'form-generator', 'form-validation', 'form-library', 'survey-tool', 'feedback-tool', 'user-feedback', 'customer-feedback', 'testimonials', 'bug-report', 'feature-request', 'voting'],
  email: ['email', 'e-mail', 'email-client', 'mail', 'mail-server', 'smtp', 'smtp-server', 'imap', 'imap-server', 'newsletter', 'newsletters', 'email-marketing', 'webmail', 'mailing-list', 'email-templates', 'email-template', 'transactional-email', 'pop3', 'mta', 'mail-client', 'email-server', 'email-sender', 'mailer', 'email-newsletter', 'mailchimp-alternative', 'email-alias', 'temporary-email', 'disposable-email', 'gmail', 'outlook', 'thunderbird', 'marketing-automation'],
  'crm-erp': ['crm', 'erp', 'helpdesk', 'help-desk', 'customer-support', 'ticketing', 'ticketing-system', 'ticket-system', 'hr', 'hrm', 'hrms', 'hris', 'human-resources', 'inventory-management', 'inventory', 'warehouse-management', 'customer-service', 'support-tickets', 'pos', 'point-of-sale', 'invoicing', 'payroll', 'crm-platform', 'personal-crm', 'erp-system', 'customer-portal', 'applicant-tracking-system', 'ats', 'zendesk-alternative', 'business-management', 'small-business', 'manufacturing', 'mrp'],
  education: ['education', 'lms', 'learning-management-system', 'e-learning', 'elearning', 'edtech', 'courses', 'course', 'online-courses', 'quiz', 'quiz-app', 'quizzes', 'flashcards', 'language-learning', 'anki', 'education-platform', 'teaching', 'students', 'school', 'learning-platform', 'moodle', 'spaced-repetition', 'exam', 'classroom', 'online-learning', 'educational', 'study', 'tutoring', 'vocabulary', 'learn-to-code', 'coding-education', 'interactive-learning', 'skills-course'],
  health: ['health', 'healthcare', 'fitness', 'medical', 'ehr', 'emr', 'workout', 'workouts', 'nutrition', 'calorie-counter', 'calorie-tracker', 'health-data', 'mental-health', 'sleep', 'sleep-tracker', 'fitness-tracker', 'fitness-app', 'gym', 'hospital', 'clinic', 'quantified-self', 'fhir', 'telemedicine', 'meditation', 'wellness', 'diet', 'period-tracker', 'running', 'strava', 'garmin', 'health-connect', 'apple-health', 'healthkit', 'medication', 'medicine', 'medical-records', 'health-records', 'dental', 'exercise', 'weight-tracker', 'food-tracker', 'meal-planner', 'health-tracker', 'lims', 'clinical', 'pharmacy', 'mood-tracker', 'yoga'],
  iot: ['iot', 'internet-of-things', 'home-automation', 'smart-home', 'smarthome', 'home-assistant', 'homeassistant', 'home-assistant-integration', 'home-assistant-addon', 'home-assistant-component', 'hacs', 'hacs-integration', 'mqtt', 'zigbee', 'zigbee2mqtt', 'zwave', 'z-wave', 'esphome', 'tasmota', 'iot-platform', 'homekit', 'openhab', 'esp32', 'esp8266', 'arduino', 'bluetooth-low-energy', 'ble', 'lora', 'lorawan', 'modbus', 'node-red', 'smart-devices', 'iot-devices', 'sensors', 'tuya', 'philips-hue', 'matter', 'thread', 'domoticz'],
  games: ['game', 'games', 'gaming', 'game-engine', 'gamedev', 'game-development', 'video-game', 'videogame', 'video-games', 'browser-game', 'html5-game', 'web-game', 'multiplayer-game', 'roguelike', 'rpg', 'puzzle-game', 'puzzle', 'game-server', 'game-servers', 'minecraft', 'godot', 'godot-engine', 'unity', 'unity3d', 'emulator', 'emulation', 'retro-gaming', 'pygame', 'phaser', 'board-game', 'card-game', 'chess', 'strategy-game', 'sandbox-game', 'platformer', 'mmorpg', 'game-launcher', 'steam', 'game-panel', 'game-server-hosting', 'game-2d', 'game-3d', '2d-game', '3d-game', 'indie-game', 'open-source-game', 'trivia', 'sudoku', 'tetris', 'arcade', 'shooter', 'fps', 'rts', 'tower-defense', 'bevy', 'raylib', 'love2d', 'libgdx', 'gamemaker', 'roblox', 'mod-manager', 'gaming-tools', 'game-mod', 'game-modding', 'football-manager', 'pokemon', 'nintendo', 'playstation', 'xbox', 'retroarch', 'cloud-gaming', 'interactive-fiction', 'text-adventure', 'visual-novel'],
  'mobile-ui': ['ui-kit', 'uikit', 'ui-components', 'component-library', 'components-library', 'ui-library', 'ui-component-library', 'react-native-ui', 'flutter-ui', 'shadcn-components', 'shadcn-registry', 'tailwind-components', 'vue-components', 'react-components', 'react-ui', 'design-system', 'ui-framework', 'flutter-widgets', 'swiftui-components', 'animated-components', 'tailwind-ui', 'blazor-components', 'jetpack-compose-ui', 'react-ui-components', 'ui-blocks', 'shadcn-blocks'],
}

/** Etiquetas de awesome-selfhosted (curadas a mano) que también cuentan. */
export const TAGS_SELFHOSTED: Record<string, RegExp> = {
  'blog-cms': /^(Content Management Systems|Blogging Platforms)/,
  docs: /^(Wikis|Note-taking|Knowledge Management|Document Management)/,
  chat: /^Communication - (Custom Communication|IRC|XMPP|SIP|Video Conferencing)/,
  social: /^Communication - Social Networks/,
  productivity: /^(Task Management|Software Development - Project Management|Time Tracking|Booking and Scheduling|Calendar)/,
  analytics: /^Analytics/,
  devtools: /^Software Development - (IDE|API Management|Low Code|Testing|Feature Toggle|Localization)/,
  media: /^(Media Streaming|Media Management|Photo Galleries)/,
  files: /^(File Transfer|Archiving)/,
  finance: /^Money, Budgeting/,
  auth: /^Password Managers/,
  forms: /^Polls and Events/,
  email: /^Communication - Email/,
  'crm-erp': /^(Customer Relationship Management|Resource Planning|Inventory Management|Human Resources|Ticketing|Manufacturing)/,
  education: /^Learning and Courses/,
  health: /^Health and Fitness/,
  iot: /^Internet of Things/,
  games: /^Games/,
  dashboard: /^Personal Dashboards/,
  ecommerce: /^E-commerce/,
}

/**
 * Temas «de adorno»: los ponen muchos repos que solo TIENEN eso como una función más (un CRM con «analytics», una plantilla
 * con «auth», una app con «chat»). Solo cuentan si el repo no es de ninguna otra categoría.
 */
export const TEMAS_DEBILES: Record<string, Regla> = {
  analytics: ['analytics', 'observability', 'logging', 'logs', 'tracking', 'statistics', 'stats', 'grafana', 'prometheus', 'telemetry', 'metrics', 'llm-observability'],
  saas: ['multi-tenant', 'multi-tenancy', 'multitenancy', 'multitenant', 'tenancy'],
  chat: ['chat', 'chatbot', 'chat-ui'],
  forms: ['contact-form', 'feedback', 'form-validation', 'customer-feedback', 'voting', 'testimonials', 'feature-request', 'bug-report', 'form'],
  education: ['education', 'educational', 'students', 'study', 'school', 'teaching'],
  auth: ['authentication', 'auth', 'oauth', 'oauth2', 'login', 'authorization', 'user-management', 'better-auth', 'next-auth', 'nextauth', 'authjs', 'clerk', 'supabase-auth', 'firebase-auth', 'lucia-auth', 'auth0', 'password', 'credentials', 'sso', 'single-sign-on', '2fa', 'mfa', 'totp', 'passkey', 'passkeys', 'webauthn', 'keycloak', 'ldap', 'saml', 'magic-link', 'passwordless', 'openid', 'secrets-management'],
  media: ['video', 'videos', 'audio', 'image-processing', 'ffmpeg', 'youtube', 'screenshot', 'media', 'ocr', 'photo', 'photos'],
  files: ['backup', 'backups', 'nas', 'snapshot', 'disaster-recovery', 'ftp', 'sftp', 'webdav'],
  design: ['design', 'pixel-art', 'prototyping', 'icons', 'logo', 'design-system', 'design-systems', 'design-tokens', 'page-builder', 'website-builder'],
  finance: ['payments', 'payment', 'billing', 'money', 'financial', 'tax', 'taxes', 'stocks'],
  productivity: ['productivity', 'tasks', 'agile', 'scrum', 'calendar', 'scheduling', 'reminders'],
  docs: ['documentation', 'docs', 'notes', 'note', 'notebook', 'markdown-editor', 'knowledge-base', 'knowledge-management', 'document-management'],
  landing: ['website-template', 'portfolio'],
  ecommerce: ['shop', 'cart', 'checkout', 'store', 'commerce', 'shopping'],
  'crm-erp': ['hr', 'inventory', 'invoicing', 'small-business', 'business-management', 'customer-portal'],
  iot: ['mqtt', 'ble', 'bluetooth-low-energy', 'sensors', 'esp32', 'esp8266', 'arduino', 'modbus', 'lora'],
  devtools: ['claude-code', 'vibe-coding', 'cli-tool', 'devops', 'regex', 'json-viewer', 'api-gateway', 'api-management', 'feature-flags', 'feature-toggles', 'gitops', 'no-code', 'low-code', 'nocode', 'lowcode', 'internal-tools'],
  'blog-cms': ['news', 'publishing', 'magazine'],
  games: ['puzzle', 'steam', 'unity', 'unity3d', 'trivia'],
  social: ['community', 'comments', 'reddit'],
  email: ['gmail', 'outlook', 'marketing-automation'],
  dashboard: ['admin'],
  health: ['running', 'sleep', 'exercise', 'meal-planner', 'diet', 'food-tracker'],
  'mobile-ui': ['uikit', 'react-ui', 'flutter-ui', 'design-system', 'ui-framework', 'flutter-widgets', 'swiftui-components', 'react-native-ui', 'tailwind-ui', 'jetpack-compose-ui', 'react-components'],
}

export const CATS_DE_SIEMPRE = Object.keys(TEMAS)

const sinDebiles = (c: string) => (TEMAS_DEBILES[c] ? TEMAS[c]!.filter((r) => !TEMAS_DEBILES[c]!.includes(r)) : TEMAS[c]!)

/**
 * Las categorías de siempre de un repo, por sus temas y sus etiquetas de awesome-selfhosted. `otras`: las que ya tiene
 * por otro lado (IA, juegos, electrónica…); si tiene alguna, los temas de adorno no suman categorías.
 */
export function categoriasPorTemas(topics: readonly string[], tags: readonly string[] = [], otras: readonly string[] = []): string[] {
  const t = topics.map((x) => x.toLowerCase())
  const fuertes = CATS_DE_SIEMPRE.filter((c) => tieneTema(t, sinDebiles(c)) || (TAGS_SELFHOSTED[c] && tags.some((x) => TAGS_SELFHOSTED[c]!.test(x))))
  if (fuertes.length || otras.length) return fuertes
  // solo con temas de adorno: hacen falta dos del mismo tipo (uno solo suele ser una función más, no de qué trata)
  return CATS_DE_SIEMPRE.filter((c) => TEMAS_DEBILES[c] && t.filter((x) => tieneTema([x], TEMAS_DEBILES[c]!)).length >= 2)
}
