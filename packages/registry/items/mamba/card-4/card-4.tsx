export interface Card4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Clase CSS */
  className?: string
}

export function Card4({ title = "Facere ipsa nulla corrupti praesentium pariatur architecto", description = "Lorem ipsum dolor sit amet consectetur, adipisicing elit. Repellat, excepturi. Lorem ipsum dolor sit amet consectetur, adipisicing elit. Repellat, excepturi.", image = "https://picsum.photos/seed/mamba29/480/360", className }: Card4Props) {
  return (
    <div className={className ? "max-w-lg p-4 shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "max-w-lg p-4 shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <div className="flex justify-between pb-4 border-bottom">
        <div className="flex items-center">
          <a
            rel="noopener noreferrer"
            href="#"
            className="mb-0 capitalize text-gray-800 dark:text-gray-100"
          >
            Photography
          </a>
        </div>
        <a rel="noopener noreferrer" href="#" className="">See All</a>
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <img
            className="block object-cover object-center w-full rounded-md h-72 bg-gray-500"
            src={image}
            alt=""
          />
          <div className="flex items-center text-xs"><span>6 min ago</span></div>
        </div>
        <div className="space-y-2">
          <a rel="noopener noreferrer" href="#" className="block">
            <h3 className="text-xl font-semibold text-violet-600 dark:text-violet-400">{title}</h3>
          </a>
          <p className="leading-snug text-gray-600 dark:text-gray-400">{description}</p>
        </div>
      </div>
    </div>
  )
}
