export interface SwitchOzgeozkaraa01EvilCheetah7Props {
  /** Clase CSS */
  className?: string
}

export function SwitchOzgeozkaraa01EvilCheetah7({ className }: SwitchOzgeozkaraa01EvilCheetah7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-ozgeozkaraa01-evil-cheetah-7 " + className : "puzel-uiverse-switch-ozgeozkaraa01-evil-cheetah-7"}
      style={{ display: "contents" }}
    >
      <div className="toggle-switch">
        <input className="toggle-input" id="toggle" type="checkbox" />
        {" "}
        <label className="toggle-label" htmlFor="toggle" />
      </div>
    </div>
  )
}
