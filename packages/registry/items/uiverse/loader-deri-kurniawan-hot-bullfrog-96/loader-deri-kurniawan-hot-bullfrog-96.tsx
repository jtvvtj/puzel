export interface LoaderDeriKurniawanHotBullfrog96Props {
  /** Clase CSS */
  className?: string
}

export function LoaderDeriKurniawanHotBullfrog96({ className }: LoaderDeriKurniawanHotBullfrog96Props) {
  // From Uiverse.io by Deri-Kurniawan - Tags: animation, minimalist, loading, loader, smooth, glow, animated, loading animation
  return (
    <div className={className ? "flex flex-row gap-2 " + className : "flex flex-row gap-2"}>
      <div className="animate-pulse bg-gray-300 w-12 h-12 rounded-full" />
      <div className="flex flex-col gap-2">
        <div className="animate-pulse bg-gray-300 w-28 h-5 rounded-full" />
        <div className="animate-pulse bg-gray-300 w-36 h-5 rounded-full" />
      </div>
    </div>
  )
}
