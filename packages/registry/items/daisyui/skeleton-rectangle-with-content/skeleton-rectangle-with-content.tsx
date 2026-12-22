export interface SkeletonRectangleWithContentProps {
  /** Clase CSS */
  className?: string
}

export function SkeletonRectangleWithContent({ className }: SkeletonRectangleWithContentProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-52 flex-col gap-4">
        <div className="skeleton h-32 w-full" />
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-full" />
      </div>
    </div>
  )
}
