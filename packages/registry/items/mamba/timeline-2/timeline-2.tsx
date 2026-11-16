export interface Timeline2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Timeline2({ title = "Earum at ipsa aliquid quis, exercitationem est.", description = "Lorem ipsum dolor sit, amet consectetur adipisicing elit. Similique saepe exercitationem numquam, labore necessitatibus deleniti quasi. Illo porro nihil necessitatibus debitis delectus aperiam, fuga impedit assumenda odit, velit eveniet est.", className }: Timeline2Props) {
  return (
    <ul className={className ? "p-4 lg:p-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-4 lg:p-8 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <li>
        <article>
          <a
            rel="noopener noreferrer"
            href="#"
            className="grid p-4 overflow-hidden md:grid-cols-5 rounded-xl lg:p-6 xl:grid-cols-12 hover:bg-gray-50 dark:hover:bg-gray-900"
          >
            <h3 className="mb-1 ml-8 font-semibold md:col-start-2 md:col-span-4 md:ml-0 xl:col-start-3 xl:col-span-9">
              {title}
            </h3>
            <time
              dateTime=""
              className="row-start-1 mb-1 md:col-start-1 xl:col-span-2 text-gray-600 dark:text-gray-400"
            >
              Oct 13, 2020
            </time>
            <p className="ml-8 md:col-start-2 md:col-span-4 xl:col-start-3 xl:col-span-9 md:ml-0 text-gray-700 dark:text-gray-300">
              {description}
            </p>
          </a>
        </article>
      </li>
      <li>
        <article>
          <a
            rel="noopener noreferrer"
            href="#"
            className="grid p-4 overflow-hidden md:grid-cols-5 rounded-xl lg:p-6 xl:grid-cols-12 hover:bg-gray-50 dark:hover:bg-gray-900"
          >
            <h3 className="mb-1 ml-8 font-semibold md:col-start-2 md:col-span-4 md:ml-0 xl:col-start-3 xl:col-span-9">
              Earum at ipsa aliquid quis, exercitationem est.
            </h3>
            <time
              dateTime=""
              className="row-start-1 mb-1 md:col-start-1 xl:col-span-2 text-gray-600 dark:text-gray-400"
            >
              Oct 13, 2020
            </time>
            <p className="ml-8 md:col-start-2 md:col-span-4 xl:col-start-3 xl:col-span-9 md:ml-0 text-gray-700 dark:text-gray-300">
              Lorem ipsum dolor sit, amet consectetur adipisicing elit. Similique saepe exercitationem numquam, labore necessitatibus deleniti quasi. Illo porro nihil necessitatibus debitis delectus aperiam, fuga impedit assumenda odit, velit eveniet est.
            </p>
          </a>
        </article>
      </li>
      <li>
        <article>
          <a
            rel="noopener noreferrer"
            href="#"
            className="grid p-4 overflow-hidden md:grid-cols-5 rounded-xl lg:p-6 xl:grid-cols-12 hover:bg-gray-50 dark:hover:bg-gray-900"
          >
            <h3 className="mb-1 ml-8 font-semibold md:col-start-2 md:col-span-4 md:ml-0 xl:col-start-3 xl:col-span-9">
              Earum at ipsa aliquid quis, exercitationem est.
            </h3>
            <time
              dateTime=""
              className="row-start-1 mb-1 md:col-start-1 xl:col-span-2 text-gray-600 dark:text-gray-400"
            >
              Oct 13, 2020
            </time>
            <p className="ml-8 md:col-start-2 md:col-span-4 xl:col-start-3 xl:col-span-9 md:ml-0 text-gray-700 dark:text-gray-300">
              Lorem ipsum dolor sit, amet consectetur adipisicing elit. Similique saepe exercitationem numquam, labore necessitatibus deleniti quasi. Illo porro nihil necessitatibus debitis delectus aperiam, fuga impedit assumenda odit, velit eveniet est.
            </p>
          </a>
        </article>
      </li>
      <li>
        <article>
          <a
            rel="noopener noreferrer"
            href="#"
            className="grid p-4 overflow-hidden md:grid-cols-5 rounded-xl lg:p-6 xl:grid-cols-12 hover:bg-gray-50 dark:hover:bg-gray-900"
          >
            <h3 className="mb-1 ml-8 font-semibold md:col-start-2 md:col-span-4 md:ml-0 xl:col-start-3 xl:col-span-9">
              Earum at ipsa aliquid quis, exercitationem est.
            </h3>
            <time
              dateTime=""
              className="row-start-1 mb-1 md:col-start-1 xl:col-span-2 text-gray-600 dark:text-gray-400"
            >
              Oct 13, 2020
            </time>
            <p className="ml-8 md:col-start-2 md:col-span-4 xl:col-start-3 xl:col-span-9 md:ml-0 text-gray-700 dark:text-gray-300">
              Lorem ipsum dolor sit, amet consectetur adipisicing elit. Similique saepe exercitationem numquam, labore necessitatibus deleniti quasi. Illo porro nihil necessitatibus debitis delectus aperiam, fuga impedit assumenda odit, velit eveniet est.
            </p>
          </a>
        </article>
      </li>
    </ul>
  )
}
