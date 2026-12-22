export interface SwitchRatinaxLuckyPuma4Props {
  /** Clase CSS */
  className?: string
}

export function SwitchRatinaxLuckyPuma4({ className }: SwitchRatinaxLuckyPuma4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-ratinax-lucky-puma-4 " + className : "puzel-uiverse-switch-ratinax-lucky-puma-4"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" className="input" />
        {" "}
        <span className="slider" />
      </label>
    </div>
  )
}
