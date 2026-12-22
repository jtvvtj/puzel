/**
 * Colores de VS Code para el control de código, compartidos por el margen del editor (Quick Diff), su «peek» y el
 * editor de diferencias. Valores exactos de los temas Dark Modern / Light Modern (extensions/theme-defaults/themes) y,
 * donde esos temas no dicen nada, de los valores por defecto registrados en el código de VS Code:
 * - editorGutter.* y editorOverviewRuler.*: src/vs/workbench/contrib/scm/common/quickDiff.ts
 *   (secundarios = darken(…, .5 / .4) en oscuro y lighten(…, .7 / .3) en claro; transparent(…, .6) en la regla).
 * - peekView*: src/vs/editor/contrib/peekView/browser/peekView.ts
 * - diffEditor.*: src/vs/platform/theme/common/colors/editorColors.ts
 * - scrollbarSlider.*: src/vs/platform/theme/common/colors/miscColors.ts
 * Claves con el mismo nombre que en VS Code, para buscarlas fácil.
 */
export interface ColoresScm {
  'editor.background': string
  'editorGutter.addedBackground': string
  'editorGutter.modifiedBackground': string
  'editorGutter.deletedBackground': string
  'editorGutter.addedSecondaryBackground': string
  'editorGutter.modifiedSecondaryBackground': string
  'editorGutter.deletedSecondaryBackground': string
  'editorOverviewRuler.addedForeground': string
  'editorOverviewRuler.modifiedForeground': string
  'editorOverviewRuler.deletedForeground': string
  'editorOverviewRuler.border': string
  'editorCursor.foreground': string
  'peekViewTitle.background': string
  'peekViewTitleLabel.foreground': string
  'peekViewTitleDescription.foreground': string
  'diffEditor.insertedLineBackground': string
  'diffEditor.removedLineBackground': string
  'diffEditor.insertedTextBackground': string
  'diffEditor.removedTextBackground': string
  'toolbar.hoverBackground': string
  'icon.foreground': string
  'scrollbarSlider.background': string
  'scrollbarSlider.hoverBackground': string
  'scrollbarSlider.activeBackground': string
  'widget.shadow': string
  'focusBorder': string
  'dropdown.background': string
  'dropdown.border': string
  'dropdown.foreground': string
}

export const OSCURO: ColoresScm = {
  'editor.background': '#1F1F1F',
  'editorGutter.addedBackground': '#2EA043',
  'editorGutter.modifiedBackground': '#0078D4',
  'editorGutter.deletedBackground': '#F85149',
  'editorGutter.addedSecondaryBackground': '#175021',
  'editorGutter.modifiedSecondaryBackground': '#003C6A',
  'editorGutter.deletedSecondaryBackground': '#B90F07',
  'editorOverviewRuler.addedForeground': '#2EA04399',
  'editorOverviewRuler.modifiedForeground': '#0078D499',
  'editorOverviewRuler.deletedForeground': '#F8514999',
  'editorOverviewRuler.border': '#010409',
  'editorCursor.foreground': '#AEAFADB3',
  'peekViewTitle.background': '#252526',
  'peekViewTitleLabel.foreground': '#FFFFFF',
  'peekViewTitleDescription.foreground': '#CCCCCCB3',
  'diffEditor.insertedLineBackground': 'rgba(155, 185, 85, 0.2)',
  'diffEditor.removedLineBackground': 'rgba(255, 0, 0, 0.2)',
  'diffEditor.insertedTextBackground': '#9CCC2C33',
  'diffEditor.removedTextBackground': '#FF000033',
  'toolbar.hoverBackground': '#5A5D5E50',
  'icon.foreground': '#CCCCCC',
  'scrollbarSlider.background': '#79797966',
  'scrollbarSlider.hoverBackground': '#646464B3',
  'scrollbarSlider.activeBackground': '#BFBFBF66',
  'widget.shadow': '#0000005C',
  'focusBorder': '#0078D4',
  'dropdown.background': '#313131',
  'dropdown.border': '#3C3C3C',
  'dropdown.foreground': '#CCCCCC',
}

export const CLARO: ColoresScm = {
  'editor.background': '#FFFFFF',
  'editorGutter.addedBackground': '#2EA043',
  'editorGutter.modifiedBackground': '#005FB8',
  'editorGutter.deletedBackground': '#F85149',
  'editorGutter.addedSecondaryBackground': '#83DB93',
  'editorGutter.modifiedSecondaryBackground': '#3AA0FF',
  'editorGutter.deletedSecondaryBackground': '#FCAAA6',
  'editorOverviewRuler.addedForeground': '#2EA04399',
  'editorOverviewRuler.modifiedForeground': '#005FB899',
  'editorOverviewRuler.deletedForeground': '#F8514999',
  'editorOverviewRuler.border': '#E5E5E5',
  'editorCursor.foreground': '#000000B3',
  'peekViewTitle.background': '#F3F3F3',
  'peekViewTitleLabel.foreground': '#000000',
  'peekViewTitleDescription.foreground': '#616161',
  'diffEditor.insertedLineBackground': 'rgba(155, 185, 85, 0.2)',
  'diffEditor.removedLineBackground': 'rgba(255, 0, 0, 0.2)',
  'diffEditor.insertedTextBackground': '#9CCC2C40',
  'diffEditor.removedTextBackground': '#FF000033',
  'toolbar.hoverBackground': '#B8B8B850',
  'icon.foreground': '#3B3B3B',
  'scrollbarSlider.background': '#64646466',
  'scrollbarSlider.hoverBackground': '#646464B3',
  'scrollbarSlider.activeBackground': '#00000099',
  'widget.shadow': '#00000029',
  'focusBorder': '#005FB8',
  'dropdown.background': '#FFFFFF',
  'dropdown.border': '#CECECE',
  'dropdown.foreground': '#3B3B3B',
}

export const coloresScm = (oscuro: boolean) => (oscuro ? OSCURO : CLARO)

/** Las mismas claves como variables CSS (`--vscode-editorGutter-addedBackground`…), como las pone VS Code. */
export function variablesCss(c: ColoresScm): string {
  return Object.entries(c)
    .map(([k, v]) => `--vscode-${k.replace(/\./g, '-')}: ${v};`)
    .join(' ')
}
