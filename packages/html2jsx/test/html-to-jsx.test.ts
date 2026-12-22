import { describe, expect, it } from 'vitest'
import { convertHtml, htmlToJsx, toComponentName, toRegistryProps } from '../src/index'
import {
  complexSvg,
  flowbiteForm,
  flowbiteToggle,
  hyperUiButton,
  hyperUiCard,
  uiverseButton,
  uiverseCheckbox,
  uiverseLoader,
} from './fixtures'

const jsx = (html: string, extra: Partial<Parameters<typeof convertHtml>[1]> = {}) =>
  convertHtml(html, { componentName: 'Test', ...extra }).jsx

describe('estructura del módulo', () => {
  it('genera un export nombrado sin props', () => {
    const code = htmlToJsx('<div class="a"></div>', { componentName: 'Caja' })
    expect(code).toBe('export function Caja() {\n  return <div className="a" />\n}\n')
  })

  it('normaliza el nombre del componente a PascalCase', () => {
    expect(convertHtml('<i></i>', { componentName: 'mi botón-genial' }).componentName).toBe('MiBotonGenial')
    expect(toComponentName('3d card')).toBe('Component3dCard')
    expect(toComponentName('')).toBe('Component')
  })

  it('usa un fragmento si hay varias raíces', () => {
    expect(jsx('<span>a</span><span>b</span>')).toBe('<><span>a</span><span>b</span></>')
  })

  it('devuelve null si no hay contenido', () => {
    const code = htmlToJsx('   <!-- nada -->  ', { componentName: 'Vacio', comments: false })
    expect(code).toContain('return null')
  })

  it('añade export default si se pide', () => {
    const code = htmlToJsx('<p>x</p>', { componentName: 'P', exportDefault: true })
    expect(code).toContain('export function P()')
    expect(code.trimEnd().endsWith('export default P')).toBe(true)
  })

  it('desenvuelve html/head/body y conserva los <style> del head', () => {
    const html = `<!DOCTYPE html><html><head><title>t</title><meta charset="utf-8"><style>.a{color:red}</style></head><body class="x"><div class="a">hola</div></body></html>`
    const r = convertHtml(html, { componentName: 'Doc', styleTags: 'extract' })
    expect(r.jsx).toBe('<div className="a">hola</div>')
    expect(r.css).toBe('.a{color:red}')
    expect(r.warnings.some((w) => w.includes('<body>'))).toBe(true)
  })
})

describe('atributos HTML', () => {
  it('class → className, for → htmlFor', () => {
    expect(jsx('<label class="l" for="x">X</label>')).toBe('<label className="l" htmlFor="x">X</label>')
  })

  it('atributos booleanos sin valor', () => {
    expect(jsx('<button disabled="disabled" autofocus>x</button>')).toBe('<button disabled autoFocus>x</button>')
    expect(jsx('<video autoplay muted loop playsinline controls></video>')).toBe(
      '<video autoPlay muted loop playsInline controls />',
    )
  })

  it('camelCase y números donde React espera number', () => {
    expect(jsx('<input tabindex="-1" maxlength="20" readonly autocomplete="off">')).toBe(
      '<input tabIndex={-1} maxLength={20} readOnly autoComplete="off" />',
    )
    expect(jsx('<td colspan="2" rowspan="3">x</td>')).toBe('<td colSpan={2} rowSpan={3}>x</td>')
    expect(jsx('<textarea rows="4" cols="30"></textarea>')).toBe('<textarea rows={4} cols={30} />')
  })

  it('data-* y aria-* se conservan', () => {
    expect(jsx('<div data-state="open" aria-hidden="true" aria-label="Cerrar"></div>')).toBe(
      '<div data-state="open" aria-hidden="true" aria-label="Cerrar" />',
    )
  })

  it('atributos sin tipo en React van en un spread (no rompen TypeScript)', () => {
    expect(jsx('<div align="center" bgcolor="#fff">x</div>')).toBe(
      '<div {...{ align: "center", bgcolor: "#fff" }}>x</div>',
    )
    // table sí tipa align
    expect(jsx('<table align="center"></table>')).toBe('<table align="center" />')
    // valor que no encaja en la unión de literales → spread
    expect(jsx('<table align="justify"></table>')).toBe('<table {...{ align: "justify" }} />')
    // número no numérico → spread
    expect(jsx('<input size="large">')).toBe('<input {...{ size: "large" }} />')
  })

  it('atributos con guion desconocidos (Alpine/htmx) se dejan; los inválidos se eliminan', () => {
    const r = convertHtml('<div x-data="{ open: false }" @click="open = !open" :class="x" hx-get="/a"></div>', {
      componentName: 'A',
    })
    expect(r.jsx).toBe('<div x-data="{ open: false }" hx-get="/a" />')
    expect(r.warnings.filter((w) => w.includes('no válido'))).toHaveLength(2)
  })

  it('entidades HTML en atributos', () => {
    expect(jsx('<img alt="Tom &amp; Jerry &quot;show&quot;" src="a.png">')).toBe(
      '<img alt={"Tom & Jerry \\"show\\""} src="a.png" />',
    )
    expect(jsx('<a title="&amp;copy;">x</a>')).toBe('<a title={"&copy;"}>x</a>')
  })

  it('clases Tailwind con caracteres especiales no necesitan escape', () => {
    expect(jsx(`<div class="after:content-[''] [&>svg]:size-4 w-[calc(100%-2rem)]"></div>`)).toBe(
      `<div className="after:content-[''] [&>svg]:size-4 w-[calc(100%-2rem)]" />`,
    )
  })

  it('target=_blank añade rel seguro', () => {
    expect(jsx('<a href="https://x.com" target="_blank">x</a>')).toBe(
      '<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>',
    )
    expect(jsx('<a href="#" target="_blank" rel="me">x</a>')).toBe('<a href="#" target="_blank" rel="me">x</a>')
  })

  it('xmlns en elementos HTML se descarta', () => {
    expect(jsx('<div xmlns="http://www.w3.org/1999/xhtml">x</div>')).toBe('<div>x</div>')
  })
})

describe('formularios no controlados', () => {
  it('input value → defaultValue y checked → defaultChecked', () => {
    expect(jsx('<input type="text" value="hola">')).toBe('<input type="text" defaultValue="hola" />')
    expect(jsx('<input type="checkbox" checked>')).toBe('<input type="checkbox" defaultChecked />')
    expect(jsx('<input type="radio" checked="checked" value="a">')).toBe(
      '<input type="radio" defaultChecked value="a" />',
    )
  })

  it('en botones/hidden/checkbox el value se conserva', () => {
    expect(jsx('<input type="submit" value="Enviar">')).toBe('<input type="submit" value="Enviar" />')
    expect(jsx('<input type="hidden" value="1">')).toBe('<input type="hidden" value="1" />')
    expect(jsx('<input type="checkbox" value="">')).toBe('<input type="checkbox" value="" />')
  })

  it('textarea con contenido → defaultValue', () => {
    expect(jsx('<textarea>\nLínea 1\nLínea 2</textarea>')).toBe('<textarea defaultValue={"Línea 1\\nLínea 2"} />')
  })

  it('option selected → defaultValue del select', () => {
    expect(jsx('<select><option>A</option><option selected>B</option></select>')).toBe(
      '<select defaultValue="B"><option>A</option><option>B</option></select>',
    )
    expect(
      jsx('<select multiple><option value="1" selected>Uno</option><option value="2" selected>Dos</option></select>', {
        printWidth: 200,
      }),
    ).toBe('<select multiple defaultValue={["1", "2"]}><option value="1">Uno</option><option value="2">Dos</option></select>')
  })
})

describe('style inline', () => {
  it('string → objeto camelCase', () => {
    expect(jsx('<div style="background-color: red; margin-top:4px;"></div>')).toBe(
      '<div style={{ backgroundColor: "red", marginTop: "4px" }} />',
    )
  })

  it('prefijos de proveedor', () => {
    expect(jsx('<div style="-webkit-transform: none; -ms-flex: 1; -moz-user-select: none"></div>')).toBe(
      '<div style={{ WebkitTransform: "none", msFlex: "1", MozUserSelect: "none" }} />',
    )
  })

  it('custom properties con cast a CSSProperties e import de tipo', () => {
    const r = convertHtml('<div style="--i: 3; color: var(--c)"></div>', { componentName: 'V' })
    expect(r.jsx).toBe('<div style={{ "--i": "3", color: "var(--c)" } as CSSProperties} />')
    expect(r.code.startsWith('import type { CSSProperties } from "react"\n')).toBe(true)
  })

  it('url() con ; y comillas, !important eliminado con aviso', () => {
    const r = convertHtml(
      `<div style="background: url('data:image/png;base64,AAA=') no-repeat !important; color: blue"></div>`,
      { componentName: 'U' },
    )
    expect(r.jsx).toBe(`<div style={{ background: "url('data:image/png;base64,AAA=') no-repeat", color: "blue" }} />`)
    expect(r.warnings.some((w) => w.includes('!important'))).toBe(true)
  })

  it('style vacío se omite', () => {
    expect(jsx('<div style=" ; "></div>')).toBe('<div />')
  })
})

describe('seguridad', () => {
  it('elimina eventos inline', () => {
    const r = convertHtml('<button onclick="alert(1)" onMouseOver="x()">Hola</button>', { componentName: 'B' })
    expect(r.jsx).toBe('<button>Hola</button>')
    expect(r.warnings).toHaveLength(2)
  })

  it('elimina <script> y <noscript>', () => {
    expect(jsx('<div>a<script>alert(1)</script><noscript>no</noscript></div>')).toBe('<div>a</div>')
  })

  it('elimina URLs javascript:, incluso ofuscadas', () => {
    expect(jsx('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>')
    expect(jsx('<a href=" JaVa\tScRiPt:alert(1)">x</a>')).toBe('<a>x</a>')
    expect(jsx('<iframe src="data:text/html,<b>x</b>" srcdoc="<script></script>"></iframe>')).toBe('<iframe />')
    expect(jsx('<a href="https://ok.com">x</a>')).toBe('<a href="https://ok.com">x</a>')
  })

  it('elimina link/meta/base', () => {
    expect(jsx('<link rel="stylesheet" href="x.css"><meta name="a"><base href="/"><p>x</p>')).toBe('<p>x</p>')
  })
})

describe('texto, entidades y espacios', () => {
  it('escapa llaves y < >', () => {
    expect(jsx('<p>{x} &lt;b&gt; a &gt; b</p>')).toBe('<p>{"{"}x{"}"} &lt;b&gt; a &gt; b</p>')
  })

  it('decodifica entidades y conserva nbsp', () => {
    expect(jsx('<p>&copy; 2024&nbsp;Puzel &hellip;</p>')).toBe('<p>© 2024&nbsp;Puzel …</p>')
  })

  it('un & literal que parece entidad se escapa', () => {
    expect(jsx('<p>&amp;amp; y R&amp;D</p>')).toBe('<p>&amp;amp; y R&D</p>')
  })

  it('colapsa espacios como el navegador', () => {
    expect(jsx('<p>  hola\n   mundo  </p>')).toBe('<p>hola mundo</p>')
  })

  it('conserva el espacio visible entre elementos en línea', () => {
    expect(jsx('<p><b>a</b> <i>b</i></p>')).toBe('<p><b>a</b> <i>b</i></p>')
    expect(jsx('<div>\n  <div>a</div>\n  <div>b</div>\n</div>')).toBe('<div><div>a</div><div>b</div></div>')
  })

  it('en bloque multilínea hace explícitos los espacios con {" "}', () => {
    const out = jsx(
      '<p>Texto bastante largo para forzar el modo multilínea del printer <a href="#">con un enlace</a> y más texto que sigue</p>',
    )
    expect(out).toBe(
      [
        '<p>',
        '  Texto bastante largo para forzar el modo multilínea del printer{" "}',
        '  <a href="#">con un enlace</a>',
        '  {" "}y más texto que sigue',
        '</p>',
      ].join('\n'),
    )
  })

  it('<pre> conserva el texto exacto', () => {
    expect(jsx('<pre>  a\n    b  </pre>')).toBe('<pre>{"  a\\n    b  "}</pre>')
  })

  it('comentarios → {/* */} y */ escapado', () => {
    expect(jsx('<div><!-- hola */ mundo --><span>x</span></div>')).toBe(
      '<div>{/* hola * / mundo */}<span>x</span></div>',
    )
    expect(jsx('<div><!-- c --><span>x</span></div>', { comments: false })).toBe('<div><span>x</span></div>')
  })

  it('comentario raíz junto a un único elemento → comentario JS antes del return', () => {
    const code = htmlToJsx('<!-- From Uiverse.io by x --><button>a</button>', { componentName: 'B' })
    expect(code).toContain('  // From Uiverse.io by x\n  return <button>a</button>')
  })
})

describe('self-closing y etiquetas', () => {
  it('void y vacíos se autocierran', () => {
    expect(jsx('<div><br><hr><img src="a.png"><span></span></div>')).toBe(
      '<div><br /><hr /><img src="a.png" /><span /></div>',
    )
  })

  it('<div /> estilo XHTML se respeta', () => {
    expect(jsx('<div class="a"/><div class="b"></div>')).toBe('<><div className="a" /><div className="b" /></>')
  })

  it('etiquetas en mayúsculas se normalizan', () => {
    expect(jsx('<DIV CLASS="x"><SPAN>a</SPAN></DIV>')).toBe('<div className="x"><span>a</span></div>')
  })

  it('avisa de elementos personalizados', () => {
    const r = convertHtml('<my-icon name="x"></my-icon>', { componentName: 'C' })
    expect(r.jsx).toBe('<my-icon {...{ name: "x" }} />')
    expect(r.warnings[0]).toContain('my-icon')
  })
})

describe('SVG', () => {
  const r = convertHtml(complexSvg, { componentName: 'Icono' })

  it('atributos SVG en camelCase', () => {
    for (const s of [
      'viewBox="0 0 64 64"',
      'preserveAspectRatio="xMidYMid meet"',
      'gradientUnits="objectBoundingBox"',
      'stopColor="#ff7a18"',
      'stopOpacity="1"',
      'clipPath="url(#clip)"',
      'fillRule="evenodd"',
      'clipRule="evenodd"',
      'strokeWidth="3"',
      'strokeLinecap="round"',
      'strokeDasharray="4 2"',
      'stdDeviation="2"',
      'xlinkHref="#grad"',
      'xmlnsXlink="http://www.w3.org/1999/xlink"',
      'textAnchor="middle"',
      'fontFamily="sans-serif"',
      'fontWeight="bold"',
      'className="icon"',
    ]) {
      expect(r.jsx).toContain(s)
    }
  })

  it('etiquetas SVG con mayúsculas canónicas', () => {
    expect(r.jsx).toContain('<linearGradient')
    expect(r.jsx).toContain('<clipPath id="clip">')
    expect(r.jsx).toContain('<feGaussianBlur')
  })

  it('quita espacios de nombres ajenos (sodipodi) con aviso', () => {
    expect(r.jsx).not.toContain('sodipodi')
    expect(r.warnings.some((w) => w.includes('sodipodi'))).toBe(true)
  })

  it('el texto dentro de <text> conserva espacios significativos', () => {
    expect(r.jsx).toMatch(/Hola\{" "\}\n\s+<tspan fontWeight="bold">SVG<\/tspan>/)
    expect(r.jsx).toContain('<text x="32" y="60" textAnchor="middle" fontFamily="sans-serif" fontSize="8">')
  })

  it('normaliza atributos SVG escritos en minúsculas', () => {
    expect(jsx('<svg viewbox="0 0 1 1"><lineargradient gradientunits="userSpaceOnUse"></lineargradient></svg>')).toBe(
      '<svg viewBox="0 0 1 1"><linearGradient gradientUnits="userSpaceOnUse" /></svg>',
    )
  })

  it('xml:space y foreignObject (vuelve a contexto HTML)', () => {
    expect(
      jsx('<svg><text xml:space="preserve">a</text><foreignObject><div class="x" tabindex="0">h</div></foreignObject></svg>', {
        printWidth: 200,
      }),
    ).toBe('<svg><text xmlSpace="preserve">a</text><foreignObject><div className="x" tabIndex={0}>h</div></foreignObject></svg>')
  })
})

describe('<style> embebido', () => {
  const html = '<div class="a">x</div><style>.a::before{content:"\\f101"; color: `x`} .b{width: ${x}}</style>'

  it('inline (por defecto) como template literal escapado', () => {
    const out = jsx(html)
    expect(out).toContain('<style>')
    expect(out).toContain('content:"\\\\f101"')
    expect(out).toContain('color: \\`x\\`')
    expect(out).toContain('width: \\${x}')
  })

  it('extract lo devuelve en css', () => {
    const r = convertHtml(html, { componentName: 'S', styleTags: 'extract' })
    expect(r.jsx).toBe('<div className="a">x</div>')
    expect(r.css).toContain('.a::before')
  })

  it('remove lo quita', () => {
    const r = convertHtml(html, { componentName: 'S', styleTags: 'remove' })
    expect(r.css).toBe('')
    expect(r.jsx).toBe('<div className="a">x</div>')
  })
})

describe('props de texto', () => {
  it('textProp: el texto principal del botón pasa a {text}', () => {
    const r = convertHtml(uiverseButton.html, { componentName: 'Boton', textProp: true })
    expect(r.code).toContain('export interface BotonProps {')
    expect(r.code).toContain('export function Boton({ text = "Explorar" }: BotonProps) {')
    expect(r.jsx).toContain('<span className="btn-text">{text}</span>')
    expect(r.props).toEqual([{ name: 'text', type: 'string', default: 'Explorar', label: 'Texto', source: 'text' }])
  })

  it('prioriza el texto dentro de button/a frente a textos más largos', () => {
    const r = convertHtml('<div><p>Un párrafo descriptivo bastante largo</p><button>OK</button></div>', {
      componentName: 'X',
      textProp: 'label',
    })
    expect(r.jsx).toContain('<button>{label}</button>')
    expect(r.props[0]?.default).toBe('OK')
  })

  it('conserva los espacios alrededor del texto sustituido', () => {
    const r = convertHtml('<p><b>Hola</b> mundo grande</p>', { componentName: 'X', textProp: true })
    expect(r.jsx).toBe('<p><b>Hola</b> {text}</p>')
    expect(r.props[0]?.default).toBe('mundo grande')
  })

  it('bindings explícitos de texto (match) y de atributo', () => {
    const r = convertHtml(flowbiteForm, {
      componentName: 'Form',
      props: [
        { name: 'label', match: 'Tu email', label: 'Etiqueta' },
        { name: 'cta', match: 'Enviar', default: 'Mandar' },
        { kind: 'attribute', name: 'placeholder', attribute: 'placeholder' },
      ],
    })
    expect(r.jsx).toMatch(/>\s*\{label\}\s*<\/label>/)
    expect(r.jsx).toMatch(/>\s*\{cta\}\s*<\/button>/)
    expect(r.jsx).toContain('placeholder={placeholder}')
    expect(r.code).toContain('label = "Tu email", cta = "Mandar", placeholder = "nombre@empresa.com"')
    expect(toRegistryProps(r.props)).toEqual({
      label: { type: 'text', label: 'Etiqueta', default: 'Tu email' },
      cta: { type: 'text', label: 'cta', default: 'Mandar' },
      placeholder: { type: 'text', label: 'placeholder', default: 'nombre@empresa.com' },
    })
  })

  it('match parcial divide el texto', () => {
    const r = convertHtml('<p>Hola Ana, bienvenida</p>', { componentName: 'X', props: [{ name: 'nombre', match: 'Ana' }] })
    expect(r.jsx).toBe('<p>Hola {nombre}, bienvenida</p>')
  })

  it('all: sustituye todas las apariciones', () => {
    const r = convertHtml('<ul><li>Item</li><li>Item</li></ul>', {
      componentName: 'X',
      props: [{ name: 'item', match: 'Item', all: true }],
    })
    expect(r.jsx).toBe('<ul><li>{item}</li><li>{item}</li></ul>')
  })

  it('nombres inválidos o sin texto generan aviso y no rompen', () => {
    const r = convertHtml(uiverseLoader.html, {
      componentName: 'X',
      textProp: true,
      props: [{ name: 'class', match: 'x' }],
    })
    expect(r.props).toEqual([])
    expect(r.warnings).toHaveLength(2)
    expect(r.code).toContain('export function X() {')
  })

  it('no toma como texto principal el de un <style> ni el de un SVG decorativo', () => {
    const r = convertHtml(
      '<button><svg><title>icono</title></svg>Guardar<style>.a{}</style></button>',
      { componentName: 'X', textProp: true },
    )
    expect(r.props[0]?.default).toBe('Guardar')
  })
})

describe('className y scope', () => {
  it('classNameProp combina con la clase existente', () => {
    const r = convertHtml('<button class="btn">x</button>', { componentName: 'B', classNameProp: true })
    expect(r.jsx).toBe('<button className={className ? "btn " + className : "btn"}>x</button>')
    expect(r.code).toContain('export function B({ className }: BProps)')
  })

  it('classNameProp sin clase previa', () => {
    expect(jsx('<button>x</button>', { classNameProp: true })).toBe('<button className={className}>x</button>')
  })

  it('scopeClass envuelve con display: contents', () => {
    expect(jsx('<button class="btn">x</button>', { scopeClass: 'uv-abc' })).toBe(
      '<div className="uv-abc" style={{ display: "contents" }}><button className="btn">x</button></div>',
    )
    expect(jsx('<i></i><b></b>', { scopeClass: '.s', scopeWrapper: 'block' })).toBe(
      '<div className="s"><i /><b /></div>',
    )
  })

  it('scopeClass + classNameProp aplica className al envoltorio', () => {
    expect(jsx('<i></i><b></b>', { scopeClass: 's', classNameProp: true, scopeWrapper: 'block' })).toBe(
      '<div className={className ? "s " + className : "s"}><i /><b /></div>',
    )
  })
})

describe('snippets reales (forma típica)', () => {
  it('Uiverse checkbox', () => {
    const r = convertHtml(uiverseCheckbox.html, { componentName: 'Check', textProp: true })
    expect(r.jsx).toBe(
      [
        '<label className="container">',
        '  <input type="checkbox" defaultChecked />',
        '  <div className="checkmark" />',
        '  <span>{text}</span>',
        '</label>',
      ].join('\n'),
    )
  })

  it('Uiverse loader', () => {
    expect(jsx(uiverseLoader.html)).toBe(
      '<div className="loader"><div className="dot" /><div className="dot" /><div className="dot" /></div>',
    )
  })

  it('HyperUI botón (texto con espacios alrededor)', () => {
    const out = jsx(hyperUiButton)
    expect(out).toContain('href="#"')
    expect(out).toMatch(/>\s*Descargar\s*<\/a>$/)
    expect(out).not.toContain('{" "}')
  })

  it('HyperUI card', () => {
    const out = jsx(hyperUiCard)
    expect(out).toContain('<img alt="" src="https://example.com/foto.jpg" className="h-56 w-full object-cover" />')
    expect(out).toContain('<time dateTime="2022-10-10" className="block text-xs text-gray-500">10 oct 2022</time>')
    expect(out).toContain('<h3 className="mt-0.5 text-lg text-gray-900">Cómo posicionar tu SaaS</h3>')
  })

  it('Flowbite toggle', () => {
    const out = jsx(flowbiteToggle)
    expect(out).toContain('<input type="checkbox" value="" className="sr-only peer" defaultChecked />')
    expect(out).toContain(`after:content-['']`)
    expect(out).toContain('>Activar</span>')
  })

  it('Flowbite form', () => {
    const out = jsx(flowbiteForm)
    expect(out).toContain('htmlFor="email"')
    expect(out).toContain('type="email"')
    expect(out).toContain('required')
    expect(out).toContain('<button')
    expect(out).toContain('type="submit"')
  })

  it('las líneas respetan el ancho y la indentación', () => {
    const code = htmlToJsx(flowbiteForm, { componentName: 'F', printWidth: 80, indent: 4 })
    expect(code).toContain('\n    return (\n        <form')
    for (const line of code.split('\n')) {
      // las únicas líneas largas permitidas son atributos individuales demasiado largos
      if (line.length > 88) expect(line.trim()).toMatch(/^(className|placeholder)=|^<[a-z]+ [a-zA-Z]+=".*"\s*\/?>?$/)
    }
  })
})

describe('robustez', () => {
  it('HTML mal formado (sin cerrar, cierres huérfanos) no lanza y produce JSX equilibrado', () => {
    const out = jsx('<div><p>uno<p>dos</span><b>tres</div></i>')
    expect(out).toBe('<div><p>uno</p><p>dos<b>tres</b></p></div>')
  })

  it('el default de una prop de texto con comillas, llaves y saltos queda escapado', () => {
    const r = convertHtml('<button>Di "hola" {ya}</button>', { componentName: 'B', textProp: true })
    expect(r.code).toContain('text = "Di \\"hola\\" {ya}"')
    expect(r.jsx).toBe('<button>{text}</button>')
  })

  it('textProp con nombre personalizado y etiqueta', () => {
    const r = convertHtml('<a href="#">Ver más</a>', {
      componentName: 'L',
      props: [{ name: 'label', label: 'Etiqueta' }],
    })
    expect(r.props).toEqual([{ name: 'label', type: 'string', default: 'Ver más', label: 'Etiqueta', source: 'text' }])
    expect(r.code).toContain('/** Etiqueta */')
  })

  it('la salida es determinista', () => {
    const a = htmlToJsx(flowbiteForm, { componentName: 'F', textProp: true })
    const b = htmlToJsx(flowbiteForm, { componentName: 'F', textProp: true })
    expect(a).toBe(b)
  })

  it.each([
    '',
    '   ',
    '<',
    '<<>>',
    '<div',
    '</div>',
    '<!-->',
    '<![CDATA[x]]>',
    '<?xml version="1.0"?><svg></svg>',
    '<div class=">',
    '{{}}',
    '<template><p>x</p></template>',
    '<svg><foreignObject><svg><circle r="1"/></svg></foreignObject></svg>',
  ])('entrada extraña %j no lanza', (html) => {
    expect(() => convertHtml(html, { componentName: 'X', textProp: true, classNameProp: true })).not.toThrow()
  })
})

describe('tablas', () => {
  it('<tr> suelto dentro de <table> se envuelve en <tbody> (evita avisos de anidamiento de React)', () => {
    const { jsx } = convertHtml(
      '<table class="w-full"><caption>Ventas</caption><tr><th>Mes</th></tr><!-- fila --><tr><td>Enero</td></tr></table>',
      { componentName: 'Tabla' },
    )
    expect(jsx).toContain('<caption>Ventas</caption>')
    expect(jsx.match(/<tbody>/g)).toHaveLength(1)
    expect(jsx).toMatch(/<tbody>[\s\S]*<th>Mes<\/th>[\s\S]*\{\/\* fila \*\/\}[\s\S]*<td>Enero<\/td>[\s\S]*<\/tbody>/)
  })

  it('no duplica <thead>/<tbody> existentes', () => {
    const { jsx } = convertHtml(
      '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>',
      { componentName: 'Tabla' },
    )
    expect(jsx.match(/<tbody>/g)).toHaveLength(1)
    expect(jsx.match(/<thead>/g)).toHaveLength(1)
  })
})
