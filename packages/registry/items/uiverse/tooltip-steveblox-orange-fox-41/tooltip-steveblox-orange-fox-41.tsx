export interface TooltipStevebloxOrangeFox41Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipStevebloxOrangeFox41({ text = "Lorem ipsum dolor sit amet consectetur adipisicing elit.", className }: TooltipStevebloxOrangeFox41Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-steveblox-orange-fox-41 " + className : "puzel-uiverse-tooltip-steveblox-orange-fox-41"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip"><p className="title">Title</p><p className="content">{text}</p></span>
        {" "}
        <span className="text">Material Design Tooltip</span>
      </div>
    </div>
  )
}
