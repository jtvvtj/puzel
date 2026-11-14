export interface AvatarPlaceholderInitialsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AvatarPlaceholderInitials({ text = "JL", className }: AvatarPlaceholderInitialsProps) {
  return (
    <div className={className ? "relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600 " + className : "relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600"}>
      <span className="font-medium text-gray-600 dark:text-gray-300">{text}</span>
    </div>
  )
}
