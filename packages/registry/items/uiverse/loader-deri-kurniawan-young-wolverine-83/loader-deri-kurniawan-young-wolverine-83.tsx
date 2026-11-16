export interface LoaderDeriKurniawanYoungWolverine83Props {
  /** Clase CSS */
  className?: string
}

export function LoaderDeriKurniawanYoungWolverine83({ className }: LoaderDeriKurniawanYoungWolverine83Props) {
  // From Uiverse.io by Deri-Kurniawan - Tags: loading, card, loader, glow, card animation, skeleton
  return (
    <div className={className ? "flex flex-col bg-neutral-300 w-56 h-64 animate-pulse rounded-xl p-4 gap-4 " + className : "flex flex-col bg-neutral-300 w-56 h-64 animate-pulse rounded-xl p-4 gap-4"}>
      <div className="bg-neutral-400/50 w-full h-32 animate-pulse rounded-md" />
      <div className="flex flex-col gap-2">
        <div className="bg-neutral-400/50 w-full h-4 animate-pulse rounded-md" />
        <div className="bg-neutral-400/50 w-4/5 h-4 animate-pulse rounded-md" />
        <div className="bg-neutral-400/50 w-full h-4 animate-pulse rounded-md" />
        <div className="bg-neutral-400/50 w-2/4 h-4 animate-pulse rounded-md" />
      </div>
    </div>
  )
}
