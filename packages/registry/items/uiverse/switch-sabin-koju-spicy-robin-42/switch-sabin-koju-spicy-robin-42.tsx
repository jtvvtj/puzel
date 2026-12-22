export interface SwitchSabinKojuSpicyRobin42Props {
  /** Clase CSS */
  className?: string
}

export function SwitchSabinKojuSpicyRobin42({ className }: SwitchSabinKojuSpicyRobin42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-sabin-koju-spicy-robin-42 " + className : "puzel-uiverse-switch-sabin-koju-spicy-robin-42"}
      style={{ display: "contents" }}
    >
      <div className="switch">
        <input role="switch" type="checkbox" className="switch-input" id="switchId" />
        {" "}
        <label className="switch-input-label" />
      </div>
    </div>
  )
}
