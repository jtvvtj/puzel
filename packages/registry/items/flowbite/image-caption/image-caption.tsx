export interface ImageCaptionProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ImageCaption({ text = "Image caption", className }: ImageCaptionProps) {
  return (
    <figure className={className ? "max-w-lg " + className : "max-w-lg"}>
      <img
        className="h-auto max-w-full rounded-lg"
        src="https://flowbite.com/docs/images/examples/image-3@2x.jpg"
        alt="image description"
      />
      <figcaption className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
        {text}
      </figcaption>
    </figure>
  )
}
