export interface ImageRoundedProps {
  /** Clase CSS */
  className?: string
}

export function ImageRounded({ className }: ImageRoundedProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg rounded-lg " + className : "h-auto max-w-lg rounded-lg"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
