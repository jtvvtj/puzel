export interface InputRodrypaladinBitterCobra27Props {
  /** Clase CSS */
  className?: string
}

export function InputRodrypaladinBitterCobra27({ className }: InputRodrypaladinBitterCobra27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-rodrypaladin-bitter-cobra-27 " + className : "puzel-uiverse-input-rodrypaladin-bitter-cobra-27"}
      style={{ display: "contents" }}
    >
      <div className="box-input">
        <div className="border">
          <input type="text" name="text" className="input" placeholder="Name" />
        </div>
      </div>
    </div>
  )
}
