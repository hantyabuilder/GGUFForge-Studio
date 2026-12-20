import React, { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Loader2, Server, X, AlertCircle } from 'lucide-react';
import type { EndpointConfig } from '../types';
import { testLocalEndpoint } from '../lib/streamClient';

interface EndpointModalProps {
  open: boolean;
  onClose: () => void;
  config: EndpointConfig;
  onSave: (next: EndpointConfig) => void;
  serverHasGeminiKey: boolean | null;
  serverGeminiModel: string;
}

export const EndpointModal: React.FC<EndpointModalProps> = ({
  open,
  onClose,
  config,
  onSave,
  serverHasGeminiKey,
  serverGeminiModel,
}) => {
  const [draft, setDraft] = useState<EndpointConfig>(config);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    models: string[];
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(config);
      setTestResult(null);
    }
  }, [open, config]);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testLocalEndpoint(draft);
    setTestResult(result);
    if (result.ok && result.models.length > 0 && !result.models.includes(draft.localModel)) {
      setDraft((prev) => ({ ...prev, localModel: result.models[0] }));
    }
    setTesting(false);
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="endpoint-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 id="endpoint-modal-title" className="text-base font-semibold text-slate-100">
              Pengaturan Engine AI
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pilih antara Gemini API (cloud) atau Endpoint Lokal OpenAI-compatible (offline).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Tutup pengaturan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, provider: 'gemini' }))}
              className={`flex flex-col items-start gap-1.5 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                draft.provider === 'gemini'
                  ? 'border-amber-500/60 bg-amber-500/10 text-slate-100'
                  : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Gemini API</span>
              </div>
              <span className="text-xs text-slate-400">
                Terhubung otomatis lewat server ({serverGeminiModel}).
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, provider: 'local' }))}
              className={`flex flex-col items-start gap-1.5 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                draft.provider === 'local'
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-slate-100'
                  : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>Endpoint Lokal</span>
              </div>
              <span className="text-xs text-slate-400">
                Ollama, llama-server, atau LM Studio (100% offline).
              </span>
            </button>
          </div>

          {draft.provider === 'gemini' ? (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs leading-relaxed text-slate-300 space-y-2">
              <div className="flex items-center gap-2 font-medium text-slate-100">
                {serverHasGeminiKey ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Gemini API siap digunakan dari server aplikasi</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Kunci server Gemini API belum terdeteksi</span>
                  </>
                )}
              </div>
              <p className="text-slate-400">
                Kunci API dikelola terpusat oleh platform di sisi server (Settings &gt; Secrets) dan tidak perlu dimasukkan di browser.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      localBaseUrl: 'http://localhost:11434/v1',
                      localModel: 'qwen2.5-coder:7b',
                    }))
                  }
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-700 bg-slate-800/70 text-slate-200 hover:border-emerald-500/50 transition-colors cursor-pointer"
                >
                  Preset Ollama (:11434)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      localBaseUrl: 'http://127.0.0.1:8080/v1',
                      localModel: 'local-model',
                    }))
                  }
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-700 bg-slate-800/70 text-slate-200 hover:border-emerald-500/50 transition-colors cursor-pointer"
                >
                  Preset llama-server (:8080)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      localBaseUrl: 'http://localhost:1234/v1',
                      localModel: 'qwen2.5-coder-7b-instruct',
                    }))
                  }
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-700 bg-slate-800/70 text-slate-200 hover:border-emerald-500/50 transition-colors cursor-pointer"
                >
                  Preset LM Studio (:1234)
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Base URL OpenAI-compatible
                </label>
                <input
                  type="url"
                  value={draft.localBaseUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, localBaseUrl: e.target.value }))}
                  placeholder="http://localhost:11434/v1"
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Nama Model Lokal
                </label>
                <input
                  type="text"
                  value={draft.localModel}
                  onChange={(e) => setDraft((prev) => ({ ...prev, localModel: e.target.value }))}
                  placeholder="qwen2.5-coder:7b"
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Token Opsional (khusus server lokal berproteksi)
                </label>
                <input
                  type="password"
                  value={draft.localApiKey}
                  onChange={(e) => setDraft((prev) => ({ ...prev, localApiKey: e.target.value }))}
                  placeholder="Kosongkan untuk Ollama / llama-server standar"
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Uji Koneksi Lokal</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Dipanggil langsung dari browser Anda
                </span>
              </div>

              {testResult && (
                <div
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    testResult.ok
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <p>{testResult.message}</p>
                  {testResult.models.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {testResult.models.slice(0, 6).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, localModel: m }))}
                          className="px-2 py-0.5 rounded bg-slate-900/70 font-mono text-[11px] text-emerald-300 border border-emerald-500/30 hover:border-emerald-400 cursor-pointer"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Tip offline: Jalankan Ollama dengan <code className="font-mono text-emerald-300">OLLAMA_ORIGINS="*" ollama serve</code> atau llama-server dengan port terbuka agar browser dapat melakukan streaming langsung.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-800 bg-slate-950/40">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>
    </div>
  );
};
