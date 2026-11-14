export interface LoaderArnavk09SwiftMule33Props {
  /** Clase CSS */
  className?: string
}

export function LoaderArnavk09SwiftMule33({ className }: LoaderArnavk09SwiftMule33Props) {
  // From Uiverse.io by ArnavK-09 - Tags: simple, skeuomorphism, loader, spinner, shadow, glow, circle loader, multicolor
  return (
    <div className={className ? "p-3 animate-spin drop-shadow-2xl bg-gradient-to-bl from-pink-400 via-purple-400 to-indigo-600 md:w-48 md:h-48 h-32 w-32 aspect-square rounded-full " + className : "p-3 animate-spin drop-shadow-2xl bg-gradient-to-bl from-pink-400 via-purple-400 to-indigo-600 md:w-48 md:h-48 h-32 w-32 aspect-square rounded-full"}>
      <div className="rounded-full h-full w-full bg-slate-100 dark:bg-zinc-900 background-blur-md" />
    </div>
  )
}
