export interface ImageCardProps {
  /** Texto */
  text?: string
  /** Imagen (URL) */
  image?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ImageCard({ text = "Do you want to get notified when a new component is added to Flowbite?", image = "https://flowbite.s3.amazonaws.com/blocks/marketing-ui/content/content-gallery-3.png", href = "#", className }: ImageCardProps) {
  return (
    <figure className={className ? "relative max-w-sm transition-all duration-300 cursor-pointer filter grayscale hover:grayscale-0 " + className : "relative max-w-sm transition-all duration-300 cursor-pointer filter grayscale hover:grayscale-0"}>
      <a href={href}>
        <img
          className="rounded-lg"
          src={image}
          alt="image description"
        />
      </a>
      <figcaption className="absolute px-4 text-lg text-white bottom-6"><p>{text}</p></figcaption>
    </figure>
  )
}
