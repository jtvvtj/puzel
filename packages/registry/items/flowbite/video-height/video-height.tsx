export interface VideoHeightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoHeight({ text = "Your browser does not support the video tag.", className }: VideoHeightProps) {
  return (
    <video className={className ? "h-80 " + className : "h-80"} controls>
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
