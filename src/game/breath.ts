export async function requestBreathPermission() {
  try {
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true })
    if (!stream) return false
    stream.getTracks().forEach(track => track.stop())
    return true
  } catch {
    return false
  }
}

export async function listenForBreath(onBreath: () => void, onUnavailable: () => void) {
  const stream = await navigator.mediaDevices?.getUserMedia({ audio: true })
  if (!stream) throw new Error('Microphone unavailable')
  const context = new AudioContext()
  try {
    await context.resume()
  } catch (error) {
    stream.getTracks().forEach(track => track.stop())
    void context.close()
    throw error
  }
  const analyzer = context.createAnalyser()
  context.createMediaStreamSource(stream).connect(analyzer)
  const samples = new Float32Array(analyzer.fftSize)
  let loudFrames = 0
  let animation = 0
  let stopped = false
  function stop() {
    if (stopped) return
    stopped = true
    clearTimeout(timeout)
    cancelAnimationFrame(animation)
    stream.getTracks().forEach(track => track.stop())
    void context.close()
  }
  function read() {
    analyzer.getFloatTimeDomainData(samples)
    const volume = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
    loudFrames = volume >= .09 ? loudFrames + 1 : 0
    if (loudFrames >= 6) {
      stop()
      onBreath()
    } else animation = requestAnimationFrame(read)
  }
  const timeout = window.setTimeout(() => { stop(); onUnavailable() }, 10000)
  animation = requestAnimationFrame(read)
  return stop
}
