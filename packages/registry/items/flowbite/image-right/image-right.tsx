export interface ImageRightProps {
  /** Clase CSS */
  className?: string
}

export function ImageRight({ className }: ImageRightProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg ms-auto " + className : "h-auto max-w-lg ms-auto"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
