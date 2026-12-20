import React, { useState } from 'react';
import { X } from 'lucide-react';
import { estimateModelMemoryGb, QUANT_SPECS } from '../lib/agents';

interface VramCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  defaultParamsB?: number;
  targetRamLabel: string;
}

const PARAM_OPTIONS = [1.5, 3, 7, 8, 14, 32];
const CONTEXT_OPTIONS = [2048, 4096, 8192, 16384, 32768];

export const VramCalculatorModal: React.FC<VramCalculatorModalProps> = ({
  open,
  onClose,
  defaultParamsB = 7,
  targetRamLabel,
}) => {
  const [paramsB, setParamsB] = useState(defaultParamsB);
  const [contextTokens, setContextTokens] = useState(8192);

  if (!open) return null;

  const targetBudgetGb =
    targetRamLabel === '8GB' ? 6.2 : targetRamLabel === '16GB' ? 12.5 : 24.0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vram-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 id="vram-modal-title" className="text-base font-semibold text-slate-100">
              Matriks Estimasi Memori FP16 vs Kuantisasi GGUF
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Bandingkan bobot model, KV cache konteks, dan kesesuaian terhadap anggaran {targetRamLabel}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Tutup kalkulator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Ukuran Model (Parameter)</label>
              <div className="flex flex-wrap gap-1.5">
                {PARAM_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setParamsB(p)}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                      paramsB === p
                        ? 'border-amber-500/70 bg-amber-500/15 text-amber-200 font-semibold'
                        : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {p}B
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Panjang Konteks (KV Cache)</label>
              <div className="flex flex-wrap gap-1.5">
                {CONTEXT_OPTIONS.map((ctx) => (
                  <button
                    key={ctx}
                    type="button"
                    onClick={() => setContextTokens(ctx)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                      contextTokens === ctx
                        ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-200 font-semibold'
                        : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {ctx / 1024}K
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-950/80 text-slate-400">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium border-b border-slate-800">Format</th>
                  <th className="px-3.5 py-2.5 font-medium border-b border-slate-800 text-right">Bobot</th>
                  <th className="px-3.5 py-2.5 font-medium border-b border-slate-800 text-right">KV Cache</th>
                  <th className="px-3.5 py-2.5 font-medium border-b border-slate-800 text-right">Total Est.</th>
                  <th className="px-3.5 py-2.5 font-medium border-b border-slate-800">Status ({targetRamLabel})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {QUANT_SPECS.map((q) => {
                  const est = estimateModelMemoryGb(paramsB, q.bitsPerWeight, contextTokens);
                  const fits = est.totalGb <= targetBudgetGb;
                  const tight = !fits && est.totalGb <= targetBudgetGb * 1.18;
                  return (
                    <tr key={q.format} className="hover:bg-slate-800/30">
                      <td className="px-3.5 py-2.5">
                        <div className="font-mono font-semibold text-slate-100">{q.format}</div>
                        <div className="text-[11px] text-slate-500">
                          {q.label}{q.requiresImatrix ? ' · imatrix' : ''}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">
                        {est.weightsGb.toFixed(1)} GB
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-400">
                        {est.kvCacheGb.toFixed(1)} GB
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-100">
                        {est.totalGb.toFixed(1)} GB
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={
                            fits
                              ? 'text-emerald-300 font-medium'
                              : tight
                                ? 'text-amber-300 font-medium'
                                : 'text-rose-300 font-medium'
                          }
                        >
                          {fits ? 'Muat nyaman' : tight ? 'Ketat (offload CPU)' : 'Melebihi batas'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Estimasi mengasumsikan arsitektur GQA modern dan runtime overhead ~0.45 GB. Aktifkan KV cache <code className="font-mono text-slate-400">q8_0</code> di llama.cpp untuk menghemat memori konteks pada dokumen panjang.
          </p>
        </div>
      </div>
    </div>
  );
};
