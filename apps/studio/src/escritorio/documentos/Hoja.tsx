/** El documento ya limpio, como una hoja que se lee: títulos, listas, tablas e imágenes. */
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'

export function Hoja({ contenido, nombre, className }: { contenido: DocumentFragment; nombre: string; className?: string }) {
  const caja = useRef<HTMLElement>(null)
  useEffect(() => caja.current?.replaceChildren(contenido.cloneNode(true)), [contenido])
  return (
    <div tabIndex={0} role="region" aria-label={nombre} className="min-h-0 flex-1 overflow-auto outline-none">
      <article
        ref={caja}
        className={cn(
          'mx-auto max-w-[760px] px-6 py-6 text-[15px] leading-relaxed break-words',
          '[&_h1]:mt-6 [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_:is(h4,h5,h6)]:mt-4 [&_:is(h4,h5,h6)]:mb-1 [&_:is(h4,h5,h6)]:font-semibold [&>*:first-child]:mt-0',
          '[&_:is(p,ul,ol,pre,table,blockquote,dl,details)]:my-3 [&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-6 [&_li]:my-1 [&_li:has(>input)]:list-none [&_li>input]:mr-2 [&_li>p]:my-1',
          '[&_a[href]]:text-enlace [&_a[href]]:underline [&_blockquote]:bg-card [&_blockquote]:px-4 [&_blockquote]:py-1 [&_hr]:my-6 [&_img]:my-2 [&_img]:inline-block [&_img]:h-auto [&_img]:max-w-full',
          '[&_code]:rounded [&_code]:bg-card [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.87em] [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-card [&_pre]:p-3 [&_pre_code]:p-0',
          '[&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_:is(th,td)]:border-b [&_:is(th,td)]:px-3 [&_:is(th,td)]:py-1.5 [&_:is(th,td)]:text-left [&_:is(th,td)]:align-top [&_th]:font-semibold [&_:is(th,td)_p]:my-0',
          className,
        )}
      />
    </div>
  )
}
