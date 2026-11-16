export interface ImageRounded2Props {
  /** Clase CSS */
  className?: string
}

export function ImageRounded2({ className }: ImageRounded2Props) {
  return (
    <img
      className={className ? "rounded-full w-96 h-96 " + className : "rounded-full w-96 h-96"}
      src="https://flowbite.com/docs/images/examples/image-4@2x.jpg"
      alt="image description"
    />
  )
}
