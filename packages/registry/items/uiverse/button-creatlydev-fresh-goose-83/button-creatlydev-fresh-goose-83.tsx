import type { CSSProperties } from "react"

export interface ButtonCreatlydevFreshGoose83Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonCreatlydevFreshGoose83({ text = "A", className }: ButtonCreatlydevFreshGoose83Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-creatlydev-fresh-goose-83 " + className : "puzel-uiverse-button-creatlydev-fresh-goose-83"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <p className="button__text">
          <span style={{ "--index": "0" } as CSSProperties}>{text}</span>
          {" "}
          <span style={{ "--index": "1" } as CSSProperties}>W</span>
          {" "}
          <span style={{ "--index": "2" } as CSSProperties}>E</span>
          {" "}
          <span style={{ "--index": "3" } as CSSProperties}>S</span>
          {" "}
          <span style={{ "--index": "4" } as CSSProperties}>O</span>
          {" "}
          <span style={{ "--index": "5" } as CSSProperties}>M</span>
          {" "}
          <span style={{ "--index": "6" } as CSSProperties}>E</span>
          {" "}
          <span style={{ "--index": "7" } as CSSProperties} />
          {" "}
          <span style={{ "--index": "8" } as CSSProperties}>C</span>
          {" "}
          <span style={{ "--index": "9" } as CSSProperties}>S</span>
          {" "}
          <span style={{ "--index": "10" } as CSSProperties}>S</span>
          {" "}
          <span style={{ "--index": "11" } as CSSProperties} />
          {" "}
          <span style={{ "--index": "12" } as CSSProperties}>B</span>
          {" "}
          <span style={{ "--index": "13" } as CSSProperties}>U</span>
          {" "}
          <span style={{ "--index": "14" } as CSSProperties}>T</span>
          {" "}
          <span style={{ "--index": "15" } as CSSProperties}>T</span>
          {" "}
          <span style={{ "--index": "16" } as CSSProperties}>O</span>
          {" "}
          <span style={{ "--index": "17" } as CSSProperties}>N</span>
        </p>
        <div className="button__circle">
          <svg
            viewBox="0 0 14 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="button__icon"
            width="14"
          >
            <path
              d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
              fill="currentColor"
            />
          </svg>
          {" "}
          <svg
            viewBox="0 0 14 15"
            fill="none"
            width="14"
            xmlns="http://www.w3.org/2000/svg"
            className="button__icon button__icon--copy"
          >
            <path
              d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
              fill="currentColor"
            />
          </svg>
        </div>
      </button>
    </div>
  )
}
