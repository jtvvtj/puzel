export interface DividerWithColorsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DividerWithColors({ text = "Secondary", className }: DividerWithColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-full flex-col">
        <div className="divider">Default</div>
        <div className="divider divider-neutral">Neutral</div>
        <div className="divider divider-primary">Primary</div>
        <div className="divider divider-secondary">{text}</div>
        <div className="divider divider-accent">Accent</div>
        <div className="divider divider-success">Success</div>
        <div className="divider divider-warning">Warning</div>
        <div className="divider divider-info">Info</div>
        <div className="divider divider-error">Error</div>
      </div>
    </div>
  )
}
