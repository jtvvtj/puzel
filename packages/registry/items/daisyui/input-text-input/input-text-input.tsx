export interface InputTextInputProps {
  /** Clase CSS */
  className?: string
}

export function InputTextInput({ className }: InputTextInputProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="text" placeholder="Type here" className="input" />
    </div>
  )
}
