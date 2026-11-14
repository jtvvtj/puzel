export interface Feature2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Feature2({ title = "Modern solutions to all kinds of problems", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Non voluptatum rem amet!", buttonText = "Get started", className }: Feature2Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col mx-auto lg:flex-row">
        <div
          className="w-full lg:w-1/3"
          style={{ backgroundImage: "url('https://picsum.photos/seed/mamba43/640/480')", backgroundPosition: "center center", backgroundSize: "cover" }}
        />
        <div className="flex flex-col w-full p-6 lg:w-2/3 md:p-8 lg:p-12">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 mb-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <h2 className="text-3xl font-semibold leading-none">{title}</h2>
          <p className="mt-4 mb-8 text-sm">{description}</p>
          <button className="self-start px-10 py-3 text-lg font-medium rounded-3xl bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
            {buttonText}
          </button>
        </div>
      </div>
    </section>
  )
}
