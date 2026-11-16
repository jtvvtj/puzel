export interface DefaultImageProps {
  /** Clase CSS */
  className?: string
}

export function DefaultImage({ className }: DefaultImageProps) {
  return (
    <img
      className={className ? "h-auto max-w-full " + className : "h-auto max-w-full"}
      src="https://flowbite.com/docs/images/examples/image-1@2x.jpg"
      alt="image description"
    />
  )
}
