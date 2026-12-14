// Only one request per visible office inbox, including manual refresh and tab resume.
export function watchOffice(refresh: () => Promise<void>, manager: boolean, interval = 20000) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  let running = false
  async function load() {
    if (stopped || running || (manager && document.hidden)) return
    clearTimeout(timer)
    running = true
    try {
      await refresh()
    } finally {
      running = false
      if (!stopped && manager && !document.hidden) timer = setTimeout(load, interval)
    }
  }
  const resume = () => {
    if (document.hidden) clearTimeout(timer)
    else void load()
  }
  if (manager) {
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('focus', resume)
    window.addEventListener('pageshow', resume)
  }
  void load()
  return {
    load,
    close() {
      stopped = true
      clearTimeout(timer)
      if (manager) {
        document.removeEventListener('visibilitychange', resume)
        window.removeEventListener('focus', resume)
        window.removeEventListener('pageshow', resume)
      }
    },
  }
}
