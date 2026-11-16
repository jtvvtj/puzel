export interface AvatarBorderedProps {
  /** Clase CSS */
  className?: string
}

export function AvatarBordered({ className }: AvatarBorderedProps) {
  return (
    <img
      className={className ? "w-10 h-10 p-1 rounded-full ring-2 ring-gray-300 dark:ring-gray-500 " + className : "w-10 h-10 p-1 rounded-full ring-2 ring-gray-300 dark:ring-gray-500"}
      src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
      alt="Bordered avatar"
    />
  )
}
