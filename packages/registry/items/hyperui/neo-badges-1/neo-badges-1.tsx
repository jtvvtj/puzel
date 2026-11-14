export interface NeoBadges1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoBadges1({ text = "Success", className }: NeoBadges1Props) {
  return (
    <div className={className ? "flex flex-wrap justify-center gap-4 w-full " + className : "flex flex-wrap justify-center gap-4 w-full"}>
      <span className="border-2 border-black bg-blue-100 px-3 py-1.5 text-sm/none font-semibold text-black shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-blue-800 dark:text-white dark:shadow-white">
        Info
      </span>
      {" "}
      <span className="border-2 border-black bg-green-100 px-3 py-1.5 text-sm/none font-semibold text-black shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-green-800 dark:text-white dark:shadow-white">
        {text}
      </span>
      {" "}
      <span className="border-2 border-black bg-red-100 px-3 py-1.5 text-sm/none font-semibold text-black shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-red-800 dark:text-white dark:shadow-white">
        Error
      </span>
    </div>
  )
}
