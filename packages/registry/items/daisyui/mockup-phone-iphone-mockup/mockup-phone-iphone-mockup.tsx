export interface MockupPhoneIphoneMockupProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MockupPhoneIphoneMockup({ text = "It's Glowtime.", className }: MockupPhoneIphoneMockupProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-phone">
        <div className="mockup-phone-camera" />
        <div className="mockup-phone-display text-white grid place-content-center bg-neutral-900">
          {text}
        </div>
      </div>
    </div>
  )
}
