#!/usr/bin/env python3
"""
Junta las fuentes de las reglas de Puzel (normas, programas grandes comparados y guías) en data/reglas/fuentes.json y
docs/reglas/FUENTES.md. Solo cita y enlaza: no copia nada de las fuentes.

Uso: python3 scripts/fuentes-reglas.py <carpeta-del-repo> [<carpeta-con-REGLAS.md-y-TABLA.md>]
Lee <repo>/docs/reglas/*.md y, si se da, REGLAS.md y TABLA.md de la segunda carpeta.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

PERFILES = {
    'agentes-ia': 'Agentes de IA', 'bibliotecas': 'Bibliotecas', 'electronica': 'Electrónica', 'ingenieria-inversa': 'Ingeniería inversa',
    'juegos': 'Juegos', 'terminal': 'Programas de terminal', 'universales': 'Cualquier programa', 'web-empresarial': 'Web empresarial',
    'REGLAS': 'Apps web', 'TABLA': 'Apps web',
}
NORMAS = re.compile(r'(^|\.)(owasp\.org|nist\.gov|iso\.org|w3\.org|rfc-editor\.org|ietf\.org|mitre\.org|cisa\.gov|europa\.eu|pcisecuritystandards\.org|bestpractices\.dev|ntia\.gov|spdx\.org|semver\.org|keepachangelog\.com|slsa\.dev|openssf\.org|cyclonedx\.org|iec\.ch|misra\.org\.uk|modelcontextprotocol\.io|unicode\.org|ecma-international\.org|whatwg\.org|first\.org|cve\.org|reuse\.software|conventionalcommits\.org|clig\.dev|no-color\.org|freedesktop\.org|opengroup\.org|gnu\.org|pypa\.io|python\.org/dev/peps|peps\.python\.org|ansi\.org|ieee\.org|ipc\.org|ul\.com|fcc\.gov|eff\.org|wcag)', re.I)
NORMAS_REPO = re.compile(r'^(owasp|ossf|openssf|cyclonedx|spdx|slsa-framework|modelcontextprotocol|w3c|whatwg|tc39|pypa|python/peps|cncf|in-toto|sigstore)(/|$)', re.I)
REPO = re.compile(r'^(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org)$', re.I)
ENLACE = re.compile(r'\[([^\]]+)\]\((https?://[^)\s]+)\)|<(https?://[^>\s]+)>|(?<![(<\[])(https?://[^\s)>\]`|]+)')
REGLA = re.compile(r'^\*\*([A-Z]{1,4}-?\d{1,3}) · (.+?)\.?\*\*')
REGLA_NUM = re.compile(r'^\*\*(\d{1,3})\. (.+?)\.?\*\*')


def limpiar(u: str) -> str:
    return u.rstrip('.,;:')


def grupo(u: str) -> tuple[str, str, str]:
    """(grupo, clave, nombre por omisión) de un enlace."""
    p = urlparse(u)
    host = p.netloc.lower().removeprefix('www.')
    partes = [x for x in p.path.split('/') if x]
    if REPO.match(host) and len(partes) >= 2:
        repo = f'{partes[0]}/{partes[1]}'.removesuffix('.git')
        if NORMAS_REPO.match(repo):
            return 'normas', u, repo
        return 'programas', f'https://{host}/{repo}', repo
    if NORMAS.search(host + p.path):
        return 'normas', u, host
    return 'guias', u, host


NO_FUENTE = re.compile(r'[<…{}]|//(localhost|127\.|169\.254\.|0\.0\.0\.0|example\.(com|org)|ejemplo\.)', re.I)


def leer(f: Path, perfil: str, fuentes: dict):
    regla = None
    bloques: dict[str, str] = {}
    sueltas: list[tuple[str, str]] = []
    for linea in f.read_text(encoding='utf-8').splitlines():
        m = REGLA.match(linea) or REGLA_NUM.match(linea)
        if m:
            n, t = m.group(1), re.sub(r'[`*]', '', m.group(2)).strip()
            regla = f'{n} · {t}' if not n.isdigit() else t
        elif linea.startswith('#'):
            regla = None
        if regla:
            bloques[regla] = bloques.get(regla, '') + '\n' + linea.lower()
        for e in ENLACE.finditer(linea):
            texto = e.group(1)
            u = limpiar(e.group(2) or e.group(3) or e.group(4))
            if NO_FUENTE.search(u):
                continue
            g, clave, nombre = grupo(u)
            t = re.sub(r'[`*]', '', texto or '').strip()
            if t and g != 'programas' and not re.fullmatch(r'[\d\s.,#§-]*', t) and len(t) > 2:
                nombre = t[:90] if len(t) >= 8 else f'{urlparse(u).netloc.removeprefix("www.")} · {t}'
            elif g != 'programas':
                p = urlparse(u)
                nombre = (p.netloc.removeprefix('www.') + p.path.rstrip('/'))[:90]
            if not regla:
                sueltas.append((clave, texto or ''))
            x = fuentes.setdefault(clave, {'grupo': g, 'nombre': nombre, 'url': clave, 'para': [], 'perfiles': [], 'citas': 0})
            x['citas'] += 1
            if perfil not in x['perfiles']:
                x['perfiles'].append(perfil)
            para = regla or f'Perfil «{perfil}»'
            if para not in x['para']:
                x['para'].append(para)
    # las fuentes citadas fuera de una regla: sirvieron para las reglas que las nombran
    for clave, texto in sueltas:
        x = fuentes[clave]
        nombres = {n.lower() for n in (x['nombre'], x['nombre'].split('/')[-1], re.sub(r'[`*]', '', texto).strip()) if len(n) >= 5}
        for r, b in bloques.items():
            if any(n in b for n in nombres) and r not in x['para']:
                x['para'].append(r)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    repo = Path(sys.argv[1])
    otras = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    fuentes: dict = {}
    for f in sorted((repo / 'docs' / 'reglas').glob('*.md')):
        if f.stem in PERFILES:
            leer(f, PERFILES[f.stem], fuentes)
    if otras:
        for n in ('REGLAS.md', 'TABLA.md'):
            if (otras / n).exists():
                leer(otras / n, PERFILES[n[:-3]], fuentes)
    # «Perfil …» solo si no sirvió para ninguna regla en particular
    for x in fuentes.values():
        reglas = [p for p in x['para'] if not p.startswith('Perfil «')]
        x['para'] = reglas or x['para']
    titulos = {'normas': 'Normas', 'programas': 'Programas grandes comparados', 'guias': 'Guías'}
    expl = {
        'normas': 'Normas y estándares reconocidos (OWASP, NIST, ISO, W3C y otros) en los que se apoya cada regla.',
        'programas': 'Programas de código abierto grandes que se revisaron para ver cómo resuelven cada regla de verdad.',
        'guias': 'Documentación, guías y artículos que explican el porqué o el cómo de una regla.',
    }
    grupos = []
    for g in ('normas', 'programas', 'guias'):
        lista = sorted((x for x in fuentes.values() if x['grupo'] == g), key=lambda x: (-len(x['para']), x['nombre'].lower()))
        grupos.append({'id': g, 'titulo': titulos[g], 'explica': expl[g], 'fuentes': [{k: x[k] for k in ('nombre', 'url', 'para', 'perfiles', 'citas')} for x in lista]})
    salida = {'generado': date.today().isoformat(), 'enlaces': sum(x['citas'] for x in fuentes.values()), 'grupos': grupos}
    (repo / 'data' / 'reglas').mkdir(parents=True, exist_ok=True)
    (repo / 'data' / 'reglas' / 'fuentes.json').write_text(json.dumps(salida, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    md = ['# De dónde salen las reglas', '',
          f'Generado el {salida["generado"]} con `scripts/fuentes-reglas.py` a partir de los documentos de reglas ({salida["enlaces"]} enlaces).',
          'Solo se citan y enlazan: cada fuente es de sus autores. Junto a cada una, para qué reglas sirvió.', '']
    for g in grupos:
        md += [f'## {g["titulo"]} ({len(g["fuentes"])})', '', g['explica'], '']
        for x in g['fuentes']:
            para = '; '.join(x['para'][:6]) + (f'; y {len(x["para"]) - 6} más' if len(x['para']) > 6 else '')
            md.append(f'- [{x["nombre"]}]({x["url"]}) · {", ".join(x["perfiles"])}. Sirvió para: {para}.')
        md.append('')
    (repo / 'docs' / 'reglas' / 'FUENTES.md').write_text('\n'.join(md), encoding='utf-8')
    print(salida['enlaces'], 'enlaces;', ', '.join(f'{g["titulo"]}: {len(g["fuentes"])}' for g in grupos))


if __name__ == '__main__':
    main()
