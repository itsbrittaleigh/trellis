const origWarn = console.warn
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].includes('linkifyjs: already initialized')) {
    return
  }
  origWarn(...args)
}
