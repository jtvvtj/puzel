export interface InputMarcos700xHotDragonfly100Props {
  /** Clase CSS */
  className?: string
}

export function InputMarcos700xHotDragonfly100({ className }: InputMarcos700xHotDragonfly100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-marcos700x-hot-dragonfly-100 " + className : "puzel-uiverse-input-marcos700x-hot-dragonfly-100"}
      style={{ display: "contents" }}
    >
      <div className="containerInput"><input placeholder="Type for validate" type="text" /></div>
    </div>
  )
}
