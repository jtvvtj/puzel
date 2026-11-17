import { Avatar } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperAvatarProps = {
  kind?: 'image' | 'text' | 'icon'
  label?: string
  image?: string
  icon?: string
  size?: number
}

/** Avatar de React Native Paper: imagen, iniciales o ícono. */
export function PaperAvatar({
  kind = 'image',
  label = 'CR',
  image = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=80',
  icon = 'account',
  size = 64,
}: PaperAvatarProps) {
  return (
    <PaperRoot style={{ alignItems: 'center' }}>
      {kind === 'image' ? <Avatar.Image size={size} source={{ uri: image }} /> : kind === 'text' ? <Avatar.Text size={size} label={label} /> : <Avatar.Icon size={size} icon={icon} />}
    </PaperRoot>
  )
}
