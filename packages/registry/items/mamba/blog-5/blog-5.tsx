export interface Blog5Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Avatar (URL) */
  avatar?: string
  /** Fecha */
  date?: string
  /** Clase CSS */
  className?: string
}

export function Blog5({ title = "Lorem ipsum dolor sit amet", description = "Lorem ipsum dolor sit amet consectetur, adipisicing elit. Quibusdam possimus repellat incidunt odit eligendi mollitia quaerat autem nobis fugiat natus?", buttonText = "javascript", avatar = "https://picsum.photos/seed/mamba16/100/100", date = "April 03, 2021", className }: Blog5Props) {
  return (
    <div className={className ? "relative flex flex-col max-w-2xl p-6 divide-y xl:flex-row xl:divide-y-0 xl:divide-x bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700 " + className : "relative flex flex-col max-w-2xl p-6 divide-y xl:flex-row xl:divide-y-0 xl:divide-x bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700"}>
      <div className="p-3 space-y-1">
        <h3 className="text-3xl font-semibold">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
      </div>
      <div className="flex items-center gap-3 p-3">
        <img
          className="object-cover w-12 h-12 bg-gray-500 rounded-full shadow-sm"
          alt=""
          src={avatar}
        />
        <div className="space-y-1">
          <span className="text-xs">{date}</span>
          <div className="flex flex-wrap gap-3">
            <a
              rel="noopener noreferrer"
              href="#"
              className="inline-block px-2 py-1 text-sm font-semibold rounded-md bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            >
              {buttonText}
            </a>
            {" "}
            <a
              rel="noopener noreferrer"
              href="#"
              className="inline-block px-2 py-1 text-sm font-semibold rounded-md bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            >
              serverless
            </a>
            {" "}
            <a
              rel="noopener noreferrer"
              href="#"
              className="inline-block px-2 py-1 text-sm font-semibold rounded-md bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            >
              aws
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
