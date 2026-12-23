/** Si un visor se cae con un documento raro, se cae solo él: lo que está sin guardar en las otras pestañas sigue ahí. */
import { Component, type ReactNode } from 'react'

export class Cuidado extends Component<{ aviso: ReactNode; children: ReactNode }, { mal: boolean }> {
  override state = { mal: false }
  static getDerivedStateFromError = () => ({ mal: true })
  override render() {
    return this.state.mal ? this.props.aviso : this.props.children
  }
}
