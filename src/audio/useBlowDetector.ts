import { useCallback, useEffect, useRef, useState } from 'react';

export type MicStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported';

interface BlowDetectorOptions {
  sensitivity: number; // 0.5 to 2.5
}

export function useBlowDetector({ sensitivity }: BlowDetectorOptions) {
  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [micWindLevel, setMicWindLevel] = useState(0); // 0..1
  const [rawInputLevel, setRawInputLevel] = useState(0); // 0..1 for calibration meter
  const [isBlowing, setIsBlowing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noiseFloor, setNoiseFloor] = useState(0.025);

  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const noiseFloorRef = useRef(noiseFloor);
  noiseFloorRef.current = noiseFloor;

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number>(0);
  const smoothedLevelRef = useRef(0);
  const calibratingFramesRef = useRef(0);
  const calibrationSamplesRef = useRef<number[]>([]);

  // Procedural wind sound synth nodes
  const windCtxRef = useRef<AudioContext | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const windSourceStartedRef = useRef(false);

  const stopMic = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    smoothedLevelRef.current = 0;
    setMicWindLevel(0);
    setRawInputLevel(0);
    setIsBlowing(false);
    setMicStatus('idle');
  }, []);

  const calibrateNoiseFloor = useCallback(() => {
    calibratingFramesRef.current = 25;
    calibrationSamplesRef.current = [];
  }, []);

  const startMic = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unsupported');
      setErrorMessage('Microphone input is not supported in this browser.');
      return;
    }

    setMicStatus('requesting');
    setErrorMessage(null);

    try {
      // Request raw microphone audio without aggressive noise suppression so blowing air registers clearly
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.62;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      calibratingFramesRef.current = 24;
      calibrationSamplesRef.current = [];
      setMicStatus('active');

      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const nyquist = ctx.sampleRate / 2;
      const binHz = nyquist / analyser.frequencyBinCount;
      const lowEndBin = Math.max(1, Math.floor(60 / binHz));
      const midEndBin = Math.min(analyser.frequencyBinCount - 1, Math.ceil(1100 / binHz));
      const highEndBin = Math.min(analyser.frequencyBinCount - 1, Math.ceil(3600 / binHz));

      const analyze = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteTimeDomainData(timeData);
        analyserRef.current.getByteFrequencyData(freqData);

        // 1. Time-domain RMS amplitude
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const centered = (timeData[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // 2. Spectral breath/turbulence profile: blowing produces heavy low-mid broadband air rush
        let lowMidSum = 0;
        let lowMidCount = 0;
        let highSum = 0;
        let highCount = 0;
        let activeBins = 0;

        for (let b = lowEndBin; b <= midEndBin; b++) {
          const val = freqData[b] / 255;
          lowMidSum += val;
          lowMidCount++;
          if (val > 0.14) activeBins++;
        }
        for (let b = midEndBin + 1; b <= highEndBin; b++) {
          highSum += freqData[b] / 255;
          highCount++;
        }

        const lowMidAvg = lowMidCount > 0 ? lowMidSum / lowMidCount : 0;
        const highAvg = highCount > 0 ? highSum / highCount : 0;
        const broadbandCoverage = lowMidCount > 0 ? activeBins / lowMidCount : 0;

        // Combine RMS with low-mid air turbulence weighting
        const airBias = lowMidAvg >= highAvg * 0.75 ? 1.0 : 0.72;
        const rawEnergy = Math.min(1, (rms * 1.45 + lowMidAvg * 0.55) * airBias * (0.65 + broadbandCoverage * 0.55));
        setRawInputLevel(rawEnergy);

        // Auto-calibrate initial room ambient floor
        if (calibratingFramesRef.current > 0) {
          calibrationSamplesRef.current.push(rawEnergy);
          calibratingFramesRef.current--;
          if (calibratingFramesRef.current === 0 && calibrationSamplesRef.current.length > 0) {
            const avgAmbient =
              calibrationSamplesRef.current.reduce((acc, v) => acc + v, 0) /
              calibrationSamplesRef.current.length;
            const calibrated = Math.min(0.18, Math.max(0.015, avgAmbient * 1.35 + 0.012));
            noiseFloorRef.current = calibrated;
            setNoiseFloor(calibrated);
          }
        }

        const floor = noiseFloorRef.current;
        const aboveFloor = Math.max(0, rawEnergy - floor);
        const scaled = Math.min(1, (aboveFloor / Math.max(0.15, 0.55 - floor)) * sensitivityRef.current);

        // Smooth attack & aerodynamic decay
        const prev = smoothedLevelRef.current;
        const alpha = scaled > prev ? 0.34 : 0.085;
        const next = prev + (scaled - prev) * alpha;
        smoothedLevelRef.current = next < 0.005 ? 0 : next;

        setMicWindLevel(smoothedLevelRef.current);
        setIsBlowing(smoothedLevelRef.current > 0.09);

        rafIdRef.current = requestAnimationFrame(analyze);
      };

      rafIdRef.current = requestAnimationFrame(analyze);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.toLowerCase().includes('denied') || message.toLowerCase().includes('permission')) {
        setMicStatus('denied');
        setErrorMessage('Microphone permission denied. You can still use Hold to Blow or the Wind Slider.');
      } else {
        setMicStatus('denied');
        setErrorMessage('Could not access microphone. Use Hold to Blow or the Wind Slider anytime.');
      }
    }
  }, []);

  // Procedural Web Audio wind-whoosh synthesizer
  const updateWindSound = useCallback((windStrength: number, muted: boolean) => {
    if (muted || windStrength < 0.02) {
      if (windGainRef.current && windCtxRef.current) {
        windGainRef.current.gain.setTargetAtTime(0, windCtxRef.current.currentTime, 0.08);
      }
      return;
    }

    if (!windSourceStartedRef.current) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);

        // Pink-ish noise generation for warm natural wind whoosh
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        }

        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 320;
        filter.Q.value = 1.4;

        const gain = ctx.createGain();
        gain.gain.value = 0;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();

        windCtxRef.current = ctx;
        windFilterRef.current = filter;
        windGainRef.current = gain;
        windSourceStartedRef.current = true;
      } catch {
        return;
      }
    }

    const ctx = windCtxRef.current;
    const filter = windFilterRef.current;
    const gain = windGainRef.current;
    if (!ctx || !filter || !gain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const targetFreq = 240 + windStrength * 780;
    const targetGain = Math.min(0.24, Math.pow(windStrength, 1.35) * 0.24);
    filter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    gain.gain.setTargetAtTime(targetGain, now, 0.08);
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
      if (windCtxRef.current) {
        windCtxRef.current.close().catch(() => {});
        windCtxRef.current = null;
      }
    };
  }, [stopMic]);

  return {
    micStatus,
    micWindLevel,
    rawInputLevel,
    isBlowing,
    errorMessage,
    noiseFloor,
    startMic,
    stopMic,
    calibrateNoiseFloor,
    updateWindSound,
  };
}
