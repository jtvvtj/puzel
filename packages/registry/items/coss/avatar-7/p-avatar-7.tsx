import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@reg/coss/avatar/avatar";

export function Avatar7({
  src = "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=128&h=128&dpr=2&q=80",
  fallback = "LT",
  online = true,
}: {
  src?: string;
  fallback?: string;
  online?: boolean;
}) {
  return (
    <div className="relative">
      <Avatar>
        <AvatarImage alt="Usuario" src={src} />
        <AvatarFallback>{fallback}</AvatarFallback>
      </Avatar>
      <span className="sr-only">{online ? "En línea" : "Desconectado"}</span>
      <span
        aria-hidden="true"
        className={`absolute end-0 bottom-0 size-2 rounded-full outline-2 outline-background ${online ? "bg-emerald-500" : "bg-muted-foreground"}`}
      />
    </div>
  );
}
