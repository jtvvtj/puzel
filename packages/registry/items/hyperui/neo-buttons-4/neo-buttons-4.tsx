export interface NeoButtons4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoButtons4({ text = "Click Here", className }: NeoButtons4Props) {
  return (
    <div className={className ? "flex justify-center w-full " + className : "flex justify-center w-full"}>
      <a
        className="relative bg-white px-5 py-3 font-semibold text-black after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:bg-black hover:text-white hover:after:h-full focus:ring-2 focus:ring-yellow-300 focus:outline-hidden dark:bg-gray-900 dark:text-white dark:after:bg-white dark:hover:text-gray-900 dark:focus:ring-yellow-600"
        href="#"
      >
        <span className="relative z-10">{text}</span>
      </a>
    </div>
  )
}
