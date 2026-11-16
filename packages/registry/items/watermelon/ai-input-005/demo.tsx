import { useState } from 'react'
import { AiInput005, type MessageInput } from '@reg/watermelon/ai-input-005/ai-input-005'

export default function Demo() {
  const [messages, setMessages] = useState<MessageInput[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const onSend = (text: string) => {
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'user', content: text }])
    setIsProcessing(true)
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'Claro, aquí tienes un resumen de las ventas del trimestre: crecieron un 18% respecto al anterior.',
        },
      ])
      setIsProcessing(false)
    }, 1200)
  }

  return <AiInput005 messages={messages} onSend={onSend} isProcessing={isProcessing} />
}
