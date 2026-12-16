export interface Blog4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Avatar (URL) */
  avatar?: string
  /** Fecha */
  date?: string
  /** Autor */
  author?: string
  /** Clase CSS */
  className?: string
}

export function Blog4({ title = "Sed diam massa, semper a condimentum", description = "Morbi porttitor mi in diam scelerisque commodo. Proin sed laoreet libero. Fusce faucibus porttitor lacus, at blandit mauris blandit eget. Donec facilisis lorem et risus commodo, quis auctor nulla varius. Pellentesque facilisis feugiat turpis, id molestie augue semper quis. Nunc ornare eget est sit amet elementum.", avatar = "https://picsum.photos/seed/mamba15/100/100", date = "Feb 18th 2021", author = "Leroy Jenkins", className }: Blog4Props) {
  return (
    <div className={className ? "max-w-md p-6 overflow-hidden rounded-lg shadow-sm bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "max-w-md p-6 overflow-hidden rounded-lg shadow-sm bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <article className="">
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-4 text-gray-600 dark:text-gray-400">{description}</p>
        <div className="flex items-center mt-8 space-x-4">
          <img
            className="w-10 h-10 rounded-full bg-gray-500"
            src={avatar}
            alt=""
          />
          <div>
            <h3 className="text-sm font-medium">{author}</h3>
            <time dateTime="2021-02-18" className="text-sm text-gray-600 dark:text-gray-400">
              {date}
            </time>
          </div>
        </div>
      </article>
    </div>
  )
}
