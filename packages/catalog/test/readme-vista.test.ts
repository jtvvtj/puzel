import { describe, expect, it } from 'vitest'
import { ejemploDeTerminal, imagenesDelReadme, resolverUrl } from '../src/readme-vista'

const repo = { full: 'ana/notas', ref: 'abc123' }

describe('imagenesDelReadme', () => {
  it('descarta insignias, logos y botones y se queda con la captura', () => {
    const md = [
      '<p align="center"><img src="docs/logo.png" width="120" alt="Notas"></p>',
      '[![Build](https://github.com/ana/notas/actions/workflows/ci.yml/badge.svg)](https://github.com/ana/notas/actions)',
      '[![npm](https://img.shields.io/npm/v/notas.svg)](https://npmjs.com/notas)',
      '[![Deploy](https://vercel.com/button)](https://vercel.com/new)',
      '<a href="https://www.buymeacoffee.com/ana"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"></a>',
      '# Notas',
      'Una app para tomar notas.',
      '![Captura de la app](./docs/screenshot.png)',
      '![sponsor](https://example.com/sponsors/acme.png)',
    ].join('\n')
    expect(imagenesDelReadme(md, repo)).toEqual(['https://raw.githubusercontent.com/ana/notas/abc123/docs/screenshot.png'])
  })
  it('pone primero las que se anuncian como captura o demo y deja las portadas al final', () => {
    const md = '![](assets/banner.png)\n\n![](assets/foo.jpg)\n\n<img src="https://user-images.githubusercontent.com/1/2.gif" alt="demo">'
    expect(imagenesDelReadme(md, repo)).toEqual([
      'https://user-images.githubusercontent.com/1/2.gif',
      'https://raw.githubusercontent.com/ana/notas/abc123/assets/foo.jpg',
      'https://raw.githubusercontent.com/ana/notas/abc123/assets/banner.png',
    ])
  })
  it('acepta adjuntos de GitHub sin extensión, pero no SVG ni videos ni lo que está en código', () => {
    const md = ['```md', '![](inside-code.png)', '```', '![](diagram.svg)', '![](demo.mp4)', '<img src="https://github.com/user-attachments/assets/1234-abcd" width="800">'].join('\n')
    expect(imagenesDelReadme(md, repo)).toEqual(['https://github.com/user-attachments/assets/1234-abcd'])
  })
  it('referencias, enlaces blob de GitHub y rutas que salen del repo', () => {
    const md = '![ui][1]\n\n[1]: https://github.com/ana/notas/blob/main/img/ui.png\n\n![](../../otro/secreto.png)'
    expect(imagenesDelReadme(md, repo)).toEqual(['https://raw.githubusercontent.com/ana/notas/main/img/ui.png'])
  })
  it('sin imágenes útiles → lista vacía', () => {
    expect(imagenesDelReadme('# Hola\n\n![](https://badgen.net/x.png)', repo)).toEqual([])
  })
})

describe('resolverUrl', () => {
  it('http → https, // → https, y nada de data: ni javascript:', () => {
    expect(resolverUrl('http://ejemplo.com/a.png', repo)).toBe('https://ejemplo.com/a.png')
    expect(resolverUrl('//ejemplo.com/a.png', repo)).toBe('https://ejemplo.com/a.png')
    expect(resolverUrl('data:image/png;base64,xx', repo)).toBeNull()
    expect(resolverUrl('javascript:alert(1)', repo)).toBeNull()
    expect(resolverUrl('/docs/a.png', repo)).toBe('https://raw.githubusercontent.com/ana/notas/abc123/docs/a.png')
  })
})

describe('ejemploDeTerminal', () => {
  it('prefiere el ejemplo de uso al de instalar', () => {
    const md = ['## Install', '```bash', 'npm install -g notas', '```', '## Usage', '```console', '$ notas add "comprar pan"', 'Nota guardada (1)', '$ notas list', '1. comprar pan', '```'].join('\n')
    expect(ejemploDeTerminal(md)).toBe('$ notas add "comprar pan"\nNota guardada (1)\n$ notas list\n1. comprar pan')
  })
  it('sin «$» agrega el signo a cada comando, recorta líneas largas y quita colores', () => {
    const md = ['```sh', '# lista todo', `notas list --filtro ${'x'.repeat(100)}`, '\x1b[31mnotas\x1b[0m show 1', '```'].join('\n')
    const e = ejemploDeTerminal(md, 8, 30)!
    expect(e.split('\n')[0]).toBe('# lista todo')
    expect(e.split('\n')[1]).toHaveLength(30)
    expect(e.split('\n')[1]!.endsWith('…')).toBe(true)
    expect(e.split('\n')[2]).toBe('$ notas show 1')
  })
  it('si solo hay instalación, usa esa; si no hay consola, nada', () => {
    expect(ejemploDeTerminal('```bash\ncargo install notas\n```')).toBe('$ cargo install notas')
    expect(ejemploDeTerminal('```js\nconsole.log(1)\n```\n```json\n{}\n```')).toBeNull()
  })
  it('corta en el máximo de líneas y lo marca', () => {
    const md = `\`\`\`console\n${Array.from({ length: 20 }, (_, i) => `$ paso ${i}`).join('\n')}\n\`\`\``
    const e = ejemploDeTerminal(md, 4)!
    expect(e.split('\n')).toEqual(['$ paso 0', '$ paso 1', '$ paso 2', '$ paso 3', '…'])
  })
})

describe('logos arriba y ejemplos en subsecciones', () => {
  it('la imagen antes de la primera sección (sin decir que es captura) va después de las demás', () => {
    const md = '<p align="center"><img src="mascota.png"></p>\n\n## Features\n\n![](https://i.imgur.com/abc.png)'
    expect(imagenesDelReadme(md, repo)).toEqual(['https://i.imgur.com/abc.png', 'https://raw.githubusercontent.com/ana/notas/abc123/mascota.png'])
  })
  it('un bloque dentro de «How to use › Simple search» cuenta como ejemplo de uso', () => {
    const md = ['## How to use', '### Simple search', '``` bash', '> fd netfl', 'Software/netflix.py', '```', '## Command execution', '```bash', 'fd -e zip -x unzip', '```'].join('\n')
    expect(ejemploDeTerminal(md)).toBe('> fd netfl\nSoftware/netflix.py')
  })
})
