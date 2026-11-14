export interface CallToAction3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function CallToAction3({ title = "Get Our Updates", description = "Find out about events and other news", buttonText = "Subscribe", className }: CallToAction3Props) {
  return (
    <div
      className={className ? "w-full bg-gray-500 " + className : "w-full bg-gray-500"}
      style={{ backgroundImage: "url('https://picsum.photos/seed/mamba21/640/480')", backgroundPosition: "center center", backgroundBlendMode: "multiply", backgroundSize: "cover" }}
    >
      <div className="container flex flex-col flex-wrap content-center justify-center p-4 py-20 mx-auto md:p-10">
        <h1 className="text-5xl antialiased font-semibold leading-none text-center text-custom-light">
          {title}
        </h1>
        <p className="pt-2 pb-8 text-xl antialiased text-center text-custom-light">{description}</p>
        <div className="flex flex-row">
          <input
            type="text"
            className="w-3/5 p-3 rounded-l-lg sm:w-2/3"
            placeholder="example@email.com"
          />
          {" "}
          <button
            className="w-2/5 p-3 font-semibold rounded-r-lg sm:w-1/3 bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            type="button"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  )
}
