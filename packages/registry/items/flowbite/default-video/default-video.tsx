export interface DefaultVideoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultVideo({ text = "Your browser does not support the video tag.", className }: DefaultVideoProps) {
  return (
    <video className={className ? "w-full " + className : "w-full"} controls>
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
