import { describe, expect, it } from 'vitest'
import { checkRules, failedRules } from '../src/rules'

const fails = (code: string, deps: string[] = []) => failedRules(checkRules([{ path: 'x.tsx', code }], deps))

describe('reglas de calidad de código', () => {
  it('una pieza limpia cumple todas', () => {
    expect(
      fails(`import { useEffect, useState } from 'react'
export function Reloj({ title }: { title: string }) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const items = ['a', 'b']
  return <section className="bg-background text-foreground border-border"><h2 className="text-primary">{title}</h2>
    <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    <img src="/a.png" alt="" /><p className="text-muted-foreground">{t}</p></section>
}`),
    ).toEqual([])
  })
  it('idempotente: efecto que se suscribe sin limpieza (también vale la limpieza dentro de un if)', () => {
    expect(fails(`export function A() { useEffect(() => { window.addEventListener('keydown', f) }, []); return null }`)).toContain('idempotente')
    expect(fails(`export function A() { useEffect(() => { if (on) { const i = setInterval(f, 500); return () => clearInterval(i) } }, [on]); return null }`)).not.toContain('idempotente')
    // un setTimeout suelto sin estado no cuenta
    expect(fails(`export function A() { useEffect(() => { setTimeout(() => console.log(1), 10) }, []); return null }`)).not.toContain('idempotente')
  })
  it('render puro: azar, hora o window en el render; no en manejadores, ni protegido con typeof', () => {
    expect(fails(`export function A() { const r = Math.random(); return <p>{r}</p> }`)).toContain('pura')
    expect(fails(`export const A = () => <p>{new Date().toLocaleTimeString()}</p>`)).toContain('pura')
    // el año del copyright es estable
    expect(fails(`export const A = () => <p>© {new Date().getFullYear()}</p>`)).not.toContain('pura')
    expect(fails(`export function A() { const w = window.innerWidth; return <p>{w}</p> }`)).toContain('pura')
    expect(fails(`export function A() { return <button onClick={() => console.log(Math.random(), window.scrollY)}>x</button> }`)).not.toContain('pura')
    expect(fails(`export function A() { const w = typeof window !== 'undefined' ? window.innerWidth : 0; return <p>{w}</p> }`)).not.toContain('pura')
    // ajustar estado cuando cambia una prop (dentro de un if) es un patrón aceptado
    expect(fails(`export function A({ v }: { v: number }) { const [p, setP] = useState(v); if (v !== p) { setP(v) } return null }`)).not.toContain('pura')
  })
  it('tema: colores fijos vs tokens', () => {
    expect(fails(`export const A = () => <div className="bg-blue-500 text-gray-900 border-red-200 hover:bg-blue-600">x</div>`)).toContain('tema')
    expect(fails(`export const A = () => <div className="bg-primary text-primary-foreground border-border bg-blue-500">x</div>`)).not.toContain('tema')
    expect(fails(`export const A = () => <div className={cn('bg-[#ff0044] text-[#111] ring-[#333]')}>x</div>`)).toContain('tema')
  })
  it('latencia: dependencias pesadas, scroll sin passive, intervalos cortos y animar layout', () => {
    expect(fails(`export const A = () => null`, ['three'])).toContain('latencia')
    expect(fails(`export function A() { useEffect(() => { window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f) }, []); return null }`)).toContain('latencia')
    expect(fails(`export function A() { useEffect(() => { window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, []); return null }`)).not.toContain('latencia')
    expect(fails(`export function A() { useEffect(() => { const i = setInterval(f, 16); return () => clearInterval(i) }, []); return null }`)).toContain('latencia')
    expect(fails(`export const A = () => <motion.div animate={{ width: 200 }} />`)).toContain('latencia')
    expect(fails(`export const A = () => <motion.div animate={{ x: 200, opacity: 1 }} />`)).not.toContain('latencia')
  })
  it('keys, accesible y tipada', () => {
    expect(fails(`export const A = ({ xs }: { xs: string[] }) => <ul>{xs.map((x) => <li>{x}</li>)}</ul>`)).toContain('keys')
    expect(fails(`export const A = () => <img src="a.png" />`)).toContain('accesible')
    expect(fails(`export const A = (p: any) => null`)).toContain('tipada')
    expect(fails(`// @ts-nocheck\nexport const A = () => null`)).toContain('tipada')
  })
})
