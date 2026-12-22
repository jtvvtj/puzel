export interface TabsBorderProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TabsBorder({ text = "Tab 1", className }: TabsBorderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div role="tablist" className="tabs tabs-border">
        <a role="tab" className="tab">{text}</a>
        {" "}
        <a role="tab" className="tab tab-active">Tab 2</a>
        {" "}
        <a role="tab" className="tab">Tab 3</a>
      </div>
    </div>
  )
}
