import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalInput, BrutalSelect, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import { calculateLoan, convertUnit, UNIT_FACTORS, UnitCategory } from '../utils/toolEngines';
import { downloadDataUrl, downloadText } from '../utils/download';

export function QrGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [mode, setMode] = useState<'text' | 'wifi'>('text');
  const [text, setText] = useState('https://quickmate.app');
  const [ssid, setSsid] = useState('Studio_5G');
  const [wifiPass, setWifiPass] = useState('brutalist-120fps');
  const [wifiEnc, setWifiEnc] = useState('WPA');
  const [fgColor, setFgColor] = useState('#0A0A0A');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [qrError, setQrError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const escapeWifi = (s: string) => s.replace(/([\\;,:])/g, '\\$1');
  const payload =
    mode === 'wifi'
      ? `WIFI:T:${wifiEnc};S:${escapeWifi(ssid)};P:${wifiEnc === 'nopass' ? '' : escapeWifi(wifiPass)};;`
      : text || 'https://quickmate.app';

  useEffect(() => {
    if (!canvasRef.current) return;
    setQrError(null);
    QRCode.toCanvas(canvasRef.current, payload, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: ecLevel,
      color: { dark: fgColor, light: bgColor },
    }).catch(() => {
      setQrError('Payload is too long for this error correction level. Try shorter text or Low (7%).');
    });

    QRCode.toString(payload, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: ecLevel,
      color: { dark: fgColor, light: bgColor },
    })
      .then((svg) => setSvgMarkup(svg))
      .catch(() => {
        setSvgMarkup('');
      });
  }, [payload, fgColor, bgColor, ecLevel]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={mode}
          onChange={setMode}
          ariaLabel="QR mode"
          options={[
            { value: 'text', label: 'URL / Text' },
            { value: 'wifi', label: 'Wi-Fi Login' },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-6 space-y-4">
          {mode === 'text' ? (
            <BrutalTextarea
              label="URL or Text Payload"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          ) : (
            <div className="space-y-3">
              <BrutalInput label="Network Name (SSID)" value={ssid} onChange={(e) => setSsid(e.target.value)} />
              <BrutalInput label="Password" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} />
              <BrutalSelect
                label="Security Type"
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value)}
                options={[
                  { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
                  { value: 'WEP', label: 'WEP' },
                  { value: 'nopass', label: 'Open (No Password)' },
                ]}
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold block">Modules</label>
              <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold block">Background</label>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer" />
            </div>
            <BrutalSelect
              label="Error Level"
              value={ecLevel}
              onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
              options={[
                { value: 'L', label: 'Low (7%)' },
                { value: 'M', label: 'Medium (15%)' },
                { value: 'Q', label: 'Quartile (25%)' },
                { value: 'H', label: 'High (30%)' },
              ]}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <BrutalButton
              variant="primary"
              className="flex-1"
              icon={<Download className="w-4 h-4" />}
              onClick={() => {
                if (canvasRef.current) {
                  downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'qrcode.png');
                }
              }}
            >
              Download PNG
            </BrutalButton>
            <BrutalButton
              disabled={!svgMarkup}
              icon={<Download className="w-4 h-4" />}
              onClick={() => downloadText(svgMarkup, 'qrcode.svg', 'image/svg+xml')}
            >
              Download SVG
            </BrutalButton>
          </div>
        </BrutalCard>

        <BrutalCard className="lg:col-span-6 flex flex-col items-center justify-center gap-4 min-h-[360px] brutal-grid-bg">
          {qrError ? (
            <div className="p-4 rounded-[8px] border-[1.5px] border-[#DC2626] bg-white dark:bg-[#141416] text-xs font-medium text-[#DC2626] max-w-sm text-center" role="alert">
              {qrError}
            </div>
          ) : (
            <div className="p-4 bg-white border-[1.5px] border-[#0A0A0A] brutal-shadow">
              <canvas ref={canvasRef} data-testid="qr-canvas" />
            </div>
          )}
          <p className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] text-center break-all max-w-sm">
            {payload}
          </p>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

const TEMP_UNITS = [
  { value: 'C', label: 'Celsius (°C)' },
  { value: 'F', label: 'Fahrenheit (°F)' },
  { value: 'K', label: 'Kelvin (K)' },
];

export function UnitConverterTool({ tool }: { tool: ToolMeta }) {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [value, setValue] = useState('1');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('mi');

  const unitOptions = useMemo(() => {
    if (category === 'temperature') return TEMP_UNITS;
    return Object.entries(UNIT_FACTORS[category]).map(([k, v]) => ({ value: k, label: v.label }));
  }, [category]);

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    if (next === 'temperature') {
      setFromUnit('C');
      setToUnit('F');
    } else {
      const keys = Object.keys(UNIT_FACTORS[next]);
      setFromUnit(keys[2] ?? keys[0]);
      setToUnit(keys[3] ?? keys[1] ?? keys[0]);
    }
  };

  const num = parseFloat(value);
  const converted = Number.isNaN(num) ? 0 : convertUnit(num, fromUnit, toUnit, category);
  const formatted = Number.isFinite(converted) ? Number(converted.toPrecision(8)).toString() : '—';

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={category}
          onChange={handleCategoryChange}
          ariaLabel="Unit category"
          options={[
            { value: 'length', label: 'Length' },
            { value: 'weight', label: 'Weight' },
            { value: 'temperature', label: 'Temp' },
            { value: 'data', label: 'Data' },
            { value: 'speed', label: 'Speed' },
            { value: 'time', label: 'Time' },
          ]}
        />
      }
    >
      <div className="space-y-6">
        <BrutalCard className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <BrutalInput
            label="Input Value"
            type="number"
            mono
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <BrutalSelect
            label="From"
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            options={unitOptions}
          />
          <BrutalSelect
            label="To"
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            options={unitOptions}
          />
        </BrutalCard>

        <BrutalCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">Converted Result</span>
            <p className="font-mono text-3xl font-bold tabular-nums mt-1">
              {formatted} <span className="text-base text-[#FF3B1D]">{toUnit}</span>
            </p>
          </div>
          <CopyButton text={`${formatted} ${toUnit}`} label="Copy Result" variant="primary" size="md" />
        </BrutalCard>

        <BrutalCard padded={false} className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-[#EAE8E1] dark:bg-[#1C1C20]">
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-4 py-2.5 text-right">Equivalent Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
              {unitOptions.map((u) => {
                const v = Number.isNaN(num) ? 0 : convertUnit(num, fromUnit, u.value, category);
                return (
                  <tr key={u.value}>
                    <td className="px-4 py-2">{u.label}</td>
                    <td className="px-4 py-2 text-right font-semibold tabular-nums">
                      {Number.isFinite(v) ? Number(v.toPrecision(7)).toString() : '—'} {u.value}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function LoanCalculatorTool({ tool }: { tool: ToolMeta }) {
  const [principal, setPrincipal] = useState(25000);
  const [rate, setRate] = useState(6.5);
  const [months, setMonths] = useState(60);

  const calc = useMemo(() => calculateLoan(principal, rate, months), [principal, rate, months]);
  const principalPct = calc.totalPayment > 0 ? Math.round((principal / calc.totalPayment) * 100) : 100;

  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-6">
        <BrutalCard className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <BrutalInput
            label="Loan Amount ($)"
            type="number"
            mono
            min={100}
            value={principal}
            onChange={(e) => {
              const n = Number(e.target.value);
              setPrincipal(Number.isFinite(n) ? Math.max(0, n) : 0);
            }}
          />
          <BrutalInput
            label="Annual Interest Rate (%)"
            type="number"
            step="0.1"
            mono
            min={0}
            value={rate}
            onChange={(e) => {
              const n = Number(e.target.value);
              setRate(Number.isFinite(n) ? Math.max(0, Math.min(200, n)) : 0);
            }}
          />
          <BrutalInput
            label="Term (Months)"
            type="number"
            mono
            min={1}
            max={480}
            value={months}
            onChange={(e) => {
              const n = Number(e.target.value);
              setMonths(Number.isFinite(n) ? Math.max(1, Math.min(480, Math.round(n))) : 1);
            }}
          />
        </BrutalCard>

        <StatStrip
          items={[
            { label: 'Monthly Payment', value: `$${fmt(calc.monthlyPayment)}`, accent: true },
            { label: 'Total Interest', value: `$${fmt(calc.totalInterest)}` },
            { label: 'Total Repayment', value: `$${fmt(calc.totalPayment)}` },
            { label: 'Principal Share', value: `${principalPct}%` },
          ]}
        />

        <BrutalCard className="space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span>Principal ({principalPct}%)</span>
            <span>Interest ({100 - principalPct}%)</span>
          </div>
          <div className="w-full h-5 border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] flex overflow-hidden">
            <div className="bg-[#0A0A0A] dark:bg-[#F4F4F0] h-full" style={{ width: `${principalPct}%` }} />
            <div className="bg-[#FF3B1D] h-full flex-1" />
          </div>
        </BrutalCard>

        <BrutalCard padded={false} className="overflow-x-auto max-h-[380px]">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead className="sticky top-0 bg-[#EAE8E1] dark:bg-[#1C1C20] border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34]">
              <tr>
                <th className="px-4 py-2.5">Month</th>
                <th className="px-4 py-2.5 text-right">Payment</th>
                <th className="px-4 py-2.5 text-right">Principal</th>
                <th className="px-4 py-2.5 text-right">Interest</th>
                <th className="px-4 py-2.5 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
              {calc.schedule.slice(0, 120).map((row) => (
                <tr key={row.month}>
                  <td className="px-4 py-2">{row.month}</td>
                  <td className="px-4 py-2 text-right">${fmt(row.payment)}</td>
                  <td className="px-4 py-2 text-right">${fmt(row.principal)}</td>
                  <td className="px-4 py-2 text-right">${fmt(row.interest)}</td>
                  <td className="px-4 py-2 text-right font-semibold">${fmt(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function WorldClockTimerTool({ tool }: { tool: ToolMeta }) {
  const [epochInput, setEpochInput] = useState(String(Math.floor(Date.now() / 1000)));
  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  useEffect(() => {
    if (!swRunning) return;
    const start = performance.now() - swMs;
    const id = window.setInterval(() => setSwMs(Math.floor(performance.now() - start)), 33);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swRunning]);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSec((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning]);

  const trimmedEpoch = epochInput.trim();
  const epochNum = trimmedEpoch ? Number(trimmedEpoch) : NaN;
  const epochDate =
    trimmedEpoch && Number.isFinite(epochNum)
      ? new Date(trimmedEpoch.length > 11 ? epochNum : epochNum * 1000)
      : null;

  const formatSw = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BrutalCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">Unix Timestamp Converter</h2>
            <BrutalButton size="sm" onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))}>
              Now
            </BrutalButton>
          </div>
          <BrutalInput
            label="Unix Epoch (seconds or ms)"
            mono
            value={epochInput}
            onChange={(e) => setEpochInput(e.target.value)}
          />
          {epochDate && !Number.isNaN(epochDate.getTime()) && (
            <div className="space-y-2 text-xs font-mono p-3 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/15 dark:border-[#2E2E34]">
              <div>ISO 8601: {epochDate.toISOString()}</div>
              <div>UTC: {epochDate.toUTCString()}</div>
              <div>Local: {epochDate.toLocaleString()}</div>
            </div>
          )}
        </BrutalCard>

        <BrutalCard className="space-y-4">
          <h2 className="font-display font-bold text-lg">Focus Pomodoro Timer</h2>
          <div className="font-mono text-4xl font-bold tabular-nums text-center py-4 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/15 dark:border-[#2E2E34]">
            {String(Math.floor(pomoSec / 60)).padStart(2, '0')}:{String(pomoSec % 60).padStart(2, '0')}
          </div>
          <div className="flex flex-wrap gap-2">
            <BrutalButton
              variant="primary"
              className="flex-1"
              icon={pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              onClick={() => {
                if (!pomoRunning && pomoSec === 0) {
                  setPomoSec(25 * 60);
                }
                setPomoRunning((r) => !r);
              }}
            >
              {pomoRunning ? 'Pause' : 'Start Focus'}
            </BrutalButton>
            <BrutalButton
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => {
                setPomoRunning(false);
                setPomoSec(25 * 60);
              }}
            >
              25m
            </BrutalButton>
            <BrutalButton
              onClick={() => {
                setPomoRunning(false);
                setPomoSec(5 * 60);
              }}
            >
              5m Break
            </BrutalButton>
          </div>
        </BrutalCard>

        <BrutalCard className="lg:col-span-2 space-y-4">
          <h2 className="font-display font-bold text-lg">Precision Stopwatch</h2>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="font-mono text-4xl font-bold tabular-nums">{formatSw(swMs)}</span>
            <div className="flex flex-wrap gap-2">
              <BrutalButton variant="primary" onClick={() => setSwRunning((r) => !r)}>
                {swRunning ? 'Stop' : 'Start'}
              </BrutalButton>
              <BrutalButton disabled={!swRunning} onClick={() => setLaps((l) => [swMs, ...l])}>
                Lap
              </BrutalButton>
              <BrutalButton
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
              >
                Reset
              </BrutalButton>
            </div>
          </div>
          {laps.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2 border-t border-[#0A0A0A]/15 dark:border-[#2E2E34] font-mono text-xs">
              {laps.map((lap, i) => (
                <span key={i}>
                  Lap {laps.length - i}: <strong>{formatSw(lap)}</strong>
                </span>
              ))}
            </div>
          )}
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}
