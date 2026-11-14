export interface Grids8Props {
  /** Clase CSS */
  className?: string
}

export function Grids8({ className }: Grids8Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4 lg:gap-8">
        <div className="h-32 rounded bg-gray-300" />
        <div className="h-32 rounded bg-gray-300 lg:col-span-2" />
        <div className="h-32 rounded bg-gray-300" />
      </div>
    </div>
  )
}
