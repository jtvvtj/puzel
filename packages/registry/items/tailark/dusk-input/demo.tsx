import { Input } from './input'

export default function Demo() {
  return (
    <div className="grid w-full max-w-sm gap-3 p-6">
      <Input type="text" placeholder="Nombre completo" />
      <Input type="email" placeholder="tu@correo.com" />
      <Input type="password" placeholder="Contraseña" />
      <Input disabled placeholder="Campo deshabilitado" />
    </div>
  )
}
