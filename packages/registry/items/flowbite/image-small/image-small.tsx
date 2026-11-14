export interface ImageSmallProps {
  /** Clase CSS */
  className?: string
}

export function ImageSmall({ className }: ImageSmallProps) {
  return (
    <img
      className={className ? "h-auto max-w-xs " + className : "h-auto max-w-xs"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
