export interface TooltipSeyedMohsenMousaviRedPanda0Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipSeyedMohsenMousaviRedPanda0({ text = "Uiverse.io :) Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.", className }: TooltipSeyedMohsenMousaviRedPanda0Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-seyed-mohsen-mousavi-red-panda-0 " + className : "puzel-uiverse-tooltip-seyed-mohsen-mousavi-red-panda-0"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">
          <div className="table center">
            <div className="monitor-wrapper center">
              <div className="monitor center"><p>{text}</p></div>
            </div>
          </div>
        </span>
        {" "}
        <span className="text">Hover Me</span>
      </div>
    </div>
  )
}
