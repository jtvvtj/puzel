import { HoverCard, HoverCardTrigger, HoverCardContent } from './hover-card'

export default function Demo() {
  return (
    <div className="p-10">
      <HoverCard openDelay={100}>
        <HoverCardTrigger asChild>
          <a href="#" className="text-sm font-medium underline underline-offset-4">@tailark</a>
        </HoverCardTrigger>
        <HoverCardContent className="w-72">
          <p className="text-sm font-semibold">Tailark</p>
          <p className="mt-1 text-sm text-muted-foreground">Bloques de marketing open source construidos con shadcn/ui y Tailwind CSS.</p>
        </HoverCardContent>
      </HoverCard>
    </div>
  )
}
