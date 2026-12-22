export interface ModalThatClosesWhenClickedOutsideProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function ModalThatClosesWhenClickedOutside({ title = "Hello!", description = "This modal works with a hidden checkbox!", className }: ModalThatClosesWhenClickedOutsideProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* The button to open modal */}
      <label htmlFor="my_modal_7" className="btn">open modal</label>
      {/* Put this part before </body> tag */}
      <input type="checkbox" id="my_modal_7" className="modal-toggle" />
      <div className="modal" role="dialog">
        <div className="modal-box">
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="py-4">{description}</p>
        </div>
        <label className="modal-backdrop" htmlFor="my_modal_7">Close</label>
      </div>
    </div>
  )
}
