export interface LoaderThemrsamiHeavyPuma9Props {
  /** Clase CSS */
  className?: string
}

export function LoaderThemrsamiHeavyPuma9({ className }: LoaderThemrsamiHeavyPuma9Props) {
  return (
    <div className={className ? "flex justify-center items-center h-screen " + className : "flex justify-center items-center h-screen"}>
      <div className="animate-spin ease-linear rounded-full w-10 h-10 border-t-2 border-b-2 border-purple-500" />
      <div className="animate-spin ease-linear rounded-full w-10 h-10 border-t-2 border-b-2 border-red-500 ml-3" />
      <div className="animate-spin ease-linear rounded-full w-10 h-10 border-t-2 border-b-2 border-blue-500 ml-3" />
    </div>
  )
}
