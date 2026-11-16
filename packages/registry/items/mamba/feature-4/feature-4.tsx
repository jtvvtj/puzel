export interface Feature4Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Feature4({ title = "Built to empower every team", className }: Feature4Props) {
  return (
    <section className={className ? "m-4 md:m-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "m-4 md:m-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container mx-auto p-4 my-6 space-y-2 text-center">
        <h2 className="text-5xl font-bold">{title}</h2>
        <p className="text-gray-600 dark:text-gray-400">Libero minima optio qui</p>
      </div>
      <div className="container mx-auto grid justify-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
        <div className="flex flex-col items-center p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-8 h-8 text-violet-600 dark:text-violet-400"
          >
            <path
              fillRule="evenodd"
              d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
              clipRule="evenodd"
            />
          </svg>
          <h3 className="my-3 text-3xl font-semibold">Product</h3>
          <div className="space-y-1 leading-tight">
            <p>Similique quas ea veniam</p>
            <p>Tempore quasi porro</p>
            <p>Blanditiis aut mollitia ex</p>
          </div>
        </div>
      </div>
    </section>
  )
}
