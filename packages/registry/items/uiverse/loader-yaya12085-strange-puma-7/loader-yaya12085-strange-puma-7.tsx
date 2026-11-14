export interface LoaderYaya12085StrangePuma7Props {
  /** Clase CSS */
  className?: string
}

export function LoaderYaya12085StrangePuma7({ className }: LoaderYaya12085StrangePuma7Props) {
  return (
    <div className={className ? "flex items-center space-x-2 " + className : "flex items-center space-x-2"}>
      <div className="animate-pulse rounded-full bg-gray-500 h-12 w-12 rounded-full" />
      <div className="space-y-2">
        <div className="animate-pulse rounded-md bg-gray-500 h-4 w-[200px]" />
        <div className="animate-pulse rounded-md bg-gray-500 h-4 w-[170px]" />
      </div>
    </div>
  )
}
