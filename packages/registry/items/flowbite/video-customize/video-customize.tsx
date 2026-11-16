export interface VideoCustomizeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VideoCustomize({ text = "Your browser does not support the video tag.", className }: VideoCustomizeProps) {
  return (
    <video
      className={className ? "w-full h-auto max-w-full border border-gray-200 rounded-lg dark:border-gray-700 " + className : "w-full h-auto max-w-full border border-gray-200 rounded-lg dark:border-gray-700"}
      controls
    >
      <source src="https://flowbite.com/docs/videos/flowbite.mp4" type="video/mp4" />
      {" "}
      {text}
    </video>
  )
}
