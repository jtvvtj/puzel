export interface ButtonLilarestAfraidFox80Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonLilarestAfraidFox80({ text = "Like", className }: ButtonLilarestAfraidFox80Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-lilarest-afraid-fox-80 " + className : "puzel-uiverse-button-lilarest-afraid-fox-80"}
      style={{ display: "contents" }}
    >
      <button>
        <svg height="32" width="32" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 0H24V24H0z" fill="none" />
          <path d="M16.5 3C19.538 3 22 5.5 22 9c0 7-7.5 11-10 12.5C9.5 20 2 16 2 9c0-3.5 2.5-6 5.5-6C9.36 3 11 4 12 5c1-1 2.64-2 4.5-2z" />
        </svg>
        {" "}
        {text}
      </button>
    </div>
  )
}
