export interface CtaAProps {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function CtaA({ title = "Slow-carb next level shoindxgoitch ethical authentic, scenester sriracha forage.", buttonText = "Button", className }: CtaAProps) {
  return (
    <section className={className ? "text-gray-600 body-font " + className : "text-gray-600 body-font"}>
      <div className="container px-5 py-24 mx-auto">
        <div className="lg:w-2/3 flex flex-col sm:flex-row sm:items-center items-start mx-auto">
          <h1 className="grow sm:pr-16 text-2xl font-medium title-font text-gray-900">{title}</h1>
          <button className="shrink-0 text-white bg-indigo-500 border-0 py-2 px-8 focus:outline-hidden hover:bg-indigo-600 rounded-sm text-lg mt-10 sm:mt-0">
            {buttonText}
          </button>
        </div>
      </div>
    </section>
  )
}
