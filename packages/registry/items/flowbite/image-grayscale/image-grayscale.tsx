export interface ImageGrayscaleProps {
  /** Clase CSS */
  className?: string
}

export function ImageGrayscale({ className }: ImageGrayscaleProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg transition-all duration-300 rounded-lg cursor-pointer filter grayscale hover:grayscale-0 " + className : "h-auto max-w-lg transition-all duration-300 rounded-lg cursor-pointer filter grayscale hover:grayscale-0"}
      src="https://flowbite.s3.amazonaws.com/blocks/marketing-ui/content/content-gallery-3.png"
      alt="image description"
    />
  )
}
