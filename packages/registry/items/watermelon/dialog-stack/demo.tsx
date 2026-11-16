import { DialogStack } from '@reg/watermelon/dialog-stack/dialog-stack'
import {
  Mail01Icon,
  Rocket01Icon,
  Settings01Icon,
  UserAdd01Icon,
} from '@hugeicons/core-free-icons'

export default function Demo() {
  return (
    <DialogStack
      trigger={{ label: 'Invitar al equipo', icon: UserAdd01Icon }}
      stack={[
        {
          id: 'invitar',
          title: 'Invita a tu equipo',
          type: 'form',
          buttonText: 'Enviar invitación',
        },
        {
          id: 'pasos',
          title: 'Próximos pasos',
          type: 'steps',
          steps: [
            { icon: Mail01Icon, text: 'Revisa tu correo y acepta la invitación' },
            { icon: Settings01Icon, text: 'Configura tu perfil y preferencias' },
            { icon: Rocket01Icon, text: 'Crea tu primer proyecto' },
          ],
        },
      ]}
    />
  )
}
