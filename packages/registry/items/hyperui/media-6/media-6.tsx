export interface Media6Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Media6({ title = "Title goes here", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Voluptates voluptas distinctio nesciunt quas non animi.", className }: Media6Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <div className="flex flex-row-reverse items-center gap-4">
        <img
          alt=""
          src="https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&q=80&w=1160"
          className="size-20 rounded object-cover"
        />
        <div>
          <h3 className="font-medium text-gray-900 sm:text-lg">{title}</h3>
          <p className="mt-0.5 text-gray-700">{description}</p>
        </div>
      </div>
    </div>
  )
}
