'use client';

// Adaptado de ui-layouts (MIT). El original resalta con `shiki` (no instalado en el registry):
// esta versión muestra el código en <pre> monoespaciado, conservando pestañas y botón de copiar.
import { cn } from '@reg/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@reg/shadcn/tabs/tabs';
import { CopyButton } from '@reg/ui-layouts/code-block-comp/code-block';
import type { ReactNode } from 'react';

export type CodeTabInput = {
  id: string;
  label: ReactNode;
  code: string;
  lang?: string;
};

const DEFAULT_TABS: CodeTabInput[] = [
  { id: 'npm', label: 'npm', code: 'npm i paquete', lang: 'bash' },
  { id: 'pnpm', label: 'pnpm', code: 'pnpm add paquete', lang: 'bash' },
  { id: 'yarn', label: 'yarn', code: 'yarn add paquete', lang: 'bash' },
];

export function CodeTabs({
  tabs = DEFAULT_TABS,
  defaultValue,
  className,
  isLogos = false,
}: {
  tabs?: CodeTabInput[];
  defaultValue?: string;
  className?: string;
  /** Compatibilidad con el original (iconos de ui-layouts/shadcn); aquí solo cambia el estilo. */
  isLogos?: boolean;
}) {
  if (tabs.length === 0) return null;

  if (tabs.length === 1) {
    const t = tabs[0]!;
    return (
      <div className={cn('relative rounded bg-zinc-900 p-4 text-zinc-100', className)}>
        <CopyButton code={t.code} className='top-2 right-2' />
        <pre className='overflow-auto font-mono text-sm'>
          <code>{t.code}</code>
        </pre>
      </div>
    );
  }

  return (
    <Tabs
      defaultValue={defaultValue ?? tabs[0]!.id}
      className={cn('relative my-5 rounded-xl border bg-muted p-1 backdrop-blur-md', className)}
    >
      <TabsList className='mx-1 mt-1 rounded-lg border-0 bg-transparent'>
        {tabs.map((t) => (
          <TabsTrigger
            key={t.id}
            value={t.id}
            className={cn('gap-1 data-[state=active]:border data-[state=active]:bg-card', isLogos && 'font-medium')}
          >
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.id} value={t.id} className='relative mt-1 border-none'>
          <CopyButton code={t.code} className='top-1.5 right-3' />
          <pre data-lang={t.lang} className='overflow-auto rounded-xl p-3 pr-12 font-mono text-sm'>
            <code>{t.code}</code>
          </pre>
        </TabsContent>
      ))}
    </Tabs>
  );
}
