import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@reg/retroui/avatar/avatar"

export default function AvatarDemo() {
  return (
    <div className="flex items-center gap-8">
      <Avatar size="lg">
        <AvatarImage src="https://avatars.githubusercontent.com/u/1?v=4" alt="Ana López" />
        <AvatarFallback>AL</AvatarFallback>
        <AvatarBadge className="bg-green-500" />
      </Avatar>
      <Avatar>
        <AvatarFallback>MR</AvatarFallback>
      </Avatar>
      <AvatarGroup>
        <Avatar>
          <AvatarImage src="https://avatars.githubusercontent.com/u/2?v=4" alt="Carlos" />
          <AvatarFallback>CA</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage src="https://avatars.githubusercontent.com/u/3?v=4" alt="Elena" />
          <AvatarFallback>EL</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+4</AvatarGroupCount>
      </AvatarGroup>
    </div>
  )
}
