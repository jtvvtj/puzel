export interface Carousel2Props {
  /** Clase CSS */
  className?: string
}

export function Carousel2({ className }: Carousel2Props) {
  return (
    <div className={className ? "relative w-full flex gap-4 py-6 overflow-x-auto " + className : "relative w-full flex gap-4 py-6 overflow-x-auto"}>
      <img
        src="https://picsum.photos/seed/mamba37/241/361"
        alt="Image 1"
        className="h-48 aspect-video rounded-xs object-cover object-center bg-gray-500"
      />
      {" "}
      <img
        src="https://picsum.photos/seed/mamba38/241/361"
        alt="Image 2"
        className="h-48 aspect-video rounded-xs object-cover object-center bg-gray-500"
      />
      {" "}
      <img
        src="https://picsum.photos/seed/mamba39/241/361"
        alt="Image 3"
        className="h-48 aspect-video rounded-xs object-cover object-center bg-gray-500"
      />
      {" "}
      <img
        src="https://picsum.photos/seed/mamba40/241/361"
        alt="Image 4"
        className="h-48 aspect-video rounded-xs object-cover object-center bg-gray-500"
      />
      {" "}
      <img
        src="https://picsum.photos/seed/mamba41/241/361"
        alt="Image 5"
        className="h-48 aspect-video rounded-xs object-cover object-center bg-gray-500"
      />
    </div>
  )
}
