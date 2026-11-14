export interface InputYaya12085CowardlyJellyfish9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputYaya12085CowardlyJellyfish9({ text = "Picture", className }: InputYaya12085CowardlyJellyfish9Props) {
  return (
    <div className={className ? "grid w-full max-w-xs items-center gap-1.5 " + className : "grid w-full max-w-xs items-center gap-1.5"}>
      <label className="text-sm text-gray-400 font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
        {text}
      </label>
      {" "}
      <input
        id="picture"
        type="file"
        className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-gray-400 file:border-0 file:bg-transparent file:text-gray-600 file:text-sm file:font-medium"
      />
    </div>
  )
}
