export interface BlogCards7Props {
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

export function BlogCards7({ title = "How to position your furniture for positivity", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Recusandae dolores, possimus pariatur animi temporibus nesciunt praesentium dolore sed nulla ipsum eveniet corporis quidem, mollitia itaque minus soluta, voluptates neque explicabo tempora nisi culpa eius atque dignissimos. Molestias explicabo corporis voluptatem?", image = "https://images.unsplash.com/photo-1661956602116-aa6865609028?auto=format&fit=crop&q=80&w=1160", date = "10th Oct 2022", href = "#", className }: BlogCards7Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="relative overflow-hidden rounded-lg shadow-sm transition hover:shadow-lg">
        <img
          alt=""
          src={image}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative bg-linear-to-t from-gray-900/50 to-gray-900/25 pt-32 sm:pt-48 lg:pt-64">
          <div className="p-4 sm:p-6">
            <time dateTime="2022-10-10" className="block text-xs text-white/90">{date}</time>
            {" "}
            <a href={href}><h3 className="mt-0.5 text-lg text-white">{title}</h3></a>
            <p className="mt-2 line-clamp-3 text-sm/relaxed text-white/95">{description}</p>
          </div>
        </div>
      </article>
    </div>
  )
}
