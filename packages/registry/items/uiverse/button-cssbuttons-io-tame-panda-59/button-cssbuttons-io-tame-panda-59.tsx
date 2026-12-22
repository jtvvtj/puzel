export interface ButtonCssbuttonsIoTamePanda59Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonCssbuttonsIoTamePanda59({ text = "Ukraine", className }: ButtonCssbuttonsIoTamePanda59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-cssbuttons-io-tame-panda-59 " + className : "puzel-uiverse-button-cssbuttons-io-tame-panda-59"}
      style={{ display: "contents" }}
    >
      <button>
        <span className="button-content">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 0H24V24H0z" fill="none" />
            <path
              d="M12.001 4.529c2.349-2.109 5.979-2.039 8.242.228 2.262 2.268 2.34 5.88.236 8.236l-8.48 8.492-8.478-8.492c-2.104-2.356-2.025-5.974.236-8.236 2.265-2.264 5.888-2.34 8.244-.228z"
              fill="currentColor"
            />
          </svg>
          {" "}
          {text}
        </span>
      </button>
    </div>
  )
}
