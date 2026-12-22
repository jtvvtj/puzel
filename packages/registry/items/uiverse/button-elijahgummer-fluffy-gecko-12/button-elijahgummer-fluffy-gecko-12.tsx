import type { CSSProperties } from "react"

export interface ButtonElijahgummerFluffyGecko12Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonElijahgummerFluffyGecko12({ text = "C", className }: ButtonElijahgummerFluffyGecko12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-elijahgummer-fluffy-gecko-12 " + className : "puzel-uiverse-button-elijahgummer-fluffy-gecko-12"}
      style={{ display: "contents" }}
    >
      <input className="toggle-checkbox" id="toggle-checkbox" type="checkbox" />
      <label className="button" htmlFor="toggle-checkbox">
        <div className="content">
          <span className="letters">
            <span style={{ "--i": "1" } as CSSProperties} data-label="C">{text}</span>
            {" "}
            <span style={{ "--i": "2" } as CSSProperties} data-label="o">o</span>
            {" "}
            <span style={{ "--i": "3" } as CSSProperties} data-label="p">p</span>
            {" "}
            <span style={{ "--i": "4" } as CSSProperties} data-label="y">y</span>
            {" "}
            <span style={{ "--i": "5" } as CSSProperties} data-label="L">L</span>
            {" "}
            <span style={{ "--i": "6" } as CSSProperties} data-label="i">i</span>
            {" "}
            <span style={{ "--i": "7" } as CSSProperties} data-label="n">n</span>
            {" "}
            <span style={{ "--i": "8" } as CSSProperties} data-label="k">k</span>
          </span>
          <div className="icon-container">
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="none"
              data-slot="icon"
              className="icon"
            >
              <path
                className="bm"
                d="M12.0017 6V4M8.14886 7.40371L6.86328 5.87162M15.864 7.40367L17.1496 5.87158"
              />
              <path
                d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="link"
              />
            </svg>
          </div>
        </div>
      </label>
    </div>
  )
}
