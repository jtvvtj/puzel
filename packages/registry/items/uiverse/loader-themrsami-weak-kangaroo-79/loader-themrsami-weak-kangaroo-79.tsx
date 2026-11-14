export interface LoaderThemrsamiWeakKangaroo79Props {
  /** Clase CSS */
  className?: string
}

export function LoaderThemrsamiWeakKangaroo79({ className }: LoaderThemrsamiWeakKangaroo79Props) {
  return (
    <div className={className ? "flex justify-center items-center " + className : "flex justify-center items-center"}>
      <div className="animate-spin rounded-full h-12 w-32 border-t-2 border-b-2 border-blue-900" />
    </div>
  )
}
