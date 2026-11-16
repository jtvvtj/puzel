export interface TextWhitespaceNormalProps {
  /** Texto */
  text?: string
}

export function TextWhitespaceNormal({ text = "This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text." }: TextWhitespaceNormalProps) {
  return <><p className="text-gray-500 whitespace-normal dark:text-gray-400">{text}</p><p /></>
}
