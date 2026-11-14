/**
 * Compila en memoria (API de TypeScript, modo estricto) el TSX generado para
 * muchos snippets y comprueba que no hay errores de tipos contra @types/react.
 *
 * @types/react no es dependencia de este paquete: se localiza en otro paquete
 * del monorepo (solo lectura). Si no se encuentra, el test se omite.
 */
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { buildHtmlItem, convertHtml, type HtmlToJsxOptions } from '../src/index'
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

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../..')
const reactTypesDir = [
  join(repo, 'packages/registry/node_modules/@types/react'),
  join(repo, 'apps/studio/node_modules/@types/react'),
].find((d) => existsSync(join(d, 'index.d.ts')))

type Case = [name: string, html: string, opts?: Partial<HtmlToJsxOptions>]

const CASES: Case[] = [
  ['UiverseButton', uiverseButton.html, { textProp: true }],
  ['UiverseCheckbox', uiverseCheckbox.html, { scopeClass: 'uv-check', classNameProp: true }],
  ['UiverseLoader', uiverseLoader.html, { styleTags: 'extract' }],
  ['IconSvg', complexSvg],
  ['HyperButton', hyperUiButton, { textProp: 'label', classNameProp: true }],
  [
    'HyperCard',
    hyperUiCard,
    {
      props: [
        { name: 'title', match: 'Cómo posicionar tu SaaS' },
        { kind: 'attribute', name: 'image', attribute: 'src' },
        { kind: 'attribute', name: 'alt', attribute: 'alt', tag: 'img' },
      ],
    },
  ],
  ['FlowbiteToggle', flowbiteToggle, { textProp: true }],
  ['FlowbiteForm', flowbiteForm, { props: [{ kind: 'attribute', name: 'placeholder', attribute: 'placeholder' }] }],
  [
    'Formulario',
    `<form><select name="s"><option value="a">A</option><option value="b" selected>B</option></select>
     <select multiple><option selected>x</option><option selected>y</option></select>
     <input type="number" min="0" max="10" step="0.5" value="3"><input type="radio" name="r" value="1" checked>
     <textarea rows="3" cols="20" maxlength="200">Hola {mundo}</textarea>
     <input type="range" disabled="disabled" readonly autofocus tabindex="-1">
     <button type="reset" formnovalidate>Borrar</button></form>`,
  ],
  [
    'Atributos',
    `<div contenteditable spellcheck="false" draggable="true" hidden translate="no" inputmode="numeric"
       x-data="{ open: false }" hx-get="/api" role="button" aria-pressed="false" data-x="1" autocapitalize="off"
       frameborder="0" align="center" bgcolor="#fff" style="--accent: #f00; -webkit-mask: url('a.svg'); color: red !important">
       <img src="a.png" width="100" height="auto" loading="lazy" decoding="async" crossorigin srcset="a.png 1x, b.png 2x">
       <table cellpadding="0" cellspacing="0" border="0"><tbody><tr><td colspan="2" rowspan="1" nowrap>x</td></tr></tbody></table>
       <video autoplay muted loop playsinline controls preload="none"></video>
       <iframe allowfullscreen srcdoc="<p>x</p>" sandbox="allow-scripts"></iframe>
       <details open><summary>Más</summary>info</details>
       <a href="javascript:alert(1)" target="_blank">enlace</a>
       <ul><li value="3">x</li></ul><ol reversed start="5"><li>y</li></ol>
       <meter value="0.5" min="0" max="1"></meter><progress value="70" max="100"></progress>
       <label for="z" accesskey="z">Z</label><output for="a b" name="o"></output>
    </div>`,
  ],
  [
    'SvgAvanzado',
    `<svg viewBox="0 0 24 24" xml:space="preserve" enable-background="new 0 0 24 24" class="w-6 h-6">
       <style>.c{fill:red}</style>
       <defs><marker id="m" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0L4 2L0 4z"/></marker>
       <radialGradient id="r" cx="50%" cy="50%" r="50%" fx="50%" fy="50%" spreadMethod="pad"><stop offset="0" stop-color="#fff"/></radialGradient>
       <pattern id="p" patternUnits="userSpaceOnUse" width="4" height="4"><rect width="2" height="2"/></pattern>
       <mask id="mk" maskUnits="userSpaceOnUse"><rect width="24" height="24" fill="white"/></mask></defs>
       <polyline points="0,0 4,4" marker-end="url(#m)" stroke-miterlimit="10" vector-effect="non-scaling-stroke"/>
       <animate attributeName="opacity" values="0;1" dur="1s" repeatCount="indefinite"/>
       <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
       <foreignObject x="0" y="0" width="24" height="24"><div class="x" style="font-size: 2px">html</div></foreignObject>
       <a href="#"><text dominant-baseline="middle" letter-spacing="1" paint-order="stroke">t</text></a>
     </svg>`,
  ],
  ['Varios', '<!-- c1 --><span>a</span> <b>b</b><!-- c2 --><br>texto { } < & &amp;lt;'],
  ['Documento', '<!doctype html><html><head><title>t</title><style>body{margin:0}</style><script>x()</script></head><body class="b"><main>Hola</main></body></html>'],
  ['Vacio', '<!-- solo comentario -->'],
  ['PersonalizadoNoDeclarado', '<p>Texto con `backticks` y ${plantilla}</p><pre>  a\n    b {c}</pre>', { textProp: true }],
]

describe.skipIf(!reactTypesDir)('el TSX generado compila con TypeScript estricto', () => {
  it('sin errores de tipos en todos los casos', () => {
    const files = new Map<string, string>()
    for (const [name, html, opts] of CASES) {
      const r = convertHtml(html, { componentName: name, ...opts })
      files.set(`/virtual/${name}.tsx`, r.code)
    }
    // Componentes generados por el helper de importers (scope + className + text + demo).
    const src = { url: 'https://example.com', license: 'MIT', licenseKind: 'permissive' as const }
    for (const [name, html, css] of [
      ['imp-uiverse', uiverseButton.html, uiverseButton.css],
      ['imp-loader', uiverseLoader.html, uiverseLoader.css],
      ['imp-hyper', hyperUiCard, ''],
    ] as const) {
      const b = buildHtmlItem({ library: 'x', name, title: name, categories: ['misc'], html, css, source: src, demo: true, fileName: `${name}.tsx` })
      files.set(`/virtual/${name}.tsx`, b.files[`${name}.tsx`]!)
      files.set(`/virtual/${name}-demo.tsx`, b.files['demo.tsx']!)
      files.set(`/virtual/${name}-uso.tsx`, `import { ${b.item.exportName} } from "./${name}"\nexport const u = <${b.item.exportName} ${b.props.map((p) => `${p.name}="v"`).join(' ')} />\n`)
    }
    // Un consumidor que usa los componentes con y sin props.
    files.set(
      '/virtual/uso.tsx',
      [
        ...CASES.map(([n]) => `import { ${n} } from "./${n}"`),
        'export const all = [',
        ...CASES.map(([n]) => `  <${n} key="${n}" />,`),
        '  <HyperButton label="x" className="y" />,',
        '  <HyperCard title="t" image="i.png" alt="a" />,',
        ']',
      ].join('\n'),
    )

    // Control: un error deliberado demuestra que el entorno de tipos funciona de verdad.
    files.set('/virtual/control.tsx', 'export const c = <div colSpan="x" noExiste="1" />\n')

    const options: ts.CompilerOptions = {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      noUncheckedIndexedAccess: true,
      isolatedModules: true,
      verbatimModuleSyntax: true,
      skipLibCheck: true,
      noEmit: true,
      lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
      types: [],
      paths: {
        react: [join(reactTypesDir!, 'index.d.ts')],
        'react/jsx-runtime': [join(reactTypesDir!, 'jsx-runtime.d.ts')],
      },
    }
    const host = ts.createCompilerHost(options)
    const origRead = host.readFile.bind(host)
    const origExists = host.fileExists.bind(host)
    const origGetSource = host.getSourceFile.bind(host)
    host.readFile = (f) => files.get(f) ?? origRead(f)
    host.fileExists = (f) => files.has(f) || origExists(f)
    const origDirExists = host.directoryExists?.bind(host)
    host.directoryExists = (d) => d === '/virtual' || (origDirExists ? origDirExists(d) : true)
    host.getSourceFile = (f, lang, ...rest) => {
      const text = files.get(f)
      if (text !== undefined) return ts.createSourceFile(f, text, lang, true, ts.ScriptKind.TSX)
      return origGetSource(f, lang, ...rest)
    }
    const program = ts.createProgram([...files.keys()], options, host)
    const all = ts.getPreEmitDiagnostics(program)
    const control = all.filter((d) => d.file?.fileName === '/virtual/control.tsx')
    expect(control.length).toBeGreaterThan(0)
    const diagnostics = all.filter((d) => !d.file || (files.has(d.file.fileName) && d.file.fileName !== '/virtual/control.tsx'))
    const messages = diagnostics.map((d) => {
      const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n')
      if (!d.file || d.start === undefined) return msg
      const { line } = d.file.getLineAndCharacterOfPosition(d.start)
      const src = d.file.text.split('\n')[line]?.trim()
      return `${d.file.fileName}:${line + 1}: ${msg}\n    > ${src}`
    })
    expect(messages).toEqual([])
  }, 60_000)
})
