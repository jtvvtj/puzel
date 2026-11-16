export interface LoaderCarlosepccPurpleStarfish41Props {
  /** Clase CSS */
  className?: string
}

export function LoaderCarlosepccPurpleStarfish41({ className }: LoaderCarlosepccPurpleStarfish41Props) {
  return (
    <div className={className ? "loader border-t-2 rounded-full border-yellow-500 bg-yellow-300 animate-spin\naspect-square w-8 flex justify-center items-center text-yellow-700 " + className : "loader border-t-2 rounded-full border-yellow-500 bg-yellow-300 animate-spin\naspect-square w-8 flex justify-center items-center text-yellow-700"}>
      $
    </div>
  )
}
