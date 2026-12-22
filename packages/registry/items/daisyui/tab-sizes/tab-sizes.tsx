export interface TabSizesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TabSizes({ text = "Xsmall", className }: TabSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div role="tablist" className="tabs tabs-lift tabs-xs">
        <a role="tab" className="tab">{text}</a>
        {" "}
        <a role="tab" className="tab tab-active">Xsmall</a>
        {" "}
        <a role="tab" className="tab">Xsmall</a>
      </div>
      <div role="tablist" className="tabs tabs-lift tabs-sm">
        <a role="tab" className="tab">Small</a>
        {" "}
        <a role="tab" className="tab tab-active">Small</a>
        {" "}
        <a role="tab" className="tab">Small</a>
      </div>
      <div role="tablist" className="tabs tabs-lift">
        <a role="tab" className="tab">Medium</a>
        {" "}
        <a role="tab" className="tab tab-active">Medium</a>
        {" "}
        <a role="tab" className="tab">Medium</a>
      </div>
      <div role="tablist" className="tabs tabs-lift tabs-lg">
        <a role="tab" className="tab">Large</a>
        {" "}
        <a role="tab" className="tab tab-active">Large</a>
        {" "}
        <a role="tab" className="tab">Large</a>
      </div>
      <div role="tablist" className="tabs tabs-lift tabs-xl">
        <a role="tab" className="tab">Xlarge</a>
        {" "}
        <a role="tab" className="tab tab-active">Xlarge</a>
        {" "}
        <a role="tab" className="tab">Xlarge</a>
      </div>
    </div>
  )
}
