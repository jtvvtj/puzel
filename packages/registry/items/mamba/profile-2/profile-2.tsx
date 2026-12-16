export interface Profile2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Clase CSS */
  className?: string
}

export function Profile2({ title = "Leroy Jenkins", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Reprehenderit, eligendi dolorum sequi illum qui unde aspernatur non deserunt", image = "https://picsum.photos/seed/mamba67/200/200", className }: Profile2Props) {
  return (
    <div className={className ? "flex flex-col max-w-md p-6 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex flex-col max-w-md p-6 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <img
        className="shrink-0 object-cover h-64 rounded-xs sm:h-96 bg-gray-500 aspect-square"
        src={image}
        alt=""
      />
      <div className="">
        <h2 className="text-xl font-semibold">{title}</h2>
        <span className="block pb-2 text-sm text-gray-600 dark:text-gray-400">CTO of Company Inc.</span>
        <p className="">{description}</p>
      </div>
    </div>
  )
}
