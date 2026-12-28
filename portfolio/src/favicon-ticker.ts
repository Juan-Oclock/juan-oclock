// One worker per hidden interval. The page owns the artwork and stops this
// clock on return, navigation, or a change to reduced motion.
self.addEventListener('message', ({ data: frameMs }: MessageEvent<number>) => {
  setInterval(() => self.postMessage(null), frameMs)
}, { once: true })
