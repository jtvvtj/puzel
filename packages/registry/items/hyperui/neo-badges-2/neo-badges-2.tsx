export interface NeoBadges2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoBadges2({ text = "Success", className }: NeoBadges2Props) {
  return (
    <div className={className ? "flex flex-wrap justify-center gap-4 w-full " + className : "flex flex-wrap justify-center gap-4 w-full"}>
      <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 text-sm/none font-semibold text-black shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-gray-900 dark:text-white dark:shadow-white">
        <span className="size-2 bg-green-600 dark:bg-green-300" />
        {" "}
        {text}
      </span>
      {" "}
      <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 text-sm/none font-semibold text-black shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-gray-900 dark:text-white dark:shadow-white">
        <span className="size-2 bg-red-600 dark:bg-red-300" />
        {" "}Error
      </span>
    </div>
  )
}
