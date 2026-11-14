export interface Gallery1Props {
  /** Clase CSS */
  className?: string
}

export function Gallery1({ className }: Gallery1Props) {
  return (
    <section className={className ? "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <div className="container grid grid-cols-2 gap-4 p-4 mx-auto md:grid-cols-4">
        <img
          className="w-full h-full col-span-2 row-span-2 rounded-sm shadow-xs min-h-96 md:col-start-3 md:row-start-1 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba50/301/301"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba51/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba52/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba53/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba54/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba55/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba56/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba57/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full rounded-sm shadow-xs min-h-48 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba58/200/200"
          alt=""
        />
        {" "}
        <img
          className="w-full h-full col-span-2 row-span-2 rounded-sm shadow-xs min-h-96 md:col-start-1 md:row-start-3 bg-gray-500 aspect-square"
          src="https://picsum.photos/seed/mamba59/302/302"
          alt=""
        />
      </div>
    </section>
  )
}
