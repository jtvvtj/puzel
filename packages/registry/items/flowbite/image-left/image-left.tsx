export interface ImageLeftProps {
  /** Clase CSS */
  className?: string
}

export function ImageLeft({ className }: ImageLeftProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg " + className : "h-auto max-w-lg"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
