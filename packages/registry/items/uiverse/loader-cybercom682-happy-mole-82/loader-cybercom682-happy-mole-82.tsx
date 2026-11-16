export interface LoaderCybercom682HappyMole82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderCybercom682HappyMole82({ text = "Loading...", className }: LoaderCybercom682HappyMole82Props) {
  return (
    <div className={className ? "text-center " + className : "text-center"}>
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-yellow-500 mx-auto" />
      <h2 className="text-zinc-900 dark:text-white mt-4">{text}</h2>
      <p className="text-zinc-600 dark:text-zinc-400">Your adventure is about to begin</p>
    </div>
  )
}
