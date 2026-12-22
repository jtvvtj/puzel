#!/usr/bin/env bash
# Lee por la entrada los archivos que cambiaron (uno por línea) y dice qué partes hay que probar, como líneas
# «parte=true|false» listas para $GITHUB_OUTPUT. Una línea «*» significa «no sé qué cambió: probar todo».
#   git diff --name-only BASE HEAD | .github/scripts/detectar.sh
set -euo pipefail
partes=(motor pantalla escritorio catalogo apps exportador registro idiomas flujos)
declare -A si=()
marca() { for p in "$@"; do si[$p]=1; done; }
# lo que usan casi todos: el registro de componentes y lo que lo arma
comunes=(motor pantalla exportador registro)

while IFS= read -r f; do
  [[ -n $f ]] || continue
  case $f in
    '*' | package.json | pnpm-lock.yaml | pnpm-workspace.yaml | turbo.json | tsconfig*.json | .npmrc | .nvmrc | \
      .github/workflows/ci.yml | .github/scripts/*)
      marca "${partes[@]}" ;;
    .github/workflows/* | .github/actionlint.yaml) marca flujos ;;
    packages/puzel/src/idioma*) marca motor idiomas ;;
    packages/puzel/*) marca motor ;;
    apps/studio/src/lib/idioma*) marca pantalla idiomas ;;
    apps/studio/*) marca pantalla ;;
    apps/escritorio/*) marca escritorio ;;
    packages/catalog/*) marca catalogo ;;
    packages/registry/* | packages/html2jsx/*) marca "${comunes[@]}" ;;
    # los avisos de licencia se generan desde el registro: si alguien los edita a mano, que se note
    THIRD_PARTY_NOTICES.md | docs/licencias.md) marca registro ;;
    packages/exporter/*) marca motor pantalla exportador ;;
    packages/layout-infer/*) marca pantalla ;;
    data/idiomas/*) marca idiomas motor ;;
    # el índice compacto lo leen el motor y la pantalla; las fichas sueltas, solo el catálogo
    data/apps/index.json) marca apps catalogo motor pantalla ;;
    data/apps/*) marca apps catalogo ;;
    data/*) marca motor pantalla catalogo ;;
  esac
done

for p in "${partes[@]}"; do
  if [[ -n ${si[$p]:-} ]]; then echo "$p=true"; else echo "$p=false"; fi
done
