'use client';

// Adaptado de ui-layouts (MIT). El original resalta con `shiki` (no instalado en el registry):
// esta versión muestra el código en <pre> monoespaciado, conservando el botón de copiar.
import { cn } from '@reg/lib/utils';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

function CopyButton({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type='button'
      aria-label='Copiar código'
      onClick={() => {
        navigator.clipboard?.writeText(code).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={cn(
        'absolute z-10 grid size-8 place-content-center rounded-md border bg-card text-muted-foreground hover:text-foreground',
        className
      )}
    >
      {copied ? <Check className='size-4' /> : <Copy className='size-4' />}
    </button>
  );
}

export function CodeBlock({
  code = "const saludo = 'Hola, mundo';\nconsole.log(saludo);",
  lang = 'tsx',
  className,
}: {
  code?: string;
  lang?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <CopyButton code={code} className='right-2 top-2' />
      <pre
        data-lang={lang}
        className='not-prose max-h-[550px] overflow-auto rounded-md border bg-muted/40 p-4 pr-12 font-mono text-sm leading-relaxed'
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export { CopyButton };
