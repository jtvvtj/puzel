export interface LoaderJavierrocadevHardHorse30Props {
  /** Clase CSS */
  className?: string
}

export function LoaderJavierrocadevHardHorse30({ className }: LoaderJavierrocadevHardHorse30Props) {
  return (
    <div className={className ? "flex flex-row gap-2 " + className : "flex flex-row gap-2"}>
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce [animation-delay:.7s]" />
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce [animation-delay:.3s]" />
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce [animation-delay:.7s]" />
    </div>
  )
}
