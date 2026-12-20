# La terminal de Puzel: tu configuración de siempre, más dos marcas invisibles para saber qué programa está corriendo.
[[ -r /etc/profile ]] && . /etc/profile
if [[ -r ~/.bash_profile ]]; then . ~/.bash_profile; elif [[ -r ~/.bash_login ]]; then . ~/.bash_login; elif [[ -r ~/.profile ]]; then . ~/.profile; else [[ -r ~/.bashrc ]] && . ~/.bashrc; fi
__puzel_listo=
__puzel_antes() {
  [[ -n $COMP_LINE || -z $__puzel_listo ]] && return
  [[ $BASH_COMMAND == "${PROMPT_COMMAND[0]-}" || $BASH_COMMAND == __puzel_* ]] && return
  __puzel_listo=
  local c=${BASH_COMMAND//[$'\a\e\n;']/ }
  printf '\e]633;E;%s\a' "${c:0:200}"
}
__puzel_despues() { local s=$?; printf '\e]633;D;%s\a\e]633;A\a' "$s"; return "$s"; }
__puzel_fin() { __puzel_listo=1; }
if [[ $(declare -p PROMPT_COMMAND 2>/dev/null) == 'declare -a'* ]]; then PROMPT_COMMAND=(__puzel_despues "${PROMPT_COMMAND[@]}" __puzel_fin)
else PROMPT_COMMAND="__puzel_despues${PROMPT_COMMAND:+; ${PROMPT_COMMAND%;}}; __puzel_fin"; fi
trap __puzel_antes DEBUG
# En la carpeta de una app, la IA abre viendo solo esa app. «command claude» la abre como siempre.
__puzel_ia() {
  local que=$1 app=; shift
  if [[ -n $PUZEL_BIN && -n $PUZEL_RAIZ && $PWD/ == "$PUZEL_RAIZ"/[a-z0-9]* ]]; then app=${PWD#"$PUZEL_RAIZ"/}; app=$PUZEL_RAIZ/${app%%/*}; fi
  if [[ -n $app && -d $app/.puzel ]] && type -P "$que" > /dev/null; then PUZEL_TALLER=$PUZEL_RAIZ "$PUZEL_NODO" "$PUZEL_BIN" dentro "$que" --dir "$app" -- "$@"
  elif type -P "$que" > /dev/null; then command "$que" "$@"
  else printf '\n  %s no está instalado. En Puzel, abre «Conectar» para instalarlo.\n\n' "$que"; return 127; fi
}
claude() { __puzel_ia claude "$@"; }
opencode() { __puzel_ia opencode "$@"; }
