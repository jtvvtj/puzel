export interface InputBurgisimonRottenDolphin78Props {
  /** Clase CSS */
  className?: string
}

export function InputBurgisimonRottenDolphin78({ className }: InputBurgisimonRottenDolphin78Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-burgisimon-rotten-dolphin-78 " + className : "puzel-uiverse-input-burgisimon-rotten-dolphin-78"}
      style={{ display: "contents" }}
    >
      <input placeholder="NAME" type="text" name="text" className="custom-input" />
    </div>
  )
}
