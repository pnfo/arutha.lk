/** small global ui state: the toast and the abbreviation popover */
import { reactive, ref } from 'vue'

const toastMsg = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
export function toast(msg: string, ms = 2200) {
  toastMsg.value = msg
  clearTimeout(timer)
  timer = setTimeout(() => (toastMsg.value = ''), ms)
}
export const useToast = () => toastMsg

/** the abbreviation popover: its text and the rectangle of the abbreviation */
export const popover = reactive({ text: '', abbr: '', x: 0, y: 0, below: true, maxH: 0 })
export function showPopover(el: Element, abbr: string, text: string) {
  const r = el.getBoundingClientRect()
  // below the abbreviation when there is more room there; a long text (a source with many editions) scrolls inside the room there is
  const below = r.top < window.innerHeight / 2
  Object.assign(popover, { text, abbr, x: Math.min(Math.max(r.left + r.width / 2, 136), window.innerWidth - 136), below, y: below ? r.bottom + 6 : r.top - 6,
    maxH: Math.max(80, (below ? window.innerHeight - r.bottom : r.top) - 16) })
}
export const hidePopover = () => { popover.text = '' }
