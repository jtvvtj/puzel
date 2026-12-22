export interface FooterWithCopyrightTextProps {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function FooterWithCopyrightText({ description = "Copyright © {new Date().getFullYear()} - All right reserved by ACME Industries Ltd", className }: FooterWithCopyrightTextProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <footer className="footer sm:footer-horizontal footer-center bg-base-300 text-base-content p-4">
        <aside><p>{description}</p></aside>
      </footer>
    </div>
  )
}
