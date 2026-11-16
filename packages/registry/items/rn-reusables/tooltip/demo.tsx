import { View } from 'react-native-web'
import { Tooltip, TooltipContent, TooltipTrigger } from '@reg/rn-reusables/tooltip/tooltip'
import { Button } from '@reg/rn-reusables/button/button'

export default function TooltipDemo() {
  return (
    <View style={{ height: 180, width: 320, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Tooltip defaultOpen>
        <TooltipTrigger>
          <Button variant="outline">Pasa el cursor</Button>
        </TooltipTrigger>
        <TooltipContent>Añadir a la biblioteca</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger>
          <Button variant="secondary">Abajo</Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Se abre hacia abajo</TooltipContent>
      </Tooltip>
    </View>
  )
}
