export interface VideoWidthProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoWidth({ text = "Your browser does not support the video tag.", className }: VideoWidthProps) {
  return (
    <video className={className ? "w-96 " + className : "w-96"} controls>
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
