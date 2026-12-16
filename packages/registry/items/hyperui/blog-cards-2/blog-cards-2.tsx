export interface BlogCards2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function BlogCards2({ title = "Finding the Journey to Mordor", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Recusandae dolores, possimus pariatur animi temporibus nesciunt praesentium dolore sed nulla ipsum eveniet corporis quidem, mollitia itaque minus soluta, voluptates neque explicabo tempora nisi culpa eius atque dignissimos. Molestias explicabo corporis voluptatem?", image = "https://images.unsplash.com/photo-1631451095765-2c91616fc9e6?auto=format&fit=crop&q=80&w=1160", href = "#", className }: BlogCards2Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="group">
        <img
          alt=""
          src={image}
          className="h-56 w-full rounded-xl object-cover shadow-xl transition group-hover:grayscale-50 dark:shadow-gray-700/25"
        />
        <div className="p-4">
          <a href={href}><h3 className="text-lg font-medium text-gray-900 dark:text-white">{title}</h3></a>
          <p className="mt-2 line-clamp-3 text-sm/relaxed text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
      </article>
    </div>
  )
}
