export interface VideoMutedProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoMuted({ text = "Your browser does not support the video tag.", className }: VideoMutedProps) {
  return (
    <video className={className ? "w-full " + className : "w-full"} autoPlay muted controls>
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
