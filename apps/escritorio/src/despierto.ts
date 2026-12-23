/**
 * Que el computador no se duerma solo mientras trabajan dos IA. Lo pide la página y se suelta apenas dejan de trabajar, si
 * la página se va o si se corta el motor. No impide apagar la pantalla, cerrar la tapa ni suspenderlo a mano.
 */
export interface Bloqueo { start: (tipo: 'prevent-app-suspension') => number; stop: (id: number) => unknown }
export class Despierto {
  private id: number | null = null
  constructor(private b: Bloqueo) {}
  poner(si: boolean) {
    if (si === (this.id !== null)) return
    if (si) this.id = this.b.start('prevent-app-suspension')
    else {
      this.b.stop(this.id!)
      this.id = null
    }
  }
}
