export interface ImageBlurProps {
  /** Clase CSS */
  className?: string
}

export function ImageBlur({ className }: ImageBlurProps) {
  return (
    <img
      className={className ? "h-auto max-w-lg transition-all duration-300 rounded-lg blur-xs hover:blur-none " + className : "h-auto max-w-lg transition-all duration-300 rounded-lg blur-xs hover:blur-none"}
      src="https://flowbite.s3.amazonaws.com/blocks/marketing-ui/content/content-gallery-3.png"
      alt="image description"
    />
  )
}
