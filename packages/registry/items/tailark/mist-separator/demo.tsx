import { Separator } from './separator'

export default function Demo() {
  return (
    <div className="w-full max-w-sm p-6 text-sm">
      <p className="font-medium">Tailark</p>
      <p className="text-muted-foreground">Bloques de marketing para shadcn/ui.</p>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4">
        <span>Blog</span>
        <Separator orientation="vertical" />
        <span>Documentación</span>
        <Separator orientation="vertical" />
        <span>Precios</span>
      </div>
    </div>
  )
}
