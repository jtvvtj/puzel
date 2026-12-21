import { describe, expect, it } from 'vitest'
import { resumirReadme, veredicto } from '../src/categorias-readme'

const r = (t: string, p: string, h = '') => ({ t, p, h })

describe('resumen del README (solo título, primeros párrafos y encabezados)', () => {
  it('quita insignias, enlaces, HTML y código, y salta los menús de enlaces', () => {
    const md = `<p align="center"><img src="x.png"></p>\n# Mi App\n[![build](https://x/b.svg)](https://x)\n\nDocs · Demo · Discord\n\nMi App is a self-hosted kanban board for small teams and families.\n\n\`\`\`bash\nnpm i\n\`\`\`\n## Features\n- one\n`
    const x = resumirReadme(md)
    expect(x.t).toBe('Mi App')
    expect(x.p).toBe('Mi App is a self-hosted kanban board for small teams and families.')
    expect(x.h).toBe('Mi App | Features')
  })
  it('acepta títulos subrayados y README vacíos', () => {
    expect(resumirReadme('Gran Cosa\n=====\n\nGran Cosa keeps your notes in one place offline.').t).toBe('Gran Cosa')
    expect(resumirReadme('')).toEqual({ t: '', p: '', h: '' })
  })
})

describe('veredicto por categoría', () => {
  it('agentes: el producto actúa solo; una herramienta para Claude Code no es un agente', () => {
    expect(veredicto('agentes', r('Upsonic', 'Upsonic is a Python framework for building autonomous agents that use tools.'))).toBe('si')
    expect(veredicto('agentes', r('CTOP', 'htop for your AI coding agents. Monitor Claude Code, Codex CLI and OpenCode sessions.'))).toBe('no')
    expect(veredicto('agentes', r('Claude Web', 'A visual workbench for the Claude Code CLI with diff review.'))).toBe('no')
  })
  it('ERP: dice ERP y nombra módulos de empresa; una despensa casera no', () => {
    expect(veredicto('erp', r('Craftplan', 'Open-source ERP for small manufacturers: inventory, purchasing, invoicing and production in one place.'))).toBe('si')
    expect(veredicto('erp', r('Grocy', 'ERP beyond your fridge: groceries and household management for your home.'))).toBe('no')
  })
  it('CMS: trae su propio panel o servidor; un SDK o la documentación de otro CMS no', () => {
    expect(veredicto('blog-cms', r('Antville', 'Antville is open source blog hosting software that can host thousands of blogs.'))).toBe('si')
    expect(veredicto('blog-cms', r('Webflow SDK', 'JS/TS SDK for the Webflow CMS Data API, an api client for Node.'))).toBe('no')
  })
  it('sin README hay duda (va a «por revisar»); con solo encabezados, también', () => {
    expect(veredicto('crm', null)).toBe('duda')
    expect(veredicto('crm', r('X', 'A fast tool written in Go for many things here.', 'CRM | Contacts'))).toBe('duda')
  })
  it('las categorías sin regla de README no se tocan', () => expect(veredicto('juegos', null)).toBe('si'))
})
