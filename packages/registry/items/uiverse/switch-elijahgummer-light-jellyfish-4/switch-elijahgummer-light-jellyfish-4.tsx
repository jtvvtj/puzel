export interface SwitchElijahgummerLightJellyfish4Props {
  /** Clase CSS */
  className?: string
}

export function SwitchElijahgummerLightJellyfish4({ className }: SwitchElijahgummerLightJellyfish4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-elijahgummer-light-jellyfish-4 " + className : "puzel-uiverse-switch-elijahgummer-light-jellyfish-4"}
      style={{ display: "contents" }}
    >
      <div className="switch">
        <input id="toggle" type="checkbox" />
        {" "}
        <label className="toggle" htmlFor="toggle"><i /></label>
      </div>
    </div>
  )
}
