/** Dejar escrito un cambio para la IA: en el programa va a la terminal; en el navegador, a la conversación. Nunca se envía solo. */
import { useNavigate } from '@tanstack/react-router'
import { useBorrador } from './taller'

export function usePedirle() {
  const ir = useNavigate()
  const escribir = useBorrador((s) => s.escribir)
  return (texto: string) => {
    if (window.puzelEscritorio) return void import('@/escritorio/pedir').then((m) => m.pedirEnTerminal(texto))
    escribir(texto)
    void ir({ to: '/mi' })
  }
}
