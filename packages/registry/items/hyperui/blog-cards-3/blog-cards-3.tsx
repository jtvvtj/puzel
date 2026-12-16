export interface BlogCards3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Clase CSS */
  className?: string
}

export function BlogCards3({ title = "Lorem ipsum dolor sit amet consectetur adipisicing elit.", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Recusandae dolores, possimus pariatur animi temporibus nesciunt praesentium dolore sed nulla ipsum eveniet corporis quidem, mollitia itaque minus soluta, voluptates neque explicabo tempora nisi culpa eius atque dignissimos. Molestias explicabo corporis voluptatem?", image = "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&q=80&w=1160", className }: BlogCards3Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 dark:shadow-gray-700/25">
        <img
          alt=""
          src={image}
          className="h-56 w-full object-cover"
        />
        <div className="p-4 sm:p-6">
          <a href="#"><h3 className="text-lg font-medium text-gray-900 dark:text-white">{title}</h3></a>
          <p className="mt-2 line-clamp-3 text-sm/relaxed text-gray-500 dark:text-gray-400">
            {description}
          </p>
          <a
            href="#"
            className="group mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600"
          >
            Find out more{" "}
            <span
              aria-hidden="true"
              className="block transition-all group-hover:ms-0.5 rtl:rotate-180"
            >
              →
            </span>
          </a>
        </div>
      </article>
    </div>
  )
}
