export interface InputTextInputProps {
  /** Clase CSS */
  className?: string
}

export function InputTextInput({ className }: InputTextInputProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="text" placeholder="Type here" className="input" />
    </div>
  )
}
