export interface Cards2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Cards2({ title = "Lorem, ipsum dolor.", description = "Lorem ipsum dolor sit amet consectetur, adipisicing elit. Magni reiciendis sequi ipsam incidunt.", className }: Cards2Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href="#" className="block">
        <img
          alt=""
          src="https://images.unsplash.com/photo-1605721911519-3dfeb3be25e7?auto=format&fit=crop&q=80&w=1160"
          className="h-64 w-full object-cover sm:h-80 lg:h-96"
        />
        <h3 className="mt-4 text-lg font-bold text-gray-900 sm:text-xl">{title}</h3>
        <p className="mt-2 max-w-sm text-gray-700">{description}</p>
      </a>
    </div>
  )
}
