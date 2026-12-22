export interface ButtonVikas7754HonestFalcon30Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonVikas7754HonestFalcon30({ text = "command", className }: ButtonVikas7754HonestFalcon30Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-vikas7754-honest-falcon-30 " + className : "puzel-uiverse-button-vikas7754-honest-falcon-30"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <button className="btn cmd">
          <svg
            fill="#fff"
            version="1.1"
            id="Capa_1"
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            width="20px"
            height="20px"
            viewBox="0 0 80 80"
            xmlSpace="preserve"
          >
            <g>
              <path d={"M64,48L64,48h-8V32h8c8.836,0,16-7.164,16-16S72.836,0,64,0c-8.837,0-16,7.164-16,16v8H32v-8c0-8.836-7.164-16-16-16\n\t\tS0,7.164,0,16s7.164,16,16,16h8v16h-8l0,0l0,0C7.164,48,0,55.164,0,64s7.164,16,16,16c8.837,0,16-7.164,16-16l0,0v-8h16v7.98\n\t\tc0,0.008-0.001,0.014-0.001,0.02c0,8.836,7.164,16,16,16s16-7.164,16-16S72.836,48.002,64,48z M64,8c4.418,0,8,3.582,8,8\n\t\ts-3.582,8-8,8h-8v-8C56,11.582,59.582,8,64,8z M8,16c0-4.418,3.582-8,8-8s8,3.582,8,8v8h-8C11.582,24,8,20.417,8,16z M16,72\n\t\tc-4.418,0-8-3.582-8-8s3.582-8,8-8l0,0h8v8C24,68.418,20.418,72,16,72z M32,48V32h16v16H32z M64,72c-4.418,0-8-3.582-8-8l0,0v-8\n\t\th7.999c4.418,0,8,3.582,8,8S68.418,72,64,72z"} />
            </g>
          </svg>
          {" "}
          {text}
        </button>
        {" "}
        <a href="https://freecodez.com/post/7jypdpp" className="btn c">C</a>
      </div>
    </div>
  )
}
