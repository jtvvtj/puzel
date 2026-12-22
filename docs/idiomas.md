# Puzel en español, inglés y chino

La pantalla, los avisos y los mensajes del programa están en **español, inglés y chino simplificado**. Al abrirlo por primera vez usa el idioma de tu computador, y se cambia cuando quieras en **Ajustes**.

<p align="center">
  <img src="../assets/capturas/idioma-chino.webp" alt="La página Apps ya hechas con Puzel en chino simplificado" width="80%">
</p>

Todavía en español: estas guías, los requisitos y condiciones de cada ficha de la Tienda, y parte de las descripciones del catálogo de apps (se están traduciendo). El [README](../README.md) está en inglés.

## Guía para traducir

Guía para pasar los textos de Puzel a claves y traducirlos, la hagas tú o un asistente de IA. Base: `apps/studio/src/lib/idioma.ts` (pantalla) y `data/idiomas/{es,en,zh}.json` (los textos).

## Reglas al pasar textos a claves (pantalla)
1. **Todo texto que ve la persona** va por `t()`: lo que está entre etiquetas JSX, y los atributos `aria-label`, `title`,
   `placeholder`, `alt`, y los textos de `toast(...)`, botones y menús. **No** se pasan: nombres de marcas (Vercel, GitHub,
   OpenCode…), código, rutas, nombres de archivos, clases CSS, `data-testid`, ni el contenido de las apps de la persona.
2. En componentes: `const t = useT()` y `t('clave')`. Fuera de componentes (constantes, funciones sueltas): importar `t` de
   `@/lib/idioma`; si la constante se arma una vez al cargar, convertirla en función para que cambie con el idioma.
3. **Claves**: `<sección>.<parte>.<qué>` en español sin tildes, minúsculas y puntos: `ajustes.idioma.titulo`,
   `revisar.urgente.vacio`, `menu.apps_hechas`. Una clave por frase completa (no armar frases pegando pedazos: cada idioma
   ordena distinto). Si dos lugares dicen exactamente lo mismo con el mismo sentido, usar `comun.<qué>`.
4. **Variables**: `{nombre}` para insertar, y `{n|singular|plural}` para elegir por cantidad (`{n} {n|app|apps}`). En chino no
   hay plural: `{n} 个应用`. Las mismas variables en los tres idiomas (la prueba lo revisa).
5. El texto en español se copia **exacto** (mismas palabras, comillas «», tildes). No mejorarlo ni cambiarlo al pasarlo.
6. Cada clave nueva va en **los tres** archivos (`es.json`, `en.json`, `zh.json`), ordenados por clave. Si todavía no está la
   traducción, poner el español en `en` y `zh` y anotar la clave en el informe: la prueba pasa, pero queda pendiente.
7. No cambiar nada más: ni estilos, ni lógica, ni nombres de componentes. Si un texto no se puede pasar sin cambiar lógica,
   dejarlo y anotarlo.

## Cómo se traduce
- **Tono**: simple, cercano, para alguien que no programa. Inglés: segunda persona («you»), frases cortas, sin jerga.
  Chino simplificado: 你 (no 您), frases cortas, puntuación china (，。：「」), números con cifras árabes.
- Mantener las marcas y nombres propios tal cual. Mantener las variables `{x}` y el formato `{n|…|…}`.
- **Glosario fijo** (siempre igual en toda la app):

| Español | English | 中文 |
|---|---|---|
| Puzel | Puzel | Puzel |
| app | app | 应用 |
| pieza / piezas | piece / pieces | 组件 |
| Apps ya hechas | Ready-made apps | 现成应用 |
| Arreglarla | Fix it | 修复它 |
| Tu app | Your app | 你的应用 |
| Revisar | Review | 检查 |
| Terminar | Finish | 完成 |
| Notas | Notes | 笔记 |
| Conectar | Connect | 连接 |
| Ajustes | Settings | 设置 |
| Diseñar a mano | Design by hand | 手动设计 |
| Íconos y letras | Icons and fonts | 图标和字体 |
| Mapa de piezas | Pieces map | 组件地图 |
| Arquitectura | Architecture | 架构 |
| Diseño del sistema | System design | 系统设计 |
| Infraestructura | Infrastructure | 基础设施 |
| Así va quedando | How it's looking | 当前效果 |
| encierro / encerrada | sandbox / sandboxed | 沙箱 / 在沙箱中 |
| la IA | the AI | AI |
| terminal | terminal | 终端 |
| Abrir terminal | Open terminal | 打开终端 |
| carpeta | folder | 文件夹 |
| cambios | changes | 更改 |
| Programa de terminal | Command-line program | 命令行程序 |
| presupuesto | estimate | 预估费用 |
| regla / reglas | rule / rules | 规则 |
| cumple / falta / sin medir | passes / missing / not measured | 通过 / 缺少 / 未测量 |
| Tu computador | Your computer | 你的电脑 |

## Revisión
`pnpm typecheck`; `npx vitest run` en apps/studio (incluye `lib/idioma.test.ts`: mismas claves y variables en los tres
idiomas); detector de textos en español sin pasar; muestra de diffs por carpeta; fotos de las pantallas principales en
los tres idiomas (que los textos largos del inglés y el chino no rompan botones ni menús).
