export interface NeoCards2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Fecha */
  date?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function NeoCards2({ title = "How I built my first website with Nuxt, Tailwind CSS and Vercel", description = "Lorem ipsum dolor sit, amet consectetur adipisicing elit. At velit illum provident a, ipsa maiores deleniti consectetur nobis et eaque.", date = "April 1, 2025", href = "#", className }: NeoCards2Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a
        href={href}
        className="block border-2 border-black bg-white p-4 text-black shadow-[4px_4px_0_0,8px_8px_0_0,12px_12px_0_0] shadow-black hover:translate-3 hover:bg-yellow-200 hover:shadow-none focus:ring-2 focus:ring-yellow-300 focus:outline-hidden sm:p-6 dark:border-white dark:bg-gray-900 dark:text-white dark:shadow-white dark:hover:bg-yellow-700 dark:focus:ring-yellow-600"
      >
        <span className="inline-flex items-center gap-1.5">
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="size-4"
          >
            <path
              fillRule="evenodd"
              d="M4 1.75a.75.75 0 0 1 1.5 0V3h5V1.75a.75.75 0 0 1 1.5 0V3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2V1.75ZM4.5 6a1 1 0 0 0-1 1v4.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-7Z"
              clipRule="evenodd"
            />
          </svg>
          {" "}
          <time dateTime="2025-04-01" className="text-xs/none font-semibold uppercase">
            {date}
          </time>
        </span>
        <h3 className="mt-1 text-xl font-semibold">{title}</h3>
        <p className="mt-2 line-clamp-2 text-pretty">{description}</p>
      </a>
    </div>
  )
}
