export interface Card1Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Etiqueta */
  label?: string
  /** Clase CSS */
  className?: string
}

export function Card1({ title = "Nam maximus purus", description = "Mauris et lorem at elit tristique dignissim et ullamcorper elit. In sed feugiat mi. Etiam ut lacinia dui.", image = "https://picsum.photos/seed/mamba22/300/300", label = "Quisque", className }: Card1Props) {
  return (
    <div className={className ? "max-w-xs p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-50 " + className : "max-w-xs p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-50"}>
      <img
        className="object-cover object-center w-full rounded-md h-72 bg-gray-500"
        src={image}
        alt=""
      />
      <div className="mt-6 mb-2">
        <span className="block text-xs font-medium tracking-widest uppercase text-violet-600 dark:text-violet-400">
          {label}
        </span>
        <h2 className="text-xl font-semibold tracking-wide">{title}</h2>
      </div>
      <p className="text-gray-800 dark:text-gray-100">{description}</p>
    </div>
  )
}
