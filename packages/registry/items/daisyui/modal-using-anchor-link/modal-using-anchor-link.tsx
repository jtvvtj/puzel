export interface ModalUsingAnchorLinkProps {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function ModalUsingAnchorLink({ title = "Hello!", className }: ModalUsingAnchorLinkProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* The button to open modal */}
      <a href="#my_modal_8" className="btn">open modal</a>
      {/* Put this part before </body> tag */}
      <div className="modal" role="dialog" id="my_modal_8">
        <div className="modal-box">
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="py-4">This modal works with anchor links</p>
          <div className="modal-action"><a href="#" className="btn">Yay!</a></div>
        </div>
      </div>
    </div>
  )
}
