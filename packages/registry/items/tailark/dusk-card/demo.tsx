import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './card'

export default function Demo() {
  return (
    <div className="flex flex-wrap justify-center gap-4 p-6">
      <Card className="w-72">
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
    </div>
  )
}
