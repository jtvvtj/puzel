export interface InputBedirhanArslanStaleFly98Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputBedirhanArslanStaleFly98({ text = "Placeholder", className }: InputBedirhanArslanStaleFly98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-bedirhan-arslan-stale-fly-98 " + className : "puzel-uiverse-input-bedirhan-arslan-stale-fly-98"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="formField"><input required type="text" /> <span>{text}</span></form>
    </div>
  )
}
