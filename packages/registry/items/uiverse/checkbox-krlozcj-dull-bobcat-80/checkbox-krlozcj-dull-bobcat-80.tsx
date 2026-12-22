export interface CheckboxKrlozcjDullBobcat80Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxKrlozcjDullBobcat80({ className }: CheckboxKrlozcjDullBobcat80Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-krlozcj-dull-bobcat-80 " + className : "puzel-uiverse-checkbox-krlozcj-dull-bobcat-80"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="checkmark">
          <svg xmlns="http://www.w3.org/2000/svg" className="ionicon" viewBox="0 0 512 512">
            <title>Checkmark</title>
            <path
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="32"
              d="M416 128L192 384l-96-96"
            />
          </svg>
        </div>
      </label>
    </div>
  )
}
