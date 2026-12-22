export interface FormAndrewDemchenk0YellowCheetah66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAndrewDemchenk0YellowCheetah66({ text = "Submit", className }: FormAndrewDemchenk0YellowCheetah66Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-andrew-demchenk0-yellow-cheetah-66 " + className : "puzel-uiverse-form-andrew-demchenk0-yellow-cheetah-66"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="subscribe-form">
        <input type="email" placeholder="example@mail.com" className="subscribe-input" />
        {" "}
        <button className="subscribe-btn">{text}</button>
      </form>
    </div>
  )
}
