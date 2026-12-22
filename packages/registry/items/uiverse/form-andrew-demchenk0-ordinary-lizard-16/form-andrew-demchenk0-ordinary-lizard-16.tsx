import type { CSSProperties } from "react"

export interface FormAndrewDemchenk0OrdinaryLizard16Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAndrewDemchenk0OrdinaryLizard16({ text = "Submit", className }: FormAndrewDemchenk0OrdinaryLizard16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-andrew-demchenk0-ordinary-lizard-16 " + className : "puzel-uiverse-form-andrew-demchenk0-ordinary-lizard-16"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <ul className="wrapper">
          <li style={{ "--i": "4" } as CSSProperties}>
            <input className="input" type="text" placeholder="Name" required />
          </li>
          <li style={{ "--i": "3" } as CSSProperties}>
            <input className="input" placeholder="Phone number" required name="phone" />
          </li>
          <li style={{ "--i": "2" } as CSSProperties}>
            <input className="input" type="email" placeholder="E-mail" required name="email" />
          </li>
          <button style={{ "--i": "1" } as CSSProperties}>{text}</button>
        </ul>
      </form>
    </div>
  )
}
