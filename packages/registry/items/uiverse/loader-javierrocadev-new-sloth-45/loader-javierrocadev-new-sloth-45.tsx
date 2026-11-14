export interface LoaderJavierrocadevNewSloth45Props {
  /** Clase CSS */
  className?: string
}

export function LoaderJavierrocadevNewSloth45({ className }: LoaderJavierrocadevNewSloth45Props) {
  return (
    <div className={className ? "flex flex-row gap-2 " + className : "flex flex-row gap-2"}>
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce" />
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce [animation-delay:-.3s]" />
      <div className="w-4 h-4 rounded-full bg-blue-700 animate-bounce [animation-delay:-.5s]" />
    </div>
  )
}
