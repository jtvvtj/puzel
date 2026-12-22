export interface CardArshshaikh06DullNewt33Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardArshshaikh06DullNewt33({ text = "#CECE5A", className }: CardArshshaikh06DullNewt33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-arshshaikh06-dull-newt-33 " + className : "puzel-uiverse-card-arshshaikh06-dull-newt-33"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="palette">
          <div id="color1" className="color"><span>{text}</span></div>
          <div id="color2" className="color"><span>#FFE17B</span></div>
          <div id="color3" className="color"><span>#FD8D14</span></div>
          <div id="color4" className="color"><span>#C51605</span></div>
          <div id="color-code"><div id="color-code-bg" /><div id="color-code-text" /></div>
        </div>
        <div id="footer">
          <div id="bookmarks">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            {" "}
            <span>53421</span>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
          </svg>
        </div>
      </div>
    </div>
  )
}
