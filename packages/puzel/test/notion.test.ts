import { expect, it } from 'vitest'
import { permitidaNotion, rechazoNotion } from '../src/notion'

const pide = (nombre: string, x: Record<string, unknown>) => rechazoNotion({ name: `notion-${nombre}` }, x)
const t = (name: string, annotations?: object) => ({ name: `notion-${name}`, ...(annotations ? { annotations } : {}) })

it('leer, lo que Notion diga que solo lee; escribir, solo lo de la lista', () => {
  for (const x of [t('search'), t('fetch'), t('query-data-sources'), t('nueva-que-lee', { readOnlyHint: true }), t('create-pages', { readOnlyHint: false }), t('update-page', { destructiveHint: true })]) expect(permitidaNotion(x), x.name).toBe(true)
  for (const x of ['delete-pages', 'delete-databases', 'move-pages', 'restore-version', 'resolve-suggested-edit', 'spawn-session', 'send-message-to-session', 'calendar-create-events', 'create-attachment', 'update-folder', 'una-nueva']) {
    expect(permitidaNotion(t(x)), x).toBe(false)
    expect(pide(x, {}), x).toMatch(/no deja usar/)
  }
  // dice que lee, pero también que destruye
  expect(permitidaNotion(t('search-y-borra', { readOnlyHint: true, destructiveHint: true }))).toBe(false)
})

it('las órdenes de borrar se rechazan a cualquier profundidad, también dentro de un texto que es JSON', () => {
  const malos: unknown[] = [{ in_trash: true }, { a: [{ b: { archived: 'true' } }] }, { allow_deleting_content: 1 }, { ' archived ': true }, JSON.stringify({ in_trash: true }), ` ${JSON.stringify([{ x: JSON.stringify({ archived: true }) }])}`, JSON.stringify(JSON.stringify({ in_trash: true }))]
  for (const x of malos) for (const n of ['create-pages', 'search']) expect(pide(n, { x }), `${n} ${JSON.stringify(x)}`).toMatch(/no se borra nada/)
  for (const x of [{ in_trash: false }, { properties: { Archived: '__YES__' } }, 'el campo in_trash: true borra', '{ esto no es JSON: in_trash }']) expect(pide('create-pages', { x })).toBeNull()
  let hondo: unknown = { in_trash: true }
  for (let n = 0; n < 60; n++) hondo = [hondo]
  expect(pide('create-pages', { x: hondo })).toMatch(/demasiados niveles/)
})

it('en una página, solo los comandos conocidos, y nunca reemplazarla entera', () => {
  for (const command of ['update_content', 'update_properties']) expect(pide('update-page', { page_id: 'x', command })).toBeNull()
  expect(pide('update-page', { command: 'replace_content', new_str: 'x' })).toMatch(/página entera/)
  // con la forma antigua, metida en otro campo o en un texto
  expect(pide('update-page', { data: { command: 'replace_content' } })).toMatch(/página entera/)
  expect(pide('update-page', { command: 'update_content', data: '{"command":"replace_content"}' })).toMatch(/página entera/)
  for (const command of ['otro', 'Replace_Content', ['update_content'], null]) expect(pide('update-page', { command }), String(command)).toMatch(/no se conoce/)
  expect(pide('update-page', { page_id: 'x' })).toMatch(/Falta/)
})

it('en una tabla, solo agregar columnas y cambiarles el nombre', () => {
  const tabla = (statements: unknown, mas = {}) => pide('update-data-source', { data_source_id: 'x', statements, ...mas })
  for (const x of ['ADD COLUMN "Prioridad" SELECT(\'Alta\':red, \'Baja\':blue)', 'RENAME COLUMN "a" TO "b"; add column "c; DROP COLUMN" CHECKBOX;', ['ADD COLUMN "x" NUMBER']]) expect(tabla(x), String(x)).toBeNull()
  for (const x of ['DROP COLUMN "a"', 'ADD COLUMN "a" TEXT; DROP COLUMN "b"', 'ADD COLUMN "a" TEXT\nDROP COLUMN "b"', 'ALTER COLUMN "a" SET SELECT()', 'ADD COLUMN "a" TEXT -- x', 'ADD COLUMN "a" TEXT /* x */', 'ADD COLUMN "a\\" DROP COLUMN "b" TEXT', 'ADD COLUMN "a TEXT', 'ADD COLUMN "a" TEXT ADD COLUMN "b" TEXT', '', ';', [], ['ADD COLUMN "a" TEXT', 'DROP COLUMN "b"'], { a: 1 }, null]) expect(tabla(x), JSON.stringify(x)).toMatch(/agregar columnas/)
  // un campo en null borra su columna; el diseño se reemplaza entero
  for (const x of [{ properties: { a: null } }, { page_layout: {} }, { otro: 1 }]) expect(tabla('ADD COLUMN "x" NUMBER', x)).toMatch(/solo se puede cambiar/)
  expect(pide('create-pages', { statements: 'DROP COLUMN "a"' })).toMatch(/agregar columnas/)
})
