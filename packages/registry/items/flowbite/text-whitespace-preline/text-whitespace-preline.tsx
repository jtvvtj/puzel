export interface TextWhitespacePrelineProps {
  /** Texto */
  text?: string
}

export function TextWhitespacePreline({ text = "This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text. This is some text." }: TextWhitespacePrelineProps) {
  return <><p className="text-gray-500 whitespace-pre-line dark:text-gray-400">{text}</p><p /></>
}
