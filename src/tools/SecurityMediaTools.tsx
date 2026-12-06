import React, { useEffect, useRef, useState } from 'react';
import { Download, Lock, Play, RefreshCw, Square, Unlock } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalCheckbox, BrutalInput, BrutalSelect, BrutalSlider, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { FileDropzone } from '../components/ui/FileDropzone';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import { calculatePasswordEntropy } from '../utils/toolEngines';
import { downloadBlob, encodeWavBlob } from '../utils/download';

const DICE_WORDS = [
  'alabaster', 'beacon', 'cobalt', 'delta', 'ember', 'foundry', 'granite', 'harbor',
  'indigo', 'junction', 'kinetic', 'lantern', 'monolith', 'nordic', 'obsidian', 'prism',
  'quartz', 'ridge', 'signal', 'timber', 'umbra', 'vector', 'willow', 'zenith',
  'arch', 'brutal', 'cipher', 'draft', 'epoch', 'frame', 'grid', 'helix',
];

function secureRandomInt(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export function PasswordGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [mode, setMode] = useState<'password' | 'passphrase'>('password');
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState('-');
  const [generated, setGenerated] = useState('');

  const regenerate = () => {
    if (mode === 'passphrase') {
      const words = Array.from({ length: wordCount }, () => DICE_WORDS[secureRandomInt(DICE_WORDS.length)]);
      setGenerated(words.join(separator || '-'));
      return;
    }
    let charset = '';
    if (upper) charset += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (lower) charset += 'abcdefghijkmnopqrstuvwxyz';
    if (digits) charset += '23456789';
    if (symbols) charset += '!@#$%^&*-_=+?';
    if (!charset) charset = 'abcdefghijkmnopqrstuvwxyz23456789';
    const out = Array.from({ length }, () => charset[secureRandomInt(charset.length)]).join('');
    setGenerated(out);
  };

  useEffect(() => {
    regenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, length, upper, lower, digits, symbols, wordCount, separator]);

  const rawCharsetSize =
    (upper ? 24 : 0) + (lower ? 25 : 0) + (digits ? 8 : 0) + (symbols ? 13 : 0);
  const charsetSize = mode === 'passphrase' ? DICE_WORDS.length : rawCharsetSize || 33;

  const entropy = calculatePasswordEntropy(mode === 'passphrase' ? wordCount : length, charsetSize);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={mode}
          onChange={setMode}
          ariaLabel="Generator mode"
          options={[
            { value: 'password', label: 'Password' },
            { value: 'passphrase', label: 'Passphrase' },
          ]}
        />
      }
    >
      <div className="space-y-6">
        <BrutalCard className="space-y-4">
          <div className="p-4 bg-[#F5F4F0] dark:bg-[#0B0B0C] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <code data-testid="generated-password" className="text-lg sm:text-xl font-bold break-all">
              {generated}
            </code>
            <div className="flex items-center gap-2 shrink-0">
              <BrutalButton size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={regenerate}>
                Regenerate
              </BrutalButton>
              <CopyButton text={generated} label="Copy" variant="primary" />
            </div>
          </div>

          <StatStrip
            items={[
              { label: 'Entropy', value: `${entropy.bits} bits`, accent: entropy.bits >= 65 },
              { label: 'Rating', value: entropy.strength },
              { label: 'Source', value: 'Web Crypto CSPRNG' },
            ]}
          />
        </BrutalCard>

        <BrutalCard className="space-y-4">
          {mode === 'password' ? (
            <>
              <BrutalSlider label="Password Length" value={length} min={8} max={64} unit=" chars" onChange={setLength} />
              <div className="flex flex-wrap gap-5">
                <BrutalCheckbox label="Uppercase (A–Z)" checked={upper} onChange={setUpper} />
                <BrutalCheckbox label="Lowercase (a–z)" checked={lower} onChange={setLower} />
                <BrutalCheckbox label="Digits (0–9)" checked={digits} onChange={setDigits} />
                <BrutalCheckbox label="Symbols (!@#$)" checked={symbols} onChange={setSymbols} />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BrutalSlider label="Word Count" value={wordCount} min={3} max={10} unit=" words" onChange={setWordCount} />
              <BrutalInput label="Word Separator" mono value={separator} maxLength={3} onChange={(e) => setSeparator(e.target.value)} />
            </div>
          )}
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function HashGeneratorTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [text, setText] = useState('QuickMate Zero-Upload Integrity Check');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [sourceLabel, setSourceLabel] = useState('Text Input');
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const computeAll = async (buf: ArrayBuffer, label: string, requestId?: number) => {
    const id = requestId ?? ++reqIdRef.current;
    try {
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
      const out: Record<string, string> = {};
      for (const alg of algos) {
        const digest = await crypto.subtle.digest(alg, buf);
        out[alg] = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
      if (id !== reqIdRef.current) return;
      setError(null);
      setHashes(out);
      setSourceLabel(label);
    } catch {
      if (id !== reqIdRef.current) return;
      setError('Could not compute SHA digests in this browser context.');
    }
  };

  const hashFile = async (file: File) => {
    const id = ++reqIdRef.current;
    try {
      const buf = await file.arrayBuffer();
      await computeAll(buf, `File: ${file.name}`, id);
    } catch {
      if (id === reqIdRef.current) {
        setError(`Could not read "${file.name}" for hashing.`);
      }
    }
  };

  useEffect(() => {
    computeAll(new TextEncoder().encode(text).buffer as ArrayBuffer, 'Text Input');
  }, [text]);

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff) {
      hashFile(handoff);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea label="Text to Hash" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
          <FileDropzone
            compact
            title="Or hash any local file"
            description="Computes SHA-1, SHA-256, SHA-384, and SHA-512 locally."
            onFiles={async (files) => {
              if (files[0]) {
                await hashFile(files[0]);
              }
            }}
          />
        </div>

        {error && (
          <div className="p-3 border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </div>
        )}

        <BrutalCard className="space-y-3">
          <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">Active Digest Source: {sourceLabel}</div>
          <div className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
            {Object.entries(hashes).map(([alg, val]) => (
              <div key={alg} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-bold block">{alg}</span>
                  <span className="font-mono text-xs break-all text-[#52524E] dark:text-[#A1A19A]">{val}</span>
                </div>
                <CopyButton text={val} label="Copy" />
              </div>
            ))}
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function AesEncryptTool({ tool }: { tool: ToolMeta }) {
  const [plaintext, setPlaintext] = useState('Confidential release notes: launch window 2026-12-15.');
  const [password, setPassword] = useState('obsidian-key-2026');
  const [cipherBundle, setCipherBundle] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const deriveKey = async (pass: string, salt: Uint8Array) => {
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, [
      'deriveKey',
    ]);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  };

  const handleEncrypt = async () => {
    if (!password) {
      setStatus('Enter a passphrase first.');
      return;
    }
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, salt);
      const encrypted = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext))
      );
      const combined = new Uint8Array(salt.length + iv.length + encrypted.length);
      combined.set(salt, 0);
      combined.set(iv, 16);
      combined.set(encrypted, 28);
      let bin = '';
      combined.forEach((b) => {
        bin += String.fromCharCode(b);
      });
      setCipherBundle(btoa(bin));
      setStatus('Encrypted with AES-256-GCM + PBKDF2 (100,000 iterations).');
    } catch {
      setStatus('Encryption failed in this browser context.');
    }
  };

  const handleDecrypt = async () => {
    if (!cipherBundle.trim()) {
      setStatus('Paste a Base64 ciphertext bundle first.');
      return;
    }
    try {
      const bin = atob(cipherBundle.trim());
      const combined = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      if (combined.length <= 28) {
        setStatus('Decryption failed: ciphertext bundle is too short or incomplete.');
        return;
      }
      const salt = combined.slice(0, 16);
      const iv = combined.slice(16, 28);
      const data = combined.slice(28);
      const key = await deriveKey(password, salt);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
      setPlaintext(new TextDecoder().decode(plainBuf));
      setStatus('Decrypted and verified GCM authentication tag.');
    } catch {
      setStatus('Decryption failed: wrong passphrase or corrupted ciphertext.');
    }
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <BrutalCard className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <BrutalInput
            className="flex-1"
            label="Encryption Passphrase"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <BrutalButton variant="primary" icon={<Lock className="w-4 h-4" />} onClick={handleEncrypt}>
            Encrypt →
          </BrutalButton>
          <BrutalButton icon={<Unlock className="w-4 h-4" />} onClick={handleDecrypt}>
            ← Decrypt
          </BrutalButton>
        </BrutalCard>

        {status && (
          <div className="px-4 py-2.5 border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-[#EAE8E1] dark:bg-[#1C1C20] font-mono text-xs">
            {status}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea label="Plaintext" rows={9} value={plaintext} onChange={(e) => setPlaintext(e.target.value)} />
          <div className="space-y-2">
            <BrutalTextarea
              label="AES-256-GCM Ciphertext (Base64)"
              rows={9}
              value={cipherBundle}
              onChange={(e) => setCipherBundle(e.target.value)}
            />
            <CopyButton text={cipherBundle} label="Copy Ciphertext" />
          </div>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

function base32ToBytes(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const c of clean) {
    bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

async function computeTotpCode(base32Secret: string): Promise<string> {
  const keyBytes = base32ToBytes(base32Secret);
  if (keyBytes.length === 0) return '------';
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint32(4, counter, false);

  const key = await crypto.subtle.importKey('raw', keyBytes.buffer as ArrayBuffer, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
  const offset = sig[sig.length - 1] & 0x0f;
  const binCode =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(binCode % 1000000).padStart(6, '0');
}

export function UuidTotpTool({ tool }: { tool: ToolMeta }) {
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, () => crypto.randomUUID()));
  const [secret, setSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totp, setTotp] = useState('------');
  const [secondsLeft, setSecondsLeft] = useState(30 - (Math.floor(Date.now() / 1000) % 30));

  useEffect(() => {
    let active = true;
    const tick = async () => {
      try {
        const code = await computeTotpCode(secret);
        if (active) {
          setTotp(code);
          setSecondsLeft(30 - (Math.floor(Date.now() / 1000) % 30));
        }
      } catch {
        if (active) setTotp('------');
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [secret]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BrutalCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">UUID v4 Batch Generator</h2>
            <div className="flex gap-2">
              <BrutalButton
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => setUuids(Array.from({ length: 5 }, () => crypto.randomUUID()))}
              >
                New 5
              </BrutalButton>
              <CopyButton text={uuids.join('\n')} label="Copy All" />
            </div>
          </div>
          <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34] font-mono text-xs">
            {uuids.map((id) => (
              <li key={id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="truncate">{id}</span>
                <CopyButton text={id} label="Copy" />
              </li>
            ))}
          </ul>
        </BrutalCard>

        <BrutalCard className="space-y-4">
          <h2 className="font-display font-bold text-lg">RFC 6238 TOTP 2FA Live Preview</h2>
          <BrutalInput
            label="Base32 Secret Key"
            mono
            value={secret}
            onChange={(e) => setSecret(e.target.value.toUpperCase())}
          />
          <div className="p-6 bg-[#F5F4F0] dark:bg-[#0B0B0C] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] flex items-center justify-between">
            <div>
              <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] block">6-Digit Code</span>
              <span className="font-mono text-4xl font-bold tracking-widest tabular-nums">
                {totp.slice(0, 3)} {totp.slice(3)}
              </span>
            </div>
            <div className="text-right space-y-2">
              <span className="font-mono text-xs block text-[#FF3B1D] font-bold">{secondsLeft}s left</span>
              <CopyButton text={totp} label="Copy Code" variant="primary" />
            </div>
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ToneGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [freq, setFreq] = useState(440);
  const [wave, setWave] = useState<OscillatorType>('sine');
  const [volume, setVolume] = useState(30);
  const [playing, setPlaying] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const stopTone = () => {
    try {
      oscRef.current?.stop();
      oscRef.current?.disconnect();
    } catch {
      // ignore
    }
    oscRef.current = null;
    setPlaying(false);
  };

  const startTone = () => {
    stopTone();
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.value = (volume / 100) * 0.4;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    oscRef.current = osc;
    gainRef.current = gain;
    setPlaying(true);
  };

  useEffect(() => {
    if (oscRef.current) {
      oscRef.current.frequency.value = freq;
      oscRef.current.type = wave;
    }
    if (gainRef.current) {
      gainRef.current.gain.value = (volume / 100) * 0.4;
    }
  }, [freq, wave, volume]);

  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop();
        oscRef.current?.disconnect();
      } catch {
        // ignore
      }
      oscRef.current = null;
      gainRef.current = null;
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, []);

  // Crisp mathematical waveform oscilloscope preview
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = (canvas.width = 640);
    const h = (canvas.height = 200);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(244,244,240,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    ctx.strokeStyle = '#FF3B1D';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const cycles = Math.max(2, Math.min(18, freq / 110));
    const amp = (h * 0.38) * (volume / 100);
    for (let x = 0; x < w; x++) {
      const phase = (x / w) * cycles * Math.PI * 2;
      let sample = Math.sin(phase);
      if (wave === 'square') sample = sample >= 0 ? 1 : -1;
      else if (wave === 'sawtooth') sample = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
      else if (wave === 'triangle') sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
      const y = h / 2 - sample * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [freq, wave, volume]);

  const exportWav = () => {
    const sampleRate = 44100;
    const durationSec = 2;
    const samples = new Float32Array(sampleRate * durationSec);
    const amp = (volume / 100) * 0.6;
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate;
      const phase = 2 * Math.PI * freq * t;
      let val = Math.sin(phase);
      if (wave === 'square') val = val >= 0 ? 1 : -1;
      else if (wave === 'sawtooth') val = 2 * ((freq * t) % 1) - 1;
      else if (wave === 'triangle') val = (2 / Math.PI) * Math.asin(Math.sin(phase));
      samples[i] = val * amp;
    }
    downloadBlob(encodeWavBlob(samples, sampleRate), `tone-${freq}hz-${wave}.wav`);
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-5">
          <BrutalSelect
            label="Waveform"
            value={wave}
            onChange={(e) => setWave(e.target.value as OscillatorType)}
            options={[
              { value: 'sine', label: 'Sine (Pure tone)' },
              { value: 'triangle', label: 'Triangle (Warm harmonic)' },
              { value: 'square', label: 'Square (Retro synth)' },
              { value: 'sawtooth', label: 'Sawtooth (Bright edge)' },
            ]}
          />

          <BrutalSlider label="Frequency" value={freq} min={40} max={2000} unit=" Hz" onChange={setFreq} />
          <BrutalSlider label="Volume" value={volume} min={5} max={100} unit="%" onChange={setVolume} />

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'C4 262Hz', hz: 262 },
              { label: 'A4 440Hz', hz: 440 },
              { label: 'E5 659Hz', hz: 659 },
              { label: '1kHz Test', hz: 1000 },
            ].map((n) => (
              <BrutalButton key={n.label} size="sm" onClick={() => setFreq(n.hz)}>
                {n.label}
              </BrutalButton>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <BrutalButton
              variant={playing ? 'accent' : 'primary'}
              className="flex-1"
              icon={playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              onClick={() => (playing ? stopTone() : startTone())}
            >
              {playing ? 'Stop Audio' : 'Play Tone'}
            </BrutalButton>
            <BrutalButton icon={<Download className="w-4 h-4" />} onClick={exportWav}>
              Export 2s .WAV
            </BrutalButton>
          </div>
        </BrutalCard>

        <BrutalCard className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Oscilloscope Preview</span>
            <span>{freq} Hz · {wave.toUpperCase()}</span>
          </div>
          <canvas ref={canvasRef} className="w-full h-56 border-[1.5px] border-[#0A0A0A]" />
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function AudioInspectorTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState('');
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const generateSampleAudio = () => {
    setError(null);
    const ctx = new AudioContext();
    const sr = 44100;
    const len = sr * 2;
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.sin(Math.PI * (i / len));
      ch[i] = Math.sin(2 * Math.PI * (220 + 220 * (i / len)) * t) * env * 0.7;
    }
    ctx.close().catch(() => {});
    setAudioBuffer(buf);
    setFileName('sample-sweep-2s.wav');
    setTrimStart(10);
    setTrimEnd(85);
  };

  const decodeAudioFile = async (file: File) => {
    setError(null);
    const ctx = new AudioContext();
    try {
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      setAudioBuffer(decoded);
      setFileName(file.name);
      setTrimStart(0);
      setTrimEnd(100);
    } catch {
      setError(`Could not decode "${file.name}". Ensure it is a valid WAV, MP3, or OGG file.`);
    } finally {
      ctx.close().catch(() => {});
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type.startsWith('audio/') || /\.(wav|mp3|ogg|m4a|flac)$/i.test(handoff.name))) {
      decodeAudioFile(handoff);
    } else {
      generateSampleAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!audioBuffer || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const w = (canvas.width = 800);
    const h = (canvas.height = 180);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, w, h);

    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));

    // Selection highlight (supports either direction if start > end)
    const sx = (Math.min(trimStart, trimEnd) / 100) * w;
    const ex = (Math.max(trimStart, trimEnd) / 100) * w;
    ctx.fillStyle = 'rgba(255, 59, 29, 0.22)';
    ctx.fillRect(sx, 0, Math.max(0, ex - sx), h);

    ctx.strokeStyle = '#F5F4F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step; j++) {
        const v = data[x * step + j] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.moveTo(x, ((1 - max) / 2) * h);
      ctx.lineTo(x, ((1 - min) / 2) * h);
    }
    ctx.stroke();
  }, [audioBuffer, trimStart, trimEnd]);

  const exportTrimmed = () => {
    if (!audioBuffer) return;
    const ch = audioBuffer.getChannelData(0);
    const sIdx = Math.floor((Math.min(trimStart, trimEnd) / 100) * ch.length);
    const eIdx = Math.floor((Math.max(trimStart, trimEnd) / 100) * ch.length);
    const slice = ch.slice(sIdx, Math.max(sIdx + 1, eIdx));
    downloadBlob(encodeWavBlob(slice, audioBuffer.sampleRate), `trimmed-${fileName.replace(/\.[^.]+$/, '')}.wav`);
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <FileDropzone
          compact
          accept="audio/*"
          title="Drop WAV, MP3, or OGG audio"
          description="Decodes locally via Web Audio API for waveform visualization and WAV trimming."
          onFiles={async (files) => {
            if (files[0]) await decodeAudioFile(files[0]);
          }}
        />

        {error && (
          <div className="p-3 border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </div>
        )}

        {audioBuffer && (
          <>
            <StatStrip
              items={[
                { label: 'Track', value: fileName },
                { label: 'Duration', value: `${audioBuffer.duration.toFixed(2)}s` },
                { label: 'Sample Rate', value: `${audioBuffer.sampleRate} Hz` },
                {
                  label: 'Selected Clip',
                  value: `${(((Math.abs(trimEnd - trimStart)) / 100) * audioBuffer.duration).toFixed(2)}s`,
                  accent: true,
                },
              ]}
            />

            <BrutalCard className="space-y-5">
              <canvas ref={canvasRef} className="w-full h-44 border-[1.5px] border-[#0A0A0A]" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <BrutalSlider label="Trim Start" value={trimStart} min={0} max={95} unit="%" onChange={setTrimStart} />
                <BrutalSlider label="Trim End" value={trimEnd} min={5} max={100} unit="%" onChange={setTrimEnd} />
              </div>
              <BrutalButton variant="primary" icon={<Download className="w-4 h-4" />} onClick={exportTrimmed}>
                Export Trimmed .WAV
              </BrutalButton>
            </BrutalCard>
          </>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}
