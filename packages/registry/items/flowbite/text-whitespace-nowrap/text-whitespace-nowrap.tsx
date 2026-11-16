export interface TextWhitespaceNowrapProps {
  /** Texto */
  text?: string
}

export function TextWhitespaceNowrap({ text = "This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text." }: TextWhitespaceNowrapProps) {
  return <><p className="text-gray-500 whitespace-nowrap dark:text-gray-400">{text}</p><p /></>
}
