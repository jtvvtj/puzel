export interface CardAhkambohQuietRat82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAhkambohQuietRat82({ text = "Get the coolest t-shirts", className }: CardAhkambohQuietRat82Props) {
  return (
    <div
      role="alert"
      className={className ? "max-w-[300px] p-2 bg-indigo-800 rounded-full items-center text-indigo-100 leading-none lg:rounded-full flex lg:inline-flex " + className : "max-w-[300px] p-2 bg-indigo-800 rounded-full items-center text-indigo-100 leading-none lg:rounded-full flex lg:inline-flex"}
    >
      <span className="flex rounded-full bg-indigo-500 uppercase px-2 py-1 text-xs font-bold mr-3">
        New
      </span>
      {" "}
      <span className="font-semibold mr-2 text-left flex-auto">{text}</span>
      {" "}
      <svg
        viewBox="0 0 20 20"
        xmlns="http://www.w3.org/2000/svg"
        className="fill-current opacity-75 h-4 w-4"
      >
        <path d="M12.95 10.707l.707-.707L8 4.343 6.586 5.757 10.828 10l-4.242 4.243L8 15.657l4.95-4.95z" />
      </svg>
    </div>
  )
}
