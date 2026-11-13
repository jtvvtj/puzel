/**
 * Snippets de prueba con la forma típica de Uiverse (HTML + CSS propio) y de
 * HyperUI / Flowbite (Tailwind). Escritos para los tests, no copiados.
 */

export const uiverseButton = {
  html: `<!-- From Uiverse.io by alguien -->
<button class="btn" onclick="doSomething()">
  <span class="btn-text">Explorar</span>
</button>`,
  css: `.btn {
  padding: 1em 2em;
  border: none;
  border-radius: 12px;
  background: linear-gradient(90deg, #7f5af0, #2cb67d);
  animation: glow 2s ease-in-out infinite;
}
.btn:hover .btn-text { letter-spacing: 0.1em; }
body { background: #16161a; }
@keyframes glow {
  0%, 100% { box-shadow: 0 0 0 #7f5af0; }
  50% { box-shadow: 0 0 24px #7f5af0; }
}`,
}

export const uiverseCheckbox = {
  html: `<label class="container">
  <input type="checkbox" checked="checked">
  <div class="checkmark"></div>
  <span>Recordarme</span>
</label>`,
  css: `.container input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
.container { display: block; position: relative; cursor: pointer; font-size: 20px; user-select: none; }
.checkmark { position: relative; top: 0; left: 0; height: 1.3em; width: 1.3em; background-color: #2196F300; border-radius: .25em; transition: all .25s; }
.container input:checked ~ .checkmark { background-color: #2196F3; }
.checkmark:after { content: ""; position: absolute; transform: rotate(0deg); border: .1em solid black; left: 0; top: 0; width: 1.05em; height: 1.05em; border-radius: .25em; transition: all .25s, border-width .1s; }`,
}

export const uiverseLoader = {
  html: `<div class="loader">
  <div class="dot"></div>
  <div class="dot"></div>
  <div class="dot"></div>
</div>`,
  css: `:root { --dot: 12px; }
.loader { display: flex; gap: 6px; }
.dot { width: var(--dot); height: var(--dot); border-radius: 50%; background: #fff; animation: bounce 0.6s infinite alternate; }
.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { to { transform: translateY(-100%); } }
@media (prefers-reduced-motion: reduce) { .dot { animation: none; } }`,
}

export const complexSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid meet" class="icon" sodipodi:docname="icono.svg">
  <sodipodi:namedview pagecolor="#ffffff"></sodipodi:namedview>
  <defs>
    <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
      <stop offset="0%" stop-color="#ff7a18" stop-opacity="1"/>
      <stop offset="100%" stop-color="#af002d"/>
    </linearGradient>
    <clipPath id="clip"><rect width="64" height="64" rx="12"/></clipPath>
    <filter id="blur"><feGaussianBlur in="SourceGraphic" stdDeviation="2"/></filter>
  </defs>
  <g clip-path="url(#clip)" fill-rule="evenodd" clip-rule="evenodd">
    <path d="M0 0h64v64H0z" fill="url(#grad)"/>
    <circle cx="32" cy="32" r="12" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 2" fill="none" filter="url(#blur)"/>
    <use xlink:href="#grad" />
    <text x="32" y="60" text-anchor="middle" font-family="sans-serif" font-size="8">Hola <tspan font-weight="bold">SVG</tspan></text>
  </g>
</svg>`

export const hyperUiButton = `<a
  class="inline-block rounded-sm border border-indigo-600 bg-indigo-600 px-12 py-3 text-sm font-medium text-white hover:bg-transparent hover:text-indigo-600 focus:ring-3 focus:outline-hidden"
  href="#"
>
  Descargar
</a>`

export const hyperUiCard = `<article class="overflow-hidden rounded-lg shadow-sm transition hover:shadow-lg">
  <img alt="" src="https://example.com/foto.jpg" class="h-56 w-full object-cover" />
  <div class="bg-white p-4 sm:p-6">
    <time datetime="2022-10-10" class="block text-xs text-gray-500"> 10 oct 2022 </time>
    <a href="#">
      <h3 class="mt-0.5 text-lg text-gray-900">Cómo posicionar tu SaaS</h3>
    </a>
    <p class="mt-2 line-clamp-3 text-sm/relaxed text-gray-500">
      Lorem ipsum dolor sit amet, consectetur adipisicing elit.
    </p>
  </div>
</article>`

export const flowbiteToggle = `<label class="inline-flex items-center cursor-pointer">
  <input type="checkbox" value="" class="sr-only peer" checked>
  <div class="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
  <span class="ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">Activar</span>
</label>`

export const flowbiteForm = `<form class="max-w-sm mx-auto">
  <div class="mb-5">
    <label for="email" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Tu email</label>
    <input type="email" id="email" class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="nombre@empresa.com" required />
  </div>
  <div class="flex items-start mb-5">
    <input id="remember" type="checkbox" value="" class="w-4 h-4 border border-gray-300 rounded-sm bg-gray-50 focus:ring-3 focus:ring-blue-300" required />
    <label for="remember" class="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300">Recordarme</label>
  </div>
  <button type="submit" class="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none font-medium rounded-lg text-sm w-full sm:w-auto px-5 py-2.5 text-center">Enviar</button>
</form>`
