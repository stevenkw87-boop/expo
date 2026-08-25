'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const WAVE_BARS = 40

type ListenerStatus = 'idle' | 'listening' | 'error' | 'unsupported'

export type FinalSegment = { text: string; at: number }

type UseListenerReturn = {
  status: ListenerStatus
  supported: boolean
  interim: string
  levels: number[]
  elapsedMs: number
  error: string | null
  start: () => Promise<void>
  stop: () => void
  /** called with each finalized utterance */
  onFinal: (cb: (seg: FinalSegment) => void) => void
}

// Minimal typing for the vendor-prefixed Web Speech API.
type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((e: any) => void) | null
  onerror: ((e: any) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export function useListener(): UseListenerReturn {
  const [status, setStatus] = useState<ListenerStatus>('idle')
  const [supported, setSupported] = useState(true)
  const [interim, setInterim] = useState('')
  const [levels, setLevels] = useState<number[]>(() =>
    new Array(WAVE_BARS).fill(0.04),
  )
  const [elapsedMs, setElapsedMs] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const startedAtRef = useRef<number>(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const finalCbRef = useRef<((seg: FinalSegment) => void) | null>(null)
  const wantListeningRef = useRef(false)

  const onFinal = useCallback((cb: (seg: FinalSegment) => void) => {
    finalCbRef.current = cb
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition
    if (!SR) {
      setSupported(false)
      setStatus('unsupported')
    }
  }, [])

  const tickWave = useCallback(() => {
    const analyser = analyserRef.current
    if (!analyser) return
    const buf = new Uint8Array(analyser.frequencyBinCount)
    analyser.getByteFrequencyData(buf)
    const step = Math.floor(buf.length / WAVE_BARS) || 1
    const next: number[] = []
    for (let i = 0; i < WAVE_BARS; i++) {
      let sum = 0
      for (let j = 0; j < step; j++) sum += buf[i * step + j] ?? 0
      const avg = sum / step / 255
      next.push(Math.max(0.04, Math.min(1, avg * 1.6)))
    }
    setLevels(next)
    rafRef.current = requestAnimationFrame(tickWave)
  }, [])

  const cleanupAudio = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {})
    }
    audioCtxRef.current = null
    analyserRef.current = null
    setLevels(new Array(WAVE_BARS).fill(0.04))
  }, [])

  const start = useCallback(async () => {
    setError(null)
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition
    if (!SR) {
      setSupported(false)
      setStatus('unsupported')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const ctx = new (window.AudioContext ||
        (window as any).webkitAudioContext)()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 128
      analyser.smoothingTimeConstant = 0.75
      source.connect(analyser)
      analyserRef.current = analyser
      rafRef.current = requestAnimationFrame(tickWave)
    } catch (err) {
      console.log('[v0] mic access denied:', err)
      setError('Microphone access is required to capture memories.')
      setStatus('error')
      return
    }

    const recognition: SpeechRecognitionLike = new SR()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language || 'en-US'

    recognition.onresult = (e: any) => {
      let interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) {
          const text = transcript.trim()
          if (text) {
            finalCbRef.current?.({
              text,
              at: Date.now() - startedAtRef.current,
            })
          }
        } else {
          interimText += transcript
        }
      }
      setInterim(interimText)
    }

    recognition.onerror = (e: any) => {
      console.log('[v0] speech recognition error:', e?.error)
      if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') {
        setError('Microphone permission was blocked.')
        setStatus('error')
        wantListeningRef.current = false
      }
    }

    recognition.onend = () => {
      // Chrome auto-stops periodically; restart while the user still wants it.
      if (wantListeningRef.current) {
        try {
          recognition.start()
        } catch {
          /* already started */
        }
      }
    }

    recognitionRef.current = recognition
    wantListeningRef.current = true
    startedAtRef.current = Date.now()
    setElapsedMs(0)
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current)
    }, 250)

    try {
      recognition.start()
      setStatus('listening')
    } catch (err) {
      console.log('[v0] recognition.start failed:', err)
    }
  }, [tickWave])

  const stop = useCallback(() => {
    wantListeningRef.current = false
    setInterim('')
    try {
      recognitionRef.current?.stop()
    } catch {
      /* noop */
    }
    recognitionRef.current = null
    cleanupAudio()
    setStatus('idle')
  }, [cleanupAudio])

  useEffect(() => {
    return () => {
      wantListeningRef.current = false
      try {
        recognitionRef.current?.stop()
      } catch {
        /* noop */
      }
      cleanupAudio()
    }
  }, [cleanupAudio])

  return {
    status,
    supported,
    interim,
    levels,
    elapsedMs,
    error,
    start,
    stop,
    onFinal,
  }
}
