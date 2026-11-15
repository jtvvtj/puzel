import { useRef, useState } from 'react'

import {
  CommentAvatar,
  CommentComposer,
  CommentThread,
  type CommentAuthor,
  type ThreadComment,
  toggleReaction,
  updateComment,
} from '@reg/dashboardblocks/comments/comments'

const now = new Date('2026-03-12T10:00:00Z')
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000)

const lucia: CommentAuthor = { name: 'Lucía Fernández' }
const marcos: CommentAuthor = { name: 'Marcos Ibáñez' }
const sara: CommentAuthor = { name: 'Sara Domínguez' }
const people = [lucia, marcos, sara]

const initialComments: ThreadComment[] = [
  {
    id: 'c1',
    at: minutesAgo(95),
    author: marcos,
    body: 'La caída de conversión del martes coincide con el despliegue del nuevo checkout. @Sara Domínguez ¿puedes revisar los eventos de pago?',
    reactions: [
      { emoji: '👀', count: 2, reacted: false },
      { emoji: '👍', count: 1, reacted: true },
    ],
    replies: [
      {
        id: 'c1-r1',
        at: minutesAgo(62),
        author: sara,
        body: 'Confirmado: el botón de pagar no enviaba el evento en Safari. Lo arreglo hoy.',
        reactions: [{ emoji: '🎉', count: 3, reacted: false }],
      },
      {
        id: 'c1-r2',
        at: minutesAgo(20),
        author: lucia,
        body: 'Perfecto, gracias. Lo anoto en el informe semanal.',
        edited: true,
      },
    ],
  },
  {
    id: 'c2',
    at: minutesAgo(60 * 26),
    author: lucia,
    body: 'Hay que actualizar el objetivo de ingresos del trimestre a 120.000 €.',
    resolved: true,
    replies: [
      {
        id: 'c2-r1',
        at: minutesAgo(60 * 25),
        author: marcos,
        body: 'Hecho, ya está reflejado en el panel.',
      },
    ],
  },
]

export default function Demo() {
  const [comments, setComments] = useState(initialComments)
  const nextId = useRef(0)

  const patch = (id: string, update: (comment: ThreadComment) => ThreadComment | null) =>
    setComments((current) => updateComment(current, id, update))

  return (
    <div className='flex w-full max-w-2xl flex-col gap-2 p-6'>
      <div className='divide-border flex flex-col divide-y'>
        {comments.map((comment) => (
          <CommentThread
            key={comment.id}
            className='py-4'
            comment={comment}
            currentUser={lucia}
            now={now}
            people={people}
            onReply={(body) =>
              patch(comment.id, (item) => ({
                ...item,
                replies: [
                  ...(item.replies ?? []),
                  { id: `${comment.id}-nueva-${++nextId.current}`, at: now, author: lucia, body },
                ],
              }))
            }
            onReact={(commentId, emoji) =>
              patch(commentId, (item) => ({
                ...item,
                reactions: toggleReaction(item.reactions, emoji),
              }))
            }
            onResolve={(resolved) => patch(comment.id, (item) => ({ ...item, resolved }))}
            onEdit={(commentId, body) =>
              patch(commentId, (item) => ({ ...item, body, edited: true }))
            }
            onDelete={(commentId) => patch(commentId, () => null)}
          />
        ))}
      </div>
      <div className='flex gap-3 border-t pt-4'>
        <CommentAvatar author={lucia} className='self-start' />
        <CommentComposer
          className='min-w-0 flex-1'
          people={people}
          placeholder='Escribe un comentario, usa @ para mencionar'
          submitLabel='Comentar'
          onSubmit={(body) =>
            setComments((current) => [
              ...current,
              { id: `nuevo-${++nextId.current}`, at: now, author: lucia, body },
            ])
          }
        />
      </div>
    </div>
  )
}
