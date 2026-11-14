export interface Grids9Props {
  /** Clase CSS */
  className?: string
}

export function Grids9({ className }: Grids9Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[120px_1fr] lg:gap-8">
        <div className="h-32 rounded bg-gray-300" />
        <div className="h-32 rounded bg-gray-300" />
      </div>
    </div>
  )
}
