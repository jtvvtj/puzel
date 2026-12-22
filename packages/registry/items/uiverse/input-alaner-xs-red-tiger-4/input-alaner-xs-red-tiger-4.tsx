export interface InputAlanerXsRedTiger4Props {
  /** Clase CSS */
  className?: string
}

export function InputAlanerXsRedTiger4({ className }: InputAlanerXsRedTiger4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-alaner-xs-red-tiger-4 " + className : "puzel-uiverse-input-alaner-xs-red-tiger-4"}
      style={{ display: "contents" }}
    >
      <input type="text" name="text" className="input" placeholder="Type here..." />
    </div>
  )
}
