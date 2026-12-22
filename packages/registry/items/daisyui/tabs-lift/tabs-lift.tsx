export interface TabsLiftProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TabsLift({ text = "Tab 1", className }: TabsLiftProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div role="tablist" className="tabs tabs-lift">
        <a role="tab" className="tab">{text}</a>
        {" "}
        <a role="tab" className="tab tab-active">Tab 2</a>
        {" "}
        <a role="tab" className="tab">Tab 3</a>
      </div>
    </div>
  )
}
