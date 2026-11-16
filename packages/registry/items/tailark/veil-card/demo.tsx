import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './card'

export default function Demo() {
  return (
    <div className="flex flex-wrap justify-center gap-4 p-6">
      <Card variant="default" className="w-72">
        <CardHeader>
          <CardTitle>Plan Profesional</CardTitle>
          <CardDescription>Todo lo que necesitas para lanzar tu producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Dominios ilimitados, analíticas en tiempo real y soporte prioritario.</p>
        </CardContent>
        <CardFooter>
          <span className="text-2xl font-semibold">19 €<span className="text-sm font-normal text-muted-foreground">/mes</span></span>
        </CardFooter>
      </Card>
      <Card variant="soft" className="w-72">
        <CardHeader>
          <CardTitle>Plan Equipo</CardTitle>
          <CardDescription>Todo lo que necesitas para lanzar tu producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Dominios ilimitados, analíticas en tiempo real y soporte prioritario.</p>
        </CardContent>
        <CardFooter>
          <span className="text-2xl font-semibold">19 €<span className="text-sm font-normal text-muted-foreground">/mes</span></span>
        </CardFooter>
      </Card>
      <Card variant="mixed" className="w-72">
        <CardHeader>
          <CardTitle>Plan Empresa</CardTitle>
          <CardDescription>Todo lo que necesitas para lanzar tu producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Dominios ilimitados, analíticas en tiempo real y soporte prioritario.</p>
        </CardContent>
        <CardFooter>
          <span className="text-2xl font-semibold">19 €<span className="text-sm font-normal text-muted-foreground">/mes</span></span>
        </CardFooter>
      </Card>
      <Card variant="outline" className="w-72">
        <CardHeader>
          <CardTitle>Plan Inicial</CardTitle>
          <CardDescription>Todo lo que necesitas para lanzar tu producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Dominios ilimitados, analíticas en tiempo real y soporte prioritario.</p>
        </CardContent>
        <CardFooter>
          <span className="text-2xl font-semibold">19 €<span className="text-sm font-normal text-muted-foreground">/mes</span></span>
        </CardFooter>
      </Card>
    </div>
  )
}
