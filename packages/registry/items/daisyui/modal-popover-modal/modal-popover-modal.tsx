export interface ModalPopoverModalProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ModalPopoverModal({ title = "Hello!", description = "Press ESC key or click the button below to close", buttonText = "Open", className }: ModalPopoverModalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* The button's popovertarget attribute points to the modal's ID. ID must be unique for each modal */}
      <button className="btn" popoverTarget="my-modal-1">{buttonText}</button>
      <div className="modal" id="my-modal-1" popover="">
        <div className="modal-box">
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="py-4">{description}</p>
          <div className="modal-action">
            <button popoverTarget="my-modal-1" popoverTargetAction="hide">close</button>
          </div>
        </div>
      </div>
    </div>
  )
}
