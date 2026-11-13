import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@reg/shadcn/message/message"
import { Bubble, BubbleContent } from "@reg/shadcn/bubble/bubble"

function Initials({ children, className }: { children: string; className?: string }) {
  return (
    <span className={"grid size-8 place-items-center text-xs font-semibold " + (className ?? "")}>
      {children}
    </span>
  )
}

export default function MessageDemo() {
  return (
    <MessageGroup className="w-full max-w-md gap-4">
      <Message>
        <MessageAvatar>
          <Initials className="bg-sky-500 text-white">AR</Initials>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Andrés Rojas</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>
              Ya quedó lista la integración con pagos. ¿Puedes probar el flujo de compra?
            </BubbleContent>
          </Bubble>
          <MessageFooter>10:42</MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar>
          <Initials className="bg-violet-500 text-white">TÚ</Initials>
        </MessageAvatar>
        <MessageContent>
          <Bubble>
            <BubbleContent>¡Genial! La pruebo ahora mismo y te cuento.</BubbleContent>
          </Bubble>
          <MessageFooter>Leído · 10:44</MessageFooter>
        </MessageContent>
      </Message>
      <Message>
        <MessageAvatar>
          <Initials className="bg-sky-500 text-white">AR</Initials>
        </MessageAvatar>
        <MessageContent>
          <Bubble variant="ghost">
            <BubbleContent>
              Recuerda usar la tarjeta de prueba 4242 4242 4242 4242 👍
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}
