export interface CheckboxGalahhadSweetApe100Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxGalahhadSweetApe100({ className }: CheckboxGalahhadSweetApe100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-galahhad-sweet-ape-100 " + className : "puzel-uiverse-checkbox-galahhad-sweet-ape-100"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="ui-checkbox" />
    </div>
  )
}
