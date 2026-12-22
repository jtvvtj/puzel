export interface ButtonMchaxytEvilParrot13Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMchaxytEvilParrot13({ text = "Create", className }: ButtonMchaxytEvilParrot13Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mchaxyt-evil-parrot-13 " + className : "puzel-uiverse-button-mchaxyt-evil-parrot-13"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="1.25rem"
          height="1.25rem"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        >
          <path d="M12 19v-7m0 0V5m0 7H5m7 0h7" />
        </svg>
        {" "}
        {text}
      </button>
    </div>
  )
}
