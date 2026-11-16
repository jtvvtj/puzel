import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { Badge } from "./badge";
import { Button } from "./button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./profile-card";

export default function ProfileCardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="flex flex-row items-center gap-4">
        <Avatar className="size-14">
          <AvatarImage src="https://api.dicebear.com/9.x/pixel-art/svg?seed=Luna" alt="Luna" />
          <AvatarFallback>LU</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <CardTitle>Luna Pixel</CardTitle>
          <CardDescription>Maga de nivel 42</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Badge>Hechicería</Badge>
        <Badge variant="secondary">Alquimia</Badge>
        <Badge variant="outline">Gremio Aurora</Badge>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button>Agregar amigo</Button>
        <Button variant="outline">Mensaje</Button>
      </CardFooter>
    </Card>
  );
}
