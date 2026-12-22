/**
 * @puzel/html2jsx — convierte snippets HTML/CSS (Uiverse, HyperUI, Flowbite…) en componentes React.
 *
 * - `htmlToJsx` / `convertHtml`: HTML → módulo TSX con export nombrado.
 * - `scopeCss`: aísla CSS bajo una clase.
 * - `analyzeTailwind` / `isPureTailwind` / `suggestRuntime`: decide runtime `react` vs `html-css`.
 */
export {
  convertHtml,
  htmlToJsx,
  type AttributePropBinding,
  type GeneratedProp,
  type HtmlToJsxOptions,
  type HtmlToJsxResult,
  type PropBinding,
  type TextPropBinding,
} from './html-to-jsx'
export { scopeCss, scopeCssDetailed, type ScopeCssOptions, type ScopeCssResult } from './scope-css'
export {
  analyzeTailwind,
  extractClasses,
  extractTailwindClasses,
  isPureTailwind,
  isTailwindClass,
  suggestRuntime,
  type TailwindAnalysis,
} from './tailwind'
export { cssPropertyToCamel, parseStyleAttribute, styleStringToObject, type StyleEntry } from './style'
export { toComponentName } from './utils'
export { toRegistryProps, type RegistryTextProp } from './registry'
export {
  buildHtmlItem,
  cssTargetsRoot,
  type HtmlItemBuild,
  type HtmlItemInput,
  type HtmlItemSource,
  type HtmlRegistryItemJson,
  type LicenseKind,
} from './importer'
