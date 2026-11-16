export interface ImageMediumProps {
  /** Clase CSS */
  className?: string
}

export function ImageMedium({ className }: ImageMediumProps) {
  return (
    <img
      className={className ? "h-auto max-w-md " + className : "h-auto max-w-md"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
