export interface BlogCards6Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Imagen (URL) */
  image?: string
  /** Clase CSS */
  className?: string
}

export function BlogCards6({ title = "Finding the right guitar for your style - 5 tips", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Recusandae dolores, possimus pariatur animi temporibus nesciunt praesentium dolore sed nulla ipsum eveniet corporis quidem, mollitia itaque minus soluta, voluptates neque explicabo tempora nisi culpa eius atque dignissimos. Molestias explicabo corporis voluptatem?", buttonText = "Read Blog", image = "https://images.unsplash.com/photo-1609557927087-f9cf8e88de18?auto=format&fit=crop&q=80&w=1160", className }: BlogCards6Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <article className="flex bg-white transition hover:shadow-xl dark:bg-gray-900 dark:shadow-gray-800/25">
        <div className="rotate-180 p-2 [writing-mode:vertical-lr]">
          <time
            dateTime="2022-10-10"
            className="flex items-center justify-between gap-4 text-xs font-bold text-gray-900 uppercase dark:text-white"
          >
            <span>2022</span>
            {" "}
            <span className="w-px flex-1 bg-gray-900/10 dark:bg-white/10" />
            {" "}
            <span>Oct 10</span>
          </time>
        </div>
        <div className="hidden sm:block sm:basis-56">
          <img
            alt=""
            src={image}
            className="aspect-square h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-1 flex-col justify-between">
          <div className="border-s border-gray-900/10 p-4 sm:border-l-transparent sm:p-6 dark:border-white/10">
            <a href="#">
              <h3 className="font-bold text-gray-900 uppercase dark:text-white">{title}</h3>
            </a>
            <p className="mt-2 line-clamp-3 text-sm/relaxed text-gray-700 dark:text-gray-200">
              {description}
            </p>
          </div>
          <div className="sm:flex sm:items-end sm:justify-end">
            <a
              href="#"
              className="block bg-yellow-400 px-5 py-3 text-center text-xs font-bold text-gray-900 uppercase transition hover:bg-yellow-500"
            >
              {buttonText}
            </a>
          </div>
        </div>
      </article>
    </div>
  )
}
