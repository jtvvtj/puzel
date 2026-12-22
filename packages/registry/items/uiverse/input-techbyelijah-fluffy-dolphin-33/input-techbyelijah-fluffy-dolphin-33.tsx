export interface InputTechbyelijahFluffyDolphin33Props {
  /** Clase CSS */
  className?: string
}

export function InputTechbyelijahFluffyDolphin33({ className }: InputTechbyelijahFluffyDolphin33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-techbyelijah-fluffy-dolphin-33 " + className : "puzel-uiverse-input-techbyelijah-fluffy-dolphin-33"}
      style={{ display: "contents" }}
    >
      <div className="input-container">
        <input type="text" name="text" className="input" placeholder="Enter text" />
        <div className="highlight" />
      </div>
    </div>
  )
}
