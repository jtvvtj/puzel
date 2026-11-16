export interface ContentEProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ContentE({ title = "Kickstarter Actually Pinterest Brunch Bitters Occupy", description = "Taxidermy bushwick celiac master cleanse microdosing seitan. Fashion axe four dollar toast truffaut, direct trade kombucha brunch williamsburg keffiyeh gastropub tousled squid meh taiyaki drinking vinegar tacos.", buttonText = "Button", className }: ContentEProps) {
  return (
    <section className={className ? "text-gray-600 body-font " + className : "text-gray-600 body-font"}>
      <div className="container px-5 py-24 mx-auto flex flex-wrap">
        <h2 className="sm:text-3xl text-2xl text-gray-900 font-medium title-font mb-2 md:w-2/5">
          {title}
        </h2>
        <div className="md:w-3/5 md:pl-6">
          <p className="leading-relaxed text-base">{description}</p>
          <div className="flex md:mt-4 mt-6">
            <button className="inline-flex text-white bg-indigo-500 border-0 py-1 px-4 focus:outline-hidden hover:bg-indigo-600 rounded-sm">
              {buttonText}
            </button>
            {" "}
            <a href="" className="text-indigo-500 inline-flex items-center ml-4">
              Learn More{" "}
              <svg
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                className="w-4 h-4 ml-2"
                viewBox="0 0 24 24"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
