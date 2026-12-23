/** Lo único que la ventana de Puzel puede pedirle al programa. Corre aislado: la página nunca ve Node ni Electron. */
import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import { rutaParaLinux } from './rutas'
import { sistema } from './sistema'
import type { AlProceso, DelProceso, Escritorio } from '../../studio/src/escritorio/protocolo'

let puerto: MessagePort | null = null
const espera: AlProceso[] = []
const oyen = new Set<(m: DelProceso) => void>()
ipcRenderer.on('terminales', (e) => {
  puerto = e.ports[0]!
  puerto.onmessage = (x) => oyen.forEach((f) => f(x.data as DelProceso))
  espera.splice(0).forEach((m) => puerto!.postMessage(m))
})
const puente: Escritorio = {
  windows: process.platform === 'win32' ? Number(process.getSystemVersion().split('.')[2]) : 0,
  enviar: (m) => (puerto ? puerto.postMessage(m) : void espera.push(m)),
  alRecibir: (f) => (oyen.add(f), () => void oyen.delete(f)),
  ventana: (que) => ipcRenderer.send('ventana', que),
  ocupado: (que) => ipcRenderer.send('ocupado', que),
  despierto: (si) => ipcRenderer.send('despierto', si),
  alCerrar: (f) => {
    const g = (_: IpcRendererEvent, que: string[]) => f(que)
    ipcRenderer.on('por-cerrar', g)
    return () => void ipcRenderer.off('por-cerrar', g)
  },
  avisar: (t) => ipcRenderer.send('avisar', t),
  zoom: (k) => ipcRenderer.send('zoom', k),
  abrirCarpeta: () => ipcRenderer.send('carpeta'),
  actualizar: (que) => ipcRenderer.invoke('actualizar', que) as Promise<{ nueva: string | null } | null>,
  pintar: (x) => ipcRenderer.invoke('pintar', x) as Promise<string>,
  sacar: (ids, donde) => ipcRenderer.send('sacar', ids, donde),
  devolver: (ids) => ipcRenderer.send('devolver', ids),
  alDevolver: (f) => {
    const g = (_: IpcRendererEvent, ids: string[]) => f(ids)
    ipcRenderer.on('devueltas', g)
    return () => void ipcRenderer.off('devueltas', g)
  },
  copiar: (t) => ipcRenderer.send('copiar', t),
  pegar: () => ipcRenderer.invoke('pegar') as Promise<string>,
  abrirEnlace: (u) => ipcRenderer.send('enlace', u),
  elegirCarpeta: () => ipcRenderer.invoke('elegir-carpeta') as Promise<string | null>,
  // una carpeta arrastrada a la ventana: su ruta, como la ve Linux (C:\x → /mnt/c/x; \\wsl.localhost\Ubuntu\home → /home)
  rutaArrastrada: (f) => {
    try {
      const p = webUtils.getPathForFile(f)
      if (!p) return null
      // en Mac la carpeta primero se comparte con la máquina Linux: lo pregunta y lo hace el programa
      if (sistema() === 'mac') return void ipcRenderer.send('compartir', p), null
      return rutaParaLinux(sistema(), p, process.env.HOME ?? '')
    } catch {
      return null
    }
  },
}
contextBridge.exposeInMainWorld('puzelEscritorio', puente)
// la primera vez (partida.html) solo puede pedir esto; el programa revisa quién lo pide
contextBridge.exposeInMainWorld('puzelInicio', {
  pedir: (que: string, x?: string) => ipcRenderer.invoke('inicio', que, x) as Promise<unknown>,
  avance: (f: (parte: number) => void) => void ipcRenderer.on('avance', (_, p: number) => f(p)),
  ventana: (que: string) => ipcRenderer.send('ventana', que),
  sistema: sistema(),
  aviso: (f: (t: string) => void) => void ipcRenderer.on('aviso', (_, t: string) => f(String(t))),
  // los pasos al abrir: el programa manda una foto entera cada vez que algo cambia
  arranque: (f: (foto: unknown) => void) => void ipcRenderer.on('arranque', (_, x: unknown) => f(x)),
})
ipcRenderer.send('lista')
