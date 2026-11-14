export interface ImageShadowProps {
  /** Clase CSS */
  className?: string
}

export function ImageShadow({ className }: ImageShadowProps) {
  return (
    <img
      className={className ? "h-auto max-w-xl rounded-lg shadow-xl dark:shadow-gray-800 " + className : "h-auto max-w-xl rounded-lg shadow-xl dark:shadow-gray-800"}
      src="https://flowbite.com/docs/images/examples/image-2@2x.jpg"
      alt="image description"
    />
  )
}
