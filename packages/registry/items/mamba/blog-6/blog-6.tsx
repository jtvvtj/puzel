export interface Blog6Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Blog6({ title = "Partem reprimique an pro", description = "Qualisque erroribus usu at, duo te agam soluta mucius.", className }: Blog6Props) {
  return (
    <section className={className ? "py-6 sm:py-12 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "py-6 sm:py-12 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container p-6 mx-auto space-y-8">
        <div className="space-y-2 text-center">
          <h2 className="text-3xl font-bold">{title}</h2>
          <p className="font-serif text-sm text-gray-600 dark:text-gray-400">{description}</p>
        </div>
        <div className="grid grid-cols-1 gap-x-4 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
          <article className="flex flex-col bg-gray-50 dark:bg-gray-900">
            <a
              rel="noopener noreferrer"
              href="#"
              aria-label="Te nulla oportere reprimique his dolorum"
            >
              <img
                className="object-cover w-full h-52 bg-gray-500"
                alt=""
                src="https://picsum.photos/seed/mamba17/200/200"
              />
              <div className="flex flex-col flex-1 p-6">
                <a
                  rel="noopener noreferrer"
                  href="#"
                  className="text-xs tracking-wider uppercase hover:underline text-violet-600 dark:text-violet-400"
                >
                  Convenire
                </a>
                <h3 className="flex-1 py-2 text-lg font-semibold leading-snug">
                  Te nulla oportere reprimique his dolorum
                </h3>
                <div className="flex flex-wrap justify-between pt-3 space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>June 1, 2020</span>
                  {" "}
                  <span>2.1K views</span>
                </div>
              </div>
            </a>
          </article>
          <article className="flex flex-col bg-gray-50 dark:bg-gray-900">
            <a
              rel="noopener noreferrer"
              href="#"
              aria-label="Te nulla oportere reprimique his dolorum"
            >
              <img
                className="object-cover w-full h-52 bg-gray-500"
                alt=""
                src="https://picsum.photos/seed/mamba18/200/200"
              />
              <div className="flex flex-col flex-1 p-6">
                <a
                  rel="noopener noreferrer"
                  href="#"
                  className="text-xs tracking-wider uppercase hover:underline text-violet-600 dark:text-violet-400"
                >
                  Convenire
                </a>
                <h3 className="flex-1 py-2 text-lg font-semibold leading-snug">
                  Te nulla oportere reprimique his dolorum
                </h3>
                <div className="flex flex-wrap justify-between pt-3 space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>June 2, 2020</span>
                  {" "}
                  <span>2.2K views</span>
                </div>
              </div>
            </a>
          </article>
          <article className="flex flex-col bg-gray-50 dark:bg-gray-900">
            <a
              rel="noopener noreferrer"
              href="#"
              aria-label="Te nulla oportere reprimique his dolorum"
            >
              <img
                className="object-cover w-full h-52 bg-gray-500"
                alt=""
                src="https://picsum.photos/seed/mamba19/200/200"
              />
              <div className="flex flex-col flex-1 p-6">
                <a
                  rel="noopener noreferrer"
                  href="#"
                  className="text-xs tracking-wider uppercase hover:underline text-violet-600 dark:text-violet-400"
                >
                  Convenire
                </a>
                <h3 className="flex-1 py-2 text-lg font-semibold leading-snug">
                  Te nulla oportere reprimique his dolorum
                </h3>
                <div className="flex flex-wrap justify-between pt-3 space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>June 3, 2020</span>
                  {" "}
                  <span>2.3K views</span>
                </div>
              </div>
            </a>
          </article>
          <article className="flex flex-col bg-gray-50 dark:bg-gray-900">
            <a
              rel="noopener noreferrer"
              href="#"
              aria-label="Te nulla oportere reprimique his dolorum"
            >
              <img
                className="object-cover w-full h-52 bg-gray-500"
                alt=""
                src="https://picsum.photos/seed/mamba20/200/200"
              />
              <div className="flex flex-col flex-1 p-6">
                <a
                  rel="noopener noreferrer"
                  href="#"
                  className="text-xs tracking-wider uppercase hover:underline text-violet-600 dark:text-violet-400"
                >
                  Convenire
                </a>
                <h3 className="flex-1 py-2 text-lg font-semibold leading-snug">
                  Te nulla oportere reprimique his dolorum
                </h3>
                <div className="flex flex-wrap justify-between pt-3 space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>June 4, 2020</span>
                  {" "}
                  <span>2.4K views</span>
                </div>
              </div>
            </a>
          </article>
        </div>
      </div>
    </section>
  )
}
