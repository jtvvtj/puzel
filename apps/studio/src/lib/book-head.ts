/**
 * Primeras tarjetas de /book en el HTML estático. El índice del libro pesa ~340 KB gzip y la grilla (y su imagen LCP)
 * esperaban a que bajara y se evaluara. El build pinta aquí las primeras tarjetas con el MISMO orden que la grilla
 * (relevancia, sin filtros) y las mismas medidas; React las reemplaza al montar. Un script en línea de index.html las
 * muestra solo si el libro se va a abrir sin búsqueda, filtros ni orden o vista distintos (si no, queda «Cargando…»).
 * Sin dependencias del índice ni de React: lo usa el plugin de Vite.
 */
import { categoryLabel } from './category-labels'
import { relevanceCompare } from '../components/book/order'

type HeadItem = { library: string; name: string; title: string; status: string; categories: string[]; hasDemo?: boolean; hasProps?: boolean; remote?: boolean }
type HeadIndex = { items: HeadItem[]; libraries: { library: string; title: string }[] }

export const BOOK_HEAD_ID = 'puzel-book-head'

/** Medidas de la grilla real (ComponentCard / VirtualGrid): si cambian allá, cambian aquí. */
export const HEAD_CARD = { thumbH: 184, metaH: 76, minColumn: 264, gap: 16 }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function headItems(index: HeadIndex, n: number): HeadItem[] {
  return index.items.filter((i) => i.status !== 'broken' && !i.remote).sort(relevanceCompare).slice(0, n)
}

export function bookHeadHtml(index: HeadIndex, opts: { base?: string; count?: number } = {}): string {
  const base = opts.base ?? '/'
  const libs = new Map(index.libraries.map((l) => [l.library, l.title]))
  const { thumbH, metaH, minColumn, gap } = HEAD_CARD
  const cards = headItems(index, opts.count ?? 8).map((i, k) => {
    const meta = (idioma: 'es' | 'en' | 'zh') => esc(`${libs.get(i.library) ?? i.library} · ${i.categories.slice(0, 2).map((c) => categoryLabel(c, idioma)).join(', ')}`)
    // solo los 'ok' tienen miniatura (igual que Thumb en ComponentCard)
    const img =
      i.status === 'ok'
        ? `<img src="${esc(`${base}thumbs/${i.library}/${i.name}.webp`)}" alt="" decoding="async"${k < 4 ? ' fetchpriority="high"' : ''} draggable="false" class="absolute inset-0 h-full w-full object-cover object-center dark:opacity-90">`
        : ''
    return (
      `<article class="relative flex flex-col rounded-2xl bg-card text-card-foreground" style="height:${thumbH + metaH}px">` +
      `<div class="relative overflow-hidden rounded-t-2xl bg-muted/40" style="height:${thumbH}px">${img}</div>` +
      `<div class="flex min-w-0 flex-1 items-start gap-2 px-3.5 pt-3"><div class="min-w-0 flex-1">` +
      `<p class="truncate text-sm leading-5 font-medium">${esc(i.title)}</p>` +
      `<p class="mt-0.5 truncate text-xs text-muted-foreground" data-en="${meta('en')}" data-zh="${meta('zh')}">${meta('es')}</p>` +
      `</div></div></article>`
    )
  })
  return (
    // fuera de #root: React lo vaciaría en su primer render y, mientras la ruta espera el índice, no pinta nada (ni
    // la cabecera). Cubre toda la página con la misma cabecera del esqueleto; lo quitan BookPage al montar la grilla
    // o AppShell al salir del libro.
    `<div id="${BOOK_HEAD_ID}" class="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background" aria-hidden="true" hidden>` +
    `<div class="flex h-14 shrink-0 items-center gap-2 bg-background px-3 sm:px-4"><img src="${esc(base)}favicon.svg" alt="" class="size-6"><span class="font-serif text-[17px] font-semibold tracking-tight">Puzel</span></div>` +
    `<div class="flex min-h-0 flex-1">` +
    // barra lateral de filtros (desktop): el script la quita si el usuario la tiene oculta
    `<div data-head-sidebar class="hidden w-64 shrink-0 bg-sidebar/60 lg:block"></div>` +
    `<div class="min-w-0 flex-1">` +
    // barra de búsqueda: botón de filtros (móvil/tablet), buscador y orden (sm+); la segunda fila mide lo que el select
    // de orden en móvil (h-7) y min-h-6 desde sm
    `<div class="px-4 py-3 md:px-6"><div class="flex items-center gap-2">` +
    `<div class="size-9 shrink-0 rounded-lg bg-card lg:hidden"></div><div class="hidden size-9 shrink-0 lg:block"></div>` +
    `<div class="h-10 min-w-0 flex-1 rounded-xl bg-card"></div><div class="hidden h-10 w-36 shrink-0 rounded-lg bg-card sm:block"></div>` +
    `</div><div class="mt-2 h-7 sm:h-6"></div></div>` +
    `<div class="px-4 pt-4 md:px-6" style="display:grid;gap:${gap}px;grid-template-columns:repeat(auto-fill,minmax(${minColumn}px,1fr))">${cards.join('')}</div>` +
    `</div></div></div>`
  )
}

/**
 * Script en línea: muestra las tarjetas estáticas solo cuando la grilla real va a empezar igual (ruta del libro, sin
 * parámetros, orden «relevancia», sin filtro de estado y vista «todos»). Ante cualquier duda, deja «Cargando…».
 */
export const BOOK_HEAD_GATE = `(function(){try{
var p=location.pathname.replace(/\\/+$/,'');if(p!=='/book'||location.search)return;
var g=function(k){return localStorage.getItem(k)};
var sort=g('puzel-book-sort');if(sort&&JSON.parse(sort)!=='relevance')return;
var st=g('puzel-book-status');if(st&&JSON.parse(st).length)return;
var v=sessionStorage.getItem('puzel-book-view');if(v&&JSON.parse(v).kind!=='all')return;
var h=document.getElementById('puzel-book-head');if(!h)return;
var sb=g('puzel-book-sidebar');if(sb&&JSON.parse(sb)===false){var s=h.querySelector('[data-head-sidebar]');s&&s.remove()}
var i=g('puzel-idioma');if(i!=='es'&&i!=='en'&&i!=='zh'){i='es';var ls=navigator.languages||[navigator.language];
for(var k=0;k<ls.length;k++){var m=/^(es|en|zh)/.exec(ls[k].toLowerCase());if(m){i=m[1];break}}}
if(i!=='es')h.querySelectorAll('[data-'+i+']').forEach(function(e){e.textContent=e.getAttribute('data-'+i)});
h.hidden=false;
}catch(e){}})()`
