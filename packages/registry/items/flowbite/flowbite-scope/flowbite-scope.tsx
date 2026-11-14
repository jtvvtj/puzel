import { useEffect, useRef, type ReactNode } from "react"

/**
 * Reimplementación mínima (React + DOM, sin dependencias) del JavaScript de Flowbite para los
 * atributos `data-*` de sus ejemplos: dropdown, collapse, modal, drawer, accordion, tabs, carousel,
 * tooltip, popover, speed dial, dismiss, input counter y copiar al portapapeles.
 *
 * Todo se busca DENTRO del contenedor (no en `document`), así varias instancias del mismo
 * componente en el canvas no se pisan aunque repitan ids.
 */
export interface FlowbiteScopeProps {
  children?: ReactNode
  /** Clases del contenedor (por defecto `contents`, no afecta al layout). */
  className?: string
}

export function FlowbiteScope({ children, className }: FlowbiteScopeProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    return initFlowbite(root)
  }, [])
  return (
    <div ref={ref} className={className || "contents"}>
      {children}
    </div>
  )
}

type Placement = "top" | "bottom" | "left" | "right"

const ACC_ACTIVE = "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
const ACC_INACTIVE = "text-gray-500 dark:text-gray-400"
const TAB_ACTIVE = "text-blue-600 hover:text-blue-600 dark:text-blue-500 dark:hover:text-blue-500 border-blue-600 dark:border-blue-500"
const TAB_INACTIVE =
  "dark:border-transparent text-gray-500 hover:text-gray-600 dark:text-gray-400 border-gray-100 hover:border-gray-300 dark:border-gray-700 dark:hover:text-gray-300"
const DOT_ACTIVE = "bg-white dark:bg-gray-800"
const DOT_INACTIVE = "bg-white/50 dark:bg-gray-800/50 hover:bg-white dark:hover:bg-gray-800"
const BACKDROP = "fixed inset-0 z-40 bg-gray-900/50 dark:bg-gray-900/80"

const words = (s: string | null | undefined) => (s ?? "").split(/\s+/).filter(Boolean)
const addC = (el: Element, s: string) => el.classList.add(...words(s))
const delC = (el: Element, s: string) => el.classList.remove(...words(s))

/** Activa los comportamientos de Flowbite dentro de `root`. Devuelve la función de limpieza. */
export function initFlowbite(root: HTMLElement): () => void {
  const cleanups: (() => void)[] = []
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: boolean | AddEventListenerOptions) => {
    el.addEventListener(type, fn as EventListener, opts)
    cleanups.push(() => el.removeEventListener(type, fn as EventListener, opts))
  }
  const byId = (raw: string | null): HTMLElement | null => {
    const id = (raw ?? "").replace(/^#/, "").trim()
    if (!id) return null
    try {
      return root.querySelector<HTMLElement>("#" + CSS.escape(id))
    } catch {
      return null
    }
  }
  const all = (sel: string, el: ParentNode = root) => Array.from(el.querySelectorAll<HTMLElement>(sel))

  // ── posicionamiento simple (reemplaza a Popper) ──
  const placeFloating = (floating: HTMLElement, ref: HTMLElement, placement: string | null, gap = 8) => {
    const [side = "bottom", align] = (placement || "bottom").split("-") as [Placement, string | undefined]
    floating.style.position = "fixed"
    floating.style.margin = "0"
    floating.style.inset = "auto"
    const r = ref.getBoundingClientRect()
    const f = floating.getBoundingClientRect()
    let top = 0
    let left = 0
    if (side === "top" || side === "bottom") {
      top = side === "top" ? r.top - f.height - gap : r.bottom + gap
      left = align === "start" ? r.left : align === "end" ? r.right - f.width : r.left + r.width / 2 - f.width / 2
    } else {
      left = side === "left" ? r.left - f.width - gap : r.right + gap
      top = align === "start" ? r.top : align === "end" ? r.bottom - f.height : r.top + r.height / 2 - f.height / 2
    }
    const vw = window.innerWidth
    const vh = window.innerHeight
    left = Math.max(4, Math.min(left, vw - f.width - 4))
    top = Math.max(4, Math.min(top, Math.max(4, vh - f.height - 4)))
    floating.style.top = `${Math.round(top)}px`
    floating.style.left = `${Math.round(left)}px`
  }

  // ── elementos flotantes abiertos (dropdowns) para reposicionar y cerrar al hacer clic fuera ──
  const openFloating = new Map<HTMLElement, { trigger: HTMLElement; placement: string | null }>()
  const reposition = () => openFloating.forEach((v, el) => placeFloating(el, v.trigger, v.placement, 10))
  on(window, "resize", reposition)
  on(window, "scroll", reposition, true)

  const showDropdown = (menu: HTMLElement, trigger: HTMLElement) => {
    menu.classList.remove("hidden")
    menu.classList.add("block")
    trigger.setAttribute("aria-expanded", "true")
    const placement = trigger.getAttribute("data-dropdown-placement")
    openFloating.set(menu, { trigger, placement })
    placeFloating(menu, trigger, placement, 10)
  }
  const hideDropdown = (menu: HTMLElement) => {
    menu.classList.add("hidden")
    menu.classList.remove("block")
    openFloating.get(menu)?.trigger.setAttribute("aria-expanded", "false")
    openFloating.delete(menu)
  }

  // ── backdrops (modal / drawer) ──
  const backdrops = new Map<HTMLElement, HTMLElement>()
  const addBackdrop = (owner: HTMLElement, onClick?: () => void) => {
    if (backdrops.has(owner)) return
    const b = document.createElement("div")
    b.className = BACKDROP
    b.setAttribute("data-flowbite-backdrop", "")
    if (onClick) b.addEventListener("click", onClick)
    owner.parentElement?.insertBefore(b, owner)
    backdrops.set(owner, b)
  }
  const removeBackdrop = (owner: HTMLElement) => {
    backdrops.get(owner)?.remove()
    backdrops.delete(owner)
  }
  cleanups.push(() => backdrops.forEach((b) => b.remove()))

  // ── modal ──
  const showModal = (m: HTMLElement) => {
    m.classList.remove("hidden")
    m.classList.add("flex")
    m.setAttribute("aria-modal", "true")
    m.setAttribute("role", "dialog")
    m.removeAttribute("aria-hidden")
    addBackdrop(m)
  }
  const hideModal = (m: HTMLElement) => {
    m.classList.add("hidden")
    m.classList.remove("flex")
    m.setAttribute("aria-hidden", "true")
    m.removeAttribute("aria-modal")
    removeBackdrop(m)
  }
  const isModalOpen = (m: HTMLElement) => !m.classList.contains("hidden")

  // ── drawer ──
  const drawerHiddenClass = (placement: string | null) =>
    placement === "right" ? "translate-x-full" : placement === "top" ? "-translate-y-full" : placement === "bottom" ? "translate-y-full" : "-translate-x-full"
  const drawerPlacement = (d: HTMLElement, trigger?: HTMLElement) => {
    const p = trigger?.getAttribute("data-drawer-placement") || d.getAttribute("data-drawer-placement")
    if (p) return p
    for (const c of ["translate-x-full", "-translate-y-full", "translate-y-full"]) if (d.classList.contains(c)) return c === "translate-x-full" ? "right" : c === "-translate-y-full" ? "top" : "bottom"
    return "left"
  }
  const drawerState = new Map<HTMLElement, string>()
  const isDrawerOpen = (d: HTMLElement) => drawerState.has(d)
  const showDrawer = (d: HTMLElement, trigger?: HTMLElement) => {
    const p = drawerPlacement(d, trigger)
    d.classList.remove(drawerHiddenClass(p), "hidden")
    d.classList.add("transform-none")
    d.setAttribute("aria-modal", "true")
    d.removeAttribute("aria-hidden")
    drawerState.set(d, p)
    const noBackdrop = (trigger?.getAttribute("data-drawer-backdrop") ?? d.getAttribute("data-drawer-backdrop")) === "false"
    if (!noBackdrop) addBackdrop(d, () => hideDrawer(d))
  }
  const hideDrawer = (d: HTMLElement) => {
    const p = drawerState.get(d) ?? drawerPlacement(d)
    d.classList.remove("transform-none")
    d.classList.add(drawerHiddenClass(p))
    d.setAttribute("aria-hidden", "true")
    d.removeAttribute("aria-modal")
    drawerState.delete(d)
    removeBackdrop(d)
  }

  // ── accordion ──
  const accordions = all("[data-accordion]")
  const accTriggers = (acc: HTMLElement) => all("[data-accordion-target]", acc).filter((t) => t.closest("[data-accordion]") === acc)
  const setAcc = (acc: HTMLElement, trigger: HTMLElement, open: boolean) => {
    const panel = byId(trigger.getAttribute("data-accordion-target"))
    const active = acc.getAttribute("data-active-classes") || ACC_ACTIVE
    const inactive = acc.getAttribute("data-inactive-classes") || ACC_INACTIVE
    trigger.setAttribute("aria-expanded", String(open))
    if (open) {
      delC(trigger, inactive)
      addC(trigger, active)
    } else {
      delC(trigger, active)
      addC(trigger, inactive)
    }
    panel?.classList.toggle("hidden", !open)
    const icon = trigger.querySelector("[data-accordion-icon]")
    icon?.classList.toggle("rotate-180", open)
  }
  for (const acc of accordions) for (const t of accTriggers(acc)) setAcc(acc, t, t.getAttribute("aria-expanded") === "true")

  // ── tabs ──
  const tabLists = all("[data-tabs-toggle]")
  const activateTab = (list: HTMLElement, tab: HTMLElement) => {
    const active = list.getAttribute("data-tabs-active-classes") || TAB_ACTIVE
    const inactive = list.getAttribute("data-tabs-inactive-classes") || TAB_INACTIVE
    for (const t of all("[data-tabs-target]", list)) {
      const on = t === tab
      t.setAttribute("aria-selected", String(on))
      if (on) {
        delC(t, inactive)
        addC(t, active)
      } else {
        delC(t, active)
        addC(t, inactive)
      }
      byId(t.getAttribute("data-tabs-target"))?.classList.toggle("hidden", !on)
    }
  }
  for (const list of tabLists) {
    const tabs = all("[data-tabs-target]", list)
    const first = tabs.find((t) => t.getAttribute("aria-selected") === "true") ?? tabs[0]
    if (first) activateTab(list, first)
  }

  // ── carousel ──
  for (const car of all("[data-carousel]")) {
    const items = all("[data-carousel-item]", car)
    if (!items.length) continue
    const dots = all("[data-carousel-slide-to]", car)
    let idx = Math.max(0, items.findIndex((i) => i.getAttribute("data-carousel-item") === "active"))
    const go = (n: number) => {
      idx = (n + items.length) % items.length
      items.forEach((it, i) => {
        it.classList.toggle("hidden", i !== idx)
        it.classList.toggle("z-20", i === idx)
      })
      dots.forEach((d, i) => {
        d.setAttribute("aria-current", String(i === idx))
        if (i === idx) {
          delC(d, DOT_INACTIVE)
          addC(d, DOT_ACTIVE)
        } else {
          delC(d, DOT_ACTIVE)
          addC(d, DOT_INACTIVE)
        }
      })
    }
    go(idx)
    for (const p of all("[data-carousel-prev]", car)) on(p, "click", () => go(idx - 1))
    for (const n of all("[data-carousel-next]", car)) on(n, "click", () => go(idx + 1))
    dots.forEach((d, i) => on(d, "click", () => go(i)))
    if (car.getAttribute("data-carousel") === "slide") {
      const timer = window.setInterval(() => go(idx + 1), 3000)
      cleanups.push(() => window.clearInterval(timer))
    }
  }

  // ── tooltips / popovers / dropdowns con hover / speed dial ──
  const showTip = (tip: HTMLElement, trigger: HTMLElement, placement: string | null) => {
    tip.classList.remove("invisible", "opacity-0", "hidden")
    tip.classList.add("visible", "opacity-100")
    placeFloating(tip, trigger, placement, 8)
  }
  const hideTip = (tip: HTMLElement) => {
    tip.classList.remove("visible", "opacity-100")
    tip.classList.add("invisible", "opacity-0")
  }
  const hoverPair = (trigger: HTMLElement, target: HTMLElement, show: () => void, hide: () => void, keepOnTarget: boolean) => {
    let t = 0
    const enter = () => {
      window.clearTimeout(t)
      show()
    }
    const leave = () => {
      window.clearTimeout(t)
      t = window.setTimeout(hide, keepOnTarget ? 120 : 0)
    }
    on(trigger, "mouseenter", enter)
    on(trigger, "mouseleave", leave)
    on(trigger, "focus", enter)
    on(trigger, "blur", leave)
    if (keepOnTarget) {
      on(target, "mouseenter", enter)
      on(target, "mouseleave", leave)
    }
    cleanups.push(() => window.clearTimeout(t))
  }
  for (const trig of all("[data-tooltip-target]")) {
    const tip = byId(trig.getAttribute("data-tooltip-target"))
    if (!tip) continue
    const placement = trig.getAttribute("data-tooltip-placement") || "top"
    if (trig.getAttribute("data-tooltip-trigger") === "click")
      on(trig, "click", () => (tip.classList.contains("invisible") ? showTip(tip, trig, placement) : hideTip(tip)))
    else hoverPair(trig, tip, () => showTip(tip, trig, placement), () => hideTip(tip), false)
  }
  for (const trig of all("[data-popover-target]")) {
    const pop = byId(trig.getAttribute("data-popover-target"))
    if (!pop) continue
    const placement = trig.getAttribute("data-popover-placement") || "top"
    if (trig.getAttribute("data-popover-trigger") === "click")
      on(trig, "click", () => (pop.classList.contains("invisible") ? showTip(pop, trig, placement) : hideTip(pop)))
    else hoverPair(trig, pop, () => showTip(pop, trig, placement), () => hideTip(pop), true)
  }
  for (const trig of all("[data-dropdown-toggle]")) {
    if (trig.getAttribute("data-dropdown-trigger") !== "hover") continue
    const menu = byId(trig.getAttribute("data-dropdown-toggle"))
    if (menu) hoverPair(trig, menu, () => showDropdown(menu, trig), () => hideDropdown(menu), true)
  }
  for (const trig of all("[data-dial-toggle]")) {
    const menu = byId(trig.getAttribute("data-dial-toggle"))
    if (!menu) continue
    const show = () => {
      menu.classList.remove("hidden")
      trig.setAttribute("aria-expanded", "true")
    }
    const hide = () => {
      menu.classList.add("hidden")
      trig.setAttribute("aria-expanded", "false")
    }
    if (trig.getAttribute("data-dial-trigger") === "click") on(trig, "click", () => (menu.classList.contains("hidden") ? show() : hide()))
    else hoverPair(trig.closest<HTMLElement>("[data-dial-init]") ?? trig, menu, show, hide, true)
  }

  // ── clics delegados ──
  on(root, "click", (e) => {
    const target = e.target as HTMLElement | null
    if (!target) return
    const pick = (attr: string) => target.closest<HTMLElement>(`[${attr}]`)
    const prevent = (el: HTMLElement) => {
      if (el.tagName === "A") e.preventDefault()
    }

    let el: HTMLElement | null
    if ((el = pick("data-collapse-toggle"))) {
      const t = byId(el.getAttribute("data-collapse-toggle"))
      if (t) {
        const open = t.classList.toggle("hidden") === false
        el.setAttribute("aria-expanded", String(open))
      }
      prevent(el)
    }
    if ((el = pick("data-dropdown-toggle")) && el.getAttribute("data-dropdown-trigger") !== "hover") {
      const menu = byId(el.getAttribute("data-dropdown-toggle"))
      if (menu) (openFloating.has(menu) ? hideDropdown(menu) : showDropdown(menu, el))
      prevent(el)
    }
    if ((el = pick("data-accordion-target"))) {
      const acc = el.closest<HTMLElement>("[data-accordion]")
      if (acc) {
        const open = el.getAttribute("aria-expanded") !== "true"
        if (open && acc.getAttribute("data-accordion") !== "open")
          for (const t of accTriggers(acc)) if (t !== el) setAcc(acc, t, false)
        setAcc(acc, el, open)
      }
    }
    if ((el = pick("data-tabs-target"))) {
      const list = el.closest<HTMLElement>("[data-tabs-toggle]")
      if (list) activateTab(list, el)
      prevent(el)
    }
    if ((el = pick("data-modal-hide"))) {
      const m = byId(el.getAttribute("data-modal-hide"))
      if (m) hideModal(m)
    } else if ((el = pick("data-modal-show"))) {
      const m = byId(el.getAttribute("data-modal-show"))
      if (m) showModal(m)
    } else if ((el = pick("data-modal-toggle") ?? pick("data-modal-target"))) {
      const m = byId(el.getAttribute("data-modal-toggle") ?? el.getAttribute("data-modal-target"))
      if (m) (isModalOpen(m) ? hideModal(m) : showModal(m))
    } else {
      // clic en el fondo del modal (fuera del contenido) lo cierra salvo backdrop estático
      const m = target.closest<HTMLElement>("[aria-modal='true'][role='dialog']")
      if (m && target === m && m.getAttribute("data-modal-backdrop") !== "static") hideModal(m)
    }
    if ((el = pick("data-drawer-hide") ?? pick("data-drawer-dismiss"))) {
      const d = byId(el.getAttribute("data-drawer-hide") ?? el.getAttribute("data-drawer-dismiss"))
      if (d) hideDrawer(d)
    } else if ((el = pick("data-drawer-show"))) {
      const d = byId(el.getAttribute("data-drawer-show"))
      if (d) showDrawer(d, el)
    } else if ((el = pick("data-drawer-toggle") ?? pick("data-drawer-target"))) {
      const d = byId(el.getAttribute("data-drawer-toggle") ?? el.getAttribute("data-drawer-target"))
      if (d) (isDrawerOpen(d) ? hideDrawer(d) : showDrawer(d, el))
    }
    if ((el = pick("data-dismiss-target"))) {
      byId(el.getAttribute("data-dismiss-target"))?.classList.add("hidden")
    }
    if ((el = pick("data-copy-to-clipboard-target"))) {
      const src = byId(el.getAttribute("data-copy-to-clipboard-target"))
      const text = src ? ("value" in src ? String((src as HTMLInputElement).value) : src.textContent ?? "") : ""
      void navigator.clipboard?.writeText(text).catch(() => undefined)
    }
    const inc = pick("data-input-counter-increment")
    const dec = inc ? null : pick("data-input-counter-decrement")
    if (inc || dec) {
      const btn = (inc ?? dec)!
      const input = byId(btn.getAttribute(inc ? "data-input-counter-increment" : "data-input-counter-decrement")) as HTMLInputElement | null
      if (input) {
        const min = Number(input.getAttribute("data-input-counter-min") ?? -Infinity)
        const max = Number(input.getAttribute("data-input-counter-max") ?? Infinity)
        const cur = Number(input.value) || 0
        const next = Math.max(min, Math.min(max, cur + (inc ? 1 : -1)))
        input.value = String(next)
      }
    }
  })

  // cerrar dropdowns con clic fuera y Escape
  on(document, "click", (e) => {
    const t = e.target as Node | null
    openFloating.forEach((v, menu) => {
      if (t && (menu.contains(t) || v.trigger.contains(t))) return
      hideDropdown(menu)
    })
  })
  on(document, "keydown", (e) => {
    if (e.key !== "Escape") return
    openFloating.forEach((_, m) => hideDropdown(m))
    for (const m of all("[aria-modal='true'][role='dialog']")) hideModal(m)
    drawerState.forEach((_, d) => hideDrawer(d))
  })

  return () => {
    for (const c of cleanups.reverse()) c()
  }
}
