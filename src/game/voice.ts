export const voiceGoal = 3

export async function listenForVoice(update: (seconds: number) => void, finish: (success: boolean) => void) {
  const stream = await navigator.mediaDevices?.getUserMedia({ audio: true, video: false })
  if (!stream) throw new Error('Microphone unavailable')
  let context: AudioContext | undefined
  let timer: number | undefined
  let running = true
  const stop = () => {
    if (!running) return
    running = false
    clearInterval(timer)
    stream.getTracks().forEach(track => track.stop())
    if (context) void context.close()
  }
  try {
    context = new AudioContext()
    await context.resume()
    const analyser = context.createAnalyser()
    context.createMediaStreamSource(stream).connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const start = performance.now()
    let last = start
    let seconds = 0
    timer = window.setInterval(() => {
      const now = performance.now()
      analyser.getFloatTimeDomainData(samples)
      const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
      if (!document.hidden && rms >= .025) seconds += Math.min(now - last, 100) / 1000
      last = now
      update(Math.min(seconds, voiceGoal))
      if (seconds >= voiceGoal || now - start >= 30000) {
        stop()
        finish(seconds >= voiceGoal)
      }
    }, 50)
  } catch (error) {
    stop()
    throw error
  }
  return stop
}
