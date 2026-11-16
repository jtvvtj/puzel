export interface VideoResponsiveProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoResponsive({ text = "Your browser does not support the video tag.", className }: VideoResponsiveProps) {
  return (
    <video
      className={className ? "w-full h-auto max-w-full " + className : "w-full h-auto max-w-full"}
      controls
    >
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
