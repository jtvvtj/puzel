export interface Card2Props {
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

export function Card2({ title = "Donec lectus leo", description = "Curabitur luctus erat nunc, sed ullamcorper erat vestibulum eget.", buttonText = "Read more", image = "https://picsum.photos/seed/mamba23/300/300", className }: Card2Props) {
  return (
    <div className={className ? "max-w-xs rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "max-w-xs rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <img
        className="object-cover object-center w-full rounded-t-md h-72 bg-gray-500"
        src={image}
        alt=""
      />
      <div className="flex flex-col justify-between p-6 space-y-8">
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-wide">{title}</h2>
          <p className="text-gray-800 dark:text-gray-100">{description}</p>
        </div>
        <button
          className="flex items-center justify-center w-full p-3 font-semibold tracking-wide rounded-md bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
          type="button"
        >
          {buttonText}
        </button>
      </div>
    </div>
  )
}
