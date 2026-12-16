export interface Cards7Props {
  /** Texto */
  text?: string
  /** Imagen (URL) */
  image?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function Cards7({ text = "Branding / Signage", image = "https://images.unsplash.com/photo-1588515724527-074a7a56616c?auto=format&fit=crop&q=80&w=1160", href = "#", className }: Cards7Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="block">
        <img
          alt=""
          src={image}
          className="h-56 w-full rounded-se-3xl rounded-es-3xl object-cover sm:h-64 lg:h-72"
        />
        <div className="mt-4 sm:flex sm:items-center sm:justify-center sm:gap-4">
          <strong className="font-medium">Company Name</strong>
          {" "}
          <span className="hidden sm:block sm:h-px sm:w-8 sm:bg-yellow-500" />
          <p className="mt-0.5 opacity-50 sm:mt-0">{text}</p>
        </div>
      </a>
    </div>
  )
}
