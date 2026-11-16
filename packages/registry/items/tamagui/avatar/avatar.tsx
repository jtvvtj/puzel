import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Avatar, Text } from 'tamagui'

export type TamaguiAvatarProps = {
  image?: string
  initials?: string
  size?: number
  circular?: boolean
}

/** Avatar de Tamagui con imagen y respaldo de iniciales mientras carga o si falla. */
export function TamaguiAvatar({
  image = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=80',
  initials = 'CR',
  size = 64,
  circular = true,
}: TamaguiAvatarProps) {
  return (
    <TamaguiRoot alignItems="center">
      <Avatar circular={circular} size={size} borderRadius={circular ? undefined : 12}>
        {image ? <Avatar.Image src={image} width={size} height={size} alt={initials} /> : null}
        <Avatar.Fallback backgroundColor="color-5" alignItems="center" justifyContent="center">
          <Text fontSize={Math.round(size * 0.36)} fontWeight="700" color="color">
            {initials}
          </Text>
        </Avatar.Fallback>
      </Avatar>
    </TamaguiRoot>
  )
}
