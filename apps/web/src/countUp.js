import { ref, watch } from 'vue'

// O total anda até o valor novo em vez de pular
export function useCountUp(source, duration = 350) {
  const shown = ref(source.value)
  let frame

  watch(source, (target) => {
    cancelAnimationFrame(frame)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return (shown.value = target)
    const from = shown.value
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1)
      shown.value = Math.round(from + (target - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  })

  return shown
}
