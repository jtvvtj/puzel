export interface ModalPopoverModalClosesWhenClickedProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ModalPopoverModalClosesWhenClicked({ title = "Hello!", description = "Press ESC key or click the button below to close", buttonText = "Open", className }: ModalPopoverModalClosesWhenClickedProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* The button's popovertarget attribute points to the modal's ID. ID must be unique for each modal */}
      <button className="btn" popoverTarget="my-modal-2">{buttonText}</button>
      <div className="modal" id="my-modal-2" popover="">
        <div className="modal-box">
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="py-4">{description}</p>
        </div>
        <div className="modal-backdrop">
          <button popoverTarget="my-modal-2" popoverTargetAction="hide">close</button>
        </div>
      </div>
    </div>
  )
}
