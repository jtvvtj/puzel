export interface CheckboxWithCustomColorsProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxWithCustomColors({ className }: CheckboxWithCustomColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input
        type="checkbox"
        defaultChecked
        className="checkbox border-indigo-600 bg-indigo-500 checked:border-orange-500 checked:bg-orange-400 checked:text-orange-800"
      />
    </div>
  )
}
