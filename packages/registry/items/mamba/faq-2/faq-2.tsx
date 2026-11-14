export interface Faq2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Faq2({ title = "Frequently Asked Questions", description = "Lorem ipsum dolor, sit amet consectetur adipisicing elit. Ratione, fugit? Aspernatur, ullam enim, odit eaque quia rerum ipsum voluptatem consequatur ratione, doloremque debitis? Fuga labore omnis minima, quisquam delectus culpa!", className }: Faq2Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col justify-center p-4 mx-auto md:p-8">
        <p className="p-2 text-sm font-medium tracking-wider text-center uppercase">How it works</p>
        <h2 className="mb-12 text-4xl font-bold leading-none text-center sm:text-5xl">{title}</h2>
        <div className="grid gap-10 md:gap-8 sm:p-3 md:grid-cols-2 lg:px-12 xl:px-32">
          <div>
            <h3 className="font-semibold">Lorem ipsum dolor sit amet.</h3>
            <p className="mt-1 text-gray-600 dark:text-gray-400">{description}</p>
          </div>
          <div>
            <h3 className="font-semibold">Lorem ipsum dolor sit amet.</h3>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Lorem ipsum dolor, sit amet consectetur adipisicing elit. Ratione, fugit? Aspernatur, ullam enim, odit eaque quia rerum ipsum voluptatem consequatur ratione, doloremque debitis? Fuga labore omnis minima, quisquam delectus culpa!
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Lorem ipsum dolor sit amet.</h3>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Lorem ipsum dolor, sit amet consectetur adipisicing elit. Ratione, fugit? Aspernatur, ullam enim, odit eaque quia rerum ipsum voluptatem consequatur ratione, doloremque debitis? Fuga labore omnis minima, quisquam delectus culpa!
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Lorem ipsum dolor sit amet.</h3>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Lorem ipsum dolor, sit amet consectetur adipisicing elit. Ratione, fugit? Aspernatur, ullam enim, odit eaque quia rerum ipsum voluptatem consequatur ratione, doloremque debitis? Fuga labore omnis minima, quisquam delectus culpa!
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
