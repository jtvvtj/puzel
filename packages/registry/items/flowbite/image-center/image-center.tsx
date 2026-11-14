export interface ImageCenterProps {
  /** Clase CSS */
  className?: string
}

export function ImageCenter({ className }: ImageCenterProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg mx-auto " + className : "h-auto max-w-lg mx-auto"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
