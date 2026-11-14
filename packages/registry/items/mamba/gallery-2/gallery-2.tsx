export interface Gallery2Props {
  /** Clase CSS */
  className?: string
}

export function Gallery2({ className }: Gallery2Props) {
  return (
    <section className={className ? "py-6 bg-gray-100 dark:bg-gray-800 " + className : "py-6 bg-gray-100 dark:bg-gray-800"}>
      <div className="container flex flex-col justify-center p-4 mx-auto">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4 sm:grid-cols-2">
          <img
            src="https://picsum.photos/seed/mamba60/300/300"
            className="object-cover w-full bg-gray-500 aspect-square"
          />
          {" "}
          <img
            src="https://picsum.photos/seed/mamba61/300/300"
            className="object-cover w-full bg-gray-500 aspect-square"
          />
          {" "}
          <img
            src="https://picsum.photos/seed/mamba62/300/300"
            className="object-cover w-full bg-gray-500 aspect-square"
          />
          {" "}
          <img
            src="https://picsum.photos/seed/mamba63/300/300"
            className="object-cover w-full bg-gray-500 aspect-square"
          />
        </div>
      </div>
    </section>
  )
}
