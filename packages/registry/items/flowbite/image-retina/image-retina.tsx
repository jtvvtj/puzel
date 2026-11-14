export interface ImageRetinaProps {
  /** Clase CSS */
  className?: string
}

export function ImageRetina({ className }: ImageRetinaProps) {
  return (
    <img
      srcSet="https://flowbite.com/docs/images/examples/image-1.jpg 1x, /docs/images/examples/image-1@2x.jpg 2x"
      className={className ? "w-full h-auto max-w-xl rounded-lg " + className : "w-full h-auto max-w-xl rounded-lg"}
      alt="image description"
    />
  )
}
