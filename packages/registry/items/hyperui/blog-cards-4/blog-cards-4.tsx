export interface BlogCards4Props {
  /** Título */
  title?: string
  /** Fecha */
  date?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function BlogCards4({ title = "How to center an element using JavaScript and jQuery", date = "10th Oct 2022", href = "#", className }: BlogCards4Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="rounded-[10px] border border-gray-200 bg-white px-4 pt-12 pb-4 dark:border-gray-700 dark:bg-gray-900">
        <time dateTime="2022-10-10" className="block text-xs text-gray-500 dark:text-gray-400">
          {date}
        </time>
        {" "}
        <a href={href}>
          <h3 className="mt-0.5 text-lg font-medium text-gray-900 dark:text-white">{title}</h3>
        </a>
        <div className="mt-4 flex flex-wrap gap-1">
          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs whitespace-nowrap text-purple-600 dark:bg-purple-600 dark:text-purple-100">
            Snippet
          </span>
          {" "}
          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs whitespace-nowrap text-purple-600 dark:bg-purple-600 dark:text-purple-100">
            JavaScript
          </span>
        </div>
      </article>
    </div>
  )
}
