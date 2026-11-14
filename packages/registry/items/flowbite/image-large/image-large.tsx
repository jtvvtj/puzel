export interface ImageLargeProps {
  /** Clase CSS */
  className?: string
}

export function ImageLarge({ className }: ImageLargeProps) {
  return (
    <img
      className={className ? "h-auto max-w-xl " + className : "h-auto max-w-xl"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
