export interface Article3Props {
  /** Título */
  title?: string
  /** Fecha */
  date?: string
  /** Clase CSS */
  className?: string
}

export function Article3({ title = "Interdum et malesuada fames ac ante ipsum primis in faucibus?", date = "Feb 12th 2021", className }: Article3Props) {
  return (
    <article className={className ? "max-w-2xl px-6 py-24 mx-auto space-y-16 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "max-w-2xl px-6 py-24 mx-auto space-y-16 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <div className="w-full mx-auto space-y-4">
        <h1 className="text-5xl font-bold leading-none">{title}</h1>
        <div className="flex flex-wrap space-x-2 text-sm text-gray-600 dark:text-gray-400">
          <a className="p-1 hover:underline" rel="noopener noreferrer" href="#">#MambaUI</a>
          {" "}
          <a className="p-1 hover:underline" rel="noopener noreferrer" href="#">#TailwindCSS</a>
          {" "}
          <a className="p-1 hover:underline" rel="noopener noreferrer" href="#">#Angular</a>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          by{" "}
          <a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-violet-600 dark:text-violet-400"
          >
            <span>Leroy Jenkins</span>
          </a>
          {" "}on{" "}
          <time dateTime="2021-02-12 15:34:18-0200">{date}</time>
        </p>
      </div>
      <div className="text-gray-800 dark:text-gray-100">
        <p>Insert the actual text content here...</p>
      </div>
    </article>
  )
}
