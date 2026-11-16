export interface Feature6Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Feature6({ title = "We're not reinventing the wheel", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolor aliquam possimus quas, error esse quos.", buttonText = "Action", className }: Feature6Props) {
  return (
    <section className={className ? "p-4 lg:p-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-4 lg:p-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container mx-auto space-y-12">
        <div className="flex flex-col overflow-hidden rounded-md shadow-xs lg:flex-row">
          <img
            src="https://picsum.photos/seed/mamba46/640/480"
            className="h-80 bg-gray-500 aspect-video"
            alt=""
          />
          <div className="flex flex-col justify-center flex-1 p-6 bg-gray-50 dark:bg-gray-900">
            <span className="text-xs uppercase text-gray-600 dark:text-gray-400">Join, it's free</span>
            <h3 className="text-3xl font-bold">{title}</h3>
            <p className="my-6 text-gray-600 dark:text-gray-400">{description}</p>
            <button className="self-start" type="button">{buttonText}</button>
          </div>
        </div>
        <div className="flex flex-col overflow-hidden rounded-md shadow-xs lg:flex-row-reverse">
          <img
            src="https://picsum.photos/seed/mamba47/640/480"
            className="h-80 bg-gray-500 aspect-video"
            alt=""
          />
          <div className="flex flex-col justify-center flex-1 p-6 bg-gray-50 dark:bg-gray-900">
            <span className="text-xs uppercase text-gray-600 dark:text-gray-400">Join, it's free</span>
            <h3 className="text-3xl font-bold">We're not reinventing the wheel</h3>
            <p className="my-6 text-gray-600 dark:text-gray-400">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolor aliquam possimus quas, error esse quos.
            </p>
            <button className="self-start" type="button">Action</button>
          </div>
        </div>
        <div className="flex flex-col overflow-hidden rounded-md shadow-xs lg:flex-row">
          <img
            src="https://picsum.photos/seed/mamba48/640/480"
            className="h-80 bg-gray-500 aspect-video"
            alt=""
          />
          <div className="flex flex-col justify-center flex-1 p-6 bg-gray-50 dark:bg-gray-900">
            <span className="text-xs uppercase text-gray-600 dark:text-gray-400">Join, it's free</span>
            <h3 className="text-3xl font-bold">We're not reinventing the wheel</h3>
            <p className="my-6 text-gray-600 dark:text-gray-400">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolor aliquam possimus quas, error esse quos.
            </p>
            <button className="self-start" type="button">Action</button>
          </div>
        </div>
      </div>
    </section>
  )
}
