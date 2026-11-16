export interface VideoAutoplayProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoAutoplay({ text = "Your browser does not support the video tag.", className }: VideoAutoplayProps) {
  return (
    <video className={className ? "w-full " + className : "w-full"} autoPlay controls>
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
