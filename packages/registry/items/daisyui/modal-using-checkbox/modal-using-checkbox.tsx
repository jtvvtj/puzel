export interface ModalUsingCheckboxProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function ModalUsingCheckbox({ title = "Hello!", description = "This modal works with a hidden checkbox!", className }: ModalUsingCheckboxProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* The button to open modal */}
      <label htmlFor="my_modal_6" className="btn">open modal</label>
      {/* Put this part before </body> tag */}
      <input type="checkbox" id="my_modal_6" className="modal-toggle" />
      <div className="modal" role="dialog">
        <div className="modal-box">
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="py-4">{description}</p>
          <div className="modal-action"><label htmlFor="my_modal_6" className="btn">Close!</label></div>
        </div>
      </div>
    </div>
  )
}
