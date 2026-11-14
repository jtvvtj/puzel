export interface SkipLinks1Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function SkipLinks1({ buttonText = "Skip to main content", className }: SkipLinks1Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <a
        href="#mainContent"
        className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full rounded-sm bg-blue-700 px-12 py-3 text-sm font-semibold text-white transition-transform hover:bg-blue-600 focus:translate-y-4 active:bg-blue-600"
      >
        {buttonText}
      </a>
    </div>
  )
}
