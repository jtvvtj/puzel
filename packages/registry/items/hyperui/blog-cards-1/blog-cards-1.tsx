export interface BlogCards1Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Fecha */
  date?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function BlogCards1({ title = "How to position your furniture for positivity", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Recusandae dolores, possimus pariatur animi temporibus nesciunt praesentium dolore sed nulla ipsum eveniet corporis quidem, mollitia itaque minus soluta, voluptates neque explicabo tempora nisi culpa eius atque dignissimos. Molestias explicabo corporis voluptatem?", image = "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&q=80&w=1160", date = "10th Oct 2022", href = "#", className }: BlogCards1Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="overflow-hidden rounded-lg shadow-sm transition hover:shadow-lg dark:shadow-gray-700/25">
        <img
          alt=""
          src={image}
          className="h-56 w-full object-cover"
        />
        <div className="bg-white p-4 sm:p-6 dark:bg-gray-900">
          <time dateTime="2022-10-10" className="block text-xs text-gray-500 dark:text-gray-400">
            {date}
          </time>
          {" "}
          <a href={href}><h3 className="mt-0.5 text-lg text-gray-900 dark:text-white">{title}</h3></a>
          <p className="mt-2 line-clamp-3 text-sm/relaxed text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
      </article>
    </div>
  )
}
