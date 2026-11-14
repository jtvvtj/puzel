export interface SkipLinks3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SkipLinks3({ text = "Navigation", className }: SkipLinks3Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <nav
        className="absolute inset-x-0 top-0 flex -translate-y-full items-center gap-3 rounded-sm bg-gray-100 p-4 transition-transform focus-within:translate-y-0"
        aria-label="Skip to"
      >
        <p className="text-xs font-semibold tracking-wide text-gray-700 uppercase">Skip to:</p>
        <div className="flex flex-wrap gap-2">
          <a
            href="#mainNavigation"
            className="text-sm font-medium text-blue-700 transition-colors hover:text-blue-600 active:text-blue-600"
          >
            {text}
          </a>
          {" "}
          <a
            href="#mainContent"
            className="text-sm font-medium text-blue-700 transition-colors hover:text-blue-600 active:text-blue-600"
          >
            Content
          </a>
          {" "}
          <a
            href="#mainFooter"
            className="text-sm font-medium text-blue-700 transition-colors hover:text-blue-600 active:text-blue-600"
          >
            Footer
          </a>
        </div>
      </nav>
    </div>
  )
}
