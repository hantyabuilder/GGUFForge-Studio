import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Server,
  Globe,
  X,
} from 'lucide-react';
import type {
  AgentId,
  ArtifactFile,
  ChatMessage,
  EndpointConfig,
  MentionTarget,
  ProjectConfig,
  SamplePreset,
} from './types';
import {
  AGENTS,
  buildAgentSystemInstruction,
  buildAgentUserPrompt,
  detectLanguage,
  getRecommendedParams,
} from './lib/agents';
import { SAMPLE_PRESETS } from './lib/presets';
import { parseAgentOutput, streamAgentResponse } from './lib/streamClient';
import { ConfigPanel } from './components/ConfigPanel';
import { ChatPanel } from './components/ChatPanel';
import { ArtifactPanel } from './components/ArtifactPanel';
import { EndpointModal } from './components/EndpointModal';
import { VramCalculatorModal } from './components/VramCalculatorModal';

type MobileTab = 'config' | 'chat' | 'files';

const STORAGE_KEYS = {
  config: 'ggufforge_config_v1',
  endpoint: 'ggufforge_endpoint_v1',
  messages: 'ggufforge_messages_v1',
  files: 'ggufforge_files_v1',
};

const DEFAULT_CONFIG: ProjectConfig = {
  modelName: 'ggufforge-mcp-coder-7b',
  domain: 'Coding/MCP',
  targetRam: '16GB',
  trainingGpu: 'Colab T4 16GB',
};

const DEFAULT_ENDPOINT: EndpointConfig = {
  provider: 'gemini',
  localBaseUrl: 'http://localhost:11434/v1',
  localModel: 'qwen2.5-coder:7b',
  localApiKey: '',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [config, setConfig] = useState<ProjectConfig>(() =>
    readStorage(STORAGE_KEYS.config, DEFAULT_CONFIG)
  );
  const [endpoint, setEndpoint] = useState<EndpointConfig>(() =>
    readStorage(STORAGE_KEYS.endpoint, DEFAULT_ENDPOINT)
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage(STORAGE_KEYS.messages, SAMPLE_PRESETS[0].messages)
  );
  const [files, setFiles] = useState<Record<string, ArtifactFile>>(() =>
    readStorage(STORAGE_KEYS.files, SAMPLE_PRESETS[0].files)
  );
  const [selectedFilename, setSelectedFilename] = useState<string>('build_gguf.sh');
  const [inputValue, setInputValue] = useState<string>('');
  const [mentionTarget, setMentionTarget] = useState<MentionTarget>('all');
  const [mobileTab, setMobileTab] = useState<MobileTab>('chat');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeAgentId, setActiveAgentId] = useState<AgentId | null>(null);

  const [endpointModalOpen, setEndpointModalOpen] = useState<boolean>(false);
  const [vramModalOpen, setVramModalOpen] = useState<boolean>(false);
  const [cliGuideOpen, setCliGuideOpen] = useState<boolean>(false);
  const [copiedCli, setCopiedCli] = useState<boolean>(false);

  const [serverHealth, setServerHealth] = useState<{
    hasGeminiKey: boolean | null;
    model: string;
  }>({ hasGeminiKey: null, model: 'gemini-helium' });

  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const filesRef = useRef<Record<string, ArtifactFile>>(files);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Persist workspace state cleanly to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      // Never persist bearer token if user entered one for a protected local server
      const safeEndpoint: EndpointConfig = { ...endpoint, localApiKey: '' };
      localStorage.setItem(STORAGE_KEYS.endpoint, JSON.stringify(safeEndpoint));
    } catch {
      // Ignore quota errors
    }
  }, [endpoint]);

  useEffect(() => {
    try {
      if (!isRunning) {
        localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
      }
    } catch {
      // Ignore quota errors
    }
  }, [messages, isRunning]);

  useEffect(() => {
    try {
      if (!isRunning) {
        localStorage.setItem(STORAGE_KEYS.files, JSON.stringify(files));
      }
    } catch {
      // Ignore quota errors
    }
  }, [files, isRunning]);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { hasGeminiKey?: boolean; model?: string }) => {
        if (active) {
          setServerHealth({
            hasGeminiKey: Boolean(data.hasGeminiKey),
            model: data.model || 'gemini-helium',
          });
        }
      })
      .catch(() => {
        if (active) {
          setServerHealth({ hasGeminiKey: false, model: 'gemini-helium' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenFile = useCallback((filename: string) => {
    setSelectedFilename(filename);
    setMobileTab('files');
  }, []);

  const handleStop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsRunning(false);
    setActiveAgentId(null);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  }, []);

  const runAgentSequence = useCallback(
    async (
      agentIds: AgentId[],
      userPromptText: string,
      mention: MentionTarget,
      isFullSession: boolean
    ) => {
      if (isRunning) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setIsRunning(true);
      setMobileTab('chat');

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: userPromptText,
        mentionTarget: mention,
        createdAt: Date.now(),
      };

      const updatedHistory = [...messagesRef.current, userMsg];
      messagesRef.current = updatedHistory;
      setMessages(updatedHistory);

      let workingFiles: Record<string, ArtifactFile> = { ...filesRef.current };

      try {
        for (const agentId of agentIds) {
          if (controller.signal.aborted) break;

          setActiveAgentId(agentId);
          const msgId = `${agentId}-${Date.now()}`;
          const placeholder: ChatMessage = {
            id: msgId,
            sender: agentId,
            text: '',
            createdAt: Date.now(),
            isStreaming: true,
            providerUsed: endpoint.provider,
            modelLabel:
              endpoint.provider === 'gemini'
                ? serverHealth.model
                : endpoint.localModel,
          };

          messagesRef.current = [...messagesRef.current, placeholder];
          setMessages(messagesRef.current);

          const systemInstruction = buildAgentSystemInstruction(agentId, config);
          const prompt = buildAgentUserPrompt({
            agentId,
            config,
            userRequest: userPromptText,
            history: messagesRef.current.filter((m) => m.id !== msgId),
            files: workingFiles,
            isFullSession,
          });

          const savedFilenamesInTurn = new Set<string>();

          try {
            const fullRaw = await streamAgentResponse({
              agentId,
              systemInstruction,
              prompt,
              endpoint,
              signal: controller.signal,
              onDelta: (streamedRaw) => {
                const parsed = parseAgentOutput(streamedRaw);
                if (parsed.files.length > 0) {
                  let changed = false;
                  const nextFiles = { ...workingFiles };
                  for (const pf of parsed.files) {
                    const prevFile = nextFiles[pf.filename];
                    if (!prevFile || prevFile.content !== pf.content) {
                      nextFiles[pf.filename] = {
                        filename: pf.filename,
                        content: pf.content,
                        language: detectLanguage(pf.filename),
                        updatedBy: agentId,
                        updatedAt: Date.now(),
                        version: prevFile ? prevFile.version + 1 : 1,
                      };
                      changed = true;
                      if (!savedFilenamesInTurn.has(pf.filename)) {
                        savedFilenamesInTurn.add(pf.filename);
                        setSelectedFilename(pf.filename);
                      }
                    }
                  }
                  if (changed) {
                    workingFiles = nextFiles;
                    filesRef.current = nextFiles;
                    setFiles(nextFiles);
                  }
                }

                messagesRef.current = messagesRef.current.map((m) =>
                  m.id === msgId
                    ? {
                        ...m,
                        summary: parsed.summary || m.summary,
                        text: parsed.displayText || 'Menyusun analisis teknis...',
                        filesUpdated: Array.from(savedFilenamesInTurn),
                        isStreaming: true,
                      }
                    : m
                );
                setMessages(messagesRef.current);
              },
            });

            const finalParsed = parseAgentOutput(fullRaw);
            if (finalParsed.files.length > 0) {
              const nextFiles = { ...workingFiles };
              for (const pf of finalParsed.files) {
                const prevFile = nextFiles[pf.filename];
                if (!prevFile || prevFile.content !== pf.content) {
                  nextFiles[pf.filename] = {
                    filename: pf.filename,
                    content: pf.content,
                    language: detectLanguage(pf.filename),
                    updatedBy: agentId,
                    updatedAt: Date.now(),
                    version: prevFile ? prevFile.version + 1 : 1,
                  };
                  savedFilenamesInTurn.add(pf.filename);
                  setSelectedFilename(pf.filename);
                }
              }
              workingFiles = nextFiles;
              filesRef.current = nextFiles;
              setFiles(nextFiles);
            }

            messagesRef.current = messagesRef.current.map((m) =>
              m.id === msgId
                ? {
                    ...m,
                    summary: finalParsed.summary || undefined,
                    text:
                      finalParsed.displayText ||
                      (savedFilenamesInTurn.size > 0
                        ? 'Artifak telah diperbarui pada panel File Proyek.'
                        : 'Selesai tanpa keluaran teks tambahan.'),
                    filesUpdated: Array.from(savedFilenamesInTurn),
                    isStreaming: false,
                  }
                : m
            );
            setMessages(messagesRef.current);
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
              messagesRef.current = messagesRef.current.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      text: m.text || 'Generasi dihentikan oleh pengguna.',
                      isStreaming: false,
                    }
                  : m
              );
              setMessages(messagesRef.current);
              break;
            }

            const errMsg =
              err instanceof Error
                ? err.message
                : 'Gagal menghubungi model AI.';
            messagesRef.current = messagesRef.current.map((m) =>
              m.id === msgId
                ? {
                    ...m,
                    text: errMsg,
                    isStreaming: false,
                    isError: true,
                  }
                : m
            );
            setMessages(messagesRef.current);
            // Stop cascading errors in a full session if backend/key/endpoint fails
            break;
          }
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setActiveAgentId(null);
        setIsRunning(false);
      }
    },
    [config, endpoint, isRunning, serverHealth.model]
  );

  const handleStartFullSession = useCallback(() => {
    const cleanName = config.modelName.trim() || 'custom-gguf-model';
    const prompt = `Laksanakan sesi kolaborasi lengkap untuk membangun model lokal GGUF bernama "${cleanName}" pada domain "${config.domain}" dengan target RAM/VRAM pengguna akhir "${config.targetRam}" dan GPU training "${config.trainingGpu}". Pastikan seluruh 6 file proyek utama (dataset_sample.jsonl, train_and_merge.py, build_gguf.sh, gguf_forge_cli.py, Modelfile, README.md) saling konsisten.`;
    setConfig((prev) => ({ ...prev, modelName: cleanName }));
    runAgentSequence(
      AGENTS.map((a) => a.id),
      prompt,
      'all',
      true
    );
  }, [config, runAgentSequence]);

  const handleSendMessage = useCallback(
    (overrideText?: string, overrideTarget?: MentionTarget) => {
      const text = (overrideText ?? inputValue).trim();
      if (!text || isRunning) return;
      const target = overrideTarget ?? mentionTarget;
      if (!overrideText) {
        setInputValue('');
      }
      const targetAgents: AgentId[] =
        target === 'all' ? AGENTS.map((a) => a.id) : [target];
      runAgentSequence(targetAgents, text, target, target === 'all');
    },
    [inputValue, isRunning, mentionTarget, runAgentSequence]
  );

  const handleLoadPreset = useCallback(
    (preset: SamplePreset) => {
      if (isRunning) return;
      setConfig(preset.config);
      setMessages(preset.messages);
      setFiles(preset.files);
      messagesRef.current = preset.messages;
      filesRef.current = preset.files;
      setSelectedFilename('build_gguf.sh');
      setMobileTab('chat');
    },
    [isRunning]
  );

  const handleClearChat = useCallback(() => {
    if (isRunning) return;
    setMessages([]);
    messagesRef.current = [];
  }, [isRunning]);

  const handleSelectAgentMention = useCallback((agentId: AgentId) => {
    setMentionTarget(agentId);
    setMobileTab('chat');
  }, []);

  const rec = getRecommendedParams(config.targetRam);
  const cliSnippet = `# 1. Jalankan dry-run orkestrator CLI
python3 gguf_forge_cli.py --model-name ${config.modelName || 'custom-model'} --dry-run

# 2. Bangun seluruh GGUF (atau pakai build_gguf.sh)
chmod +x build_gguf.sh && ./build_gguf.sh ./merged_model ./gguf_out

# 3. Jalankan di Ollama & aktifkan CORS untuk terhubung ke studio ini
OLLAMA_ORIGINS="*" ollama serve
ollama create ${config.modelName || 'custom-model'} -f Modelfile`;

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliSnippet);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="h-screen w-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-slate-800/90 bg-slate-950 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setMobileTab('chat');
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          GGUFForge Studio
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            className="text-slate-100 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ruang Kerja
          </button>
          <button
            type="button"
            onClick={() => setVramModalOpen(true)}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Matriks VRAM
          </button>
          <button
            type="button"
            onClick={() => setCliGuideOpen(true)}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Panduan CLI
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setEndpointModalOpen(true)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              endpoint.provider === 'local'
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            {endpoint.provider === 'local' ? (
              <Server className="w-3.5 h-3.5" />
            ) : (
              <Globe className="w-3.5 h-3.5" />
            )}
            <span>
              {endpoint.provider === 'local' ? 'Endpoint Lokal' : 'Gemini API'}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Panel Switcher */}
      <div className="lg:hidden flex items-center gap-1 p-1.5 border-b border-slate-800 bg-slate-900/70 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('config')}
          className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mobileTab === 'config'
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Konfigurasi
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mobileTab === 'chat'
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Diskusi Agen
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('files')}
          className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mobileTab === 'files'
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          File ({Object.keys(files).length})
        </button>
      </div>

      {/* Main 3-Panel Responsive Workspace */}
      <main className="flex-1 min-h-0 flex lg:grid lg:grid-cols-[288px_minmax(0,1fr)_400px] xl:grid-cols-[300px_minmax(0,1fr)_440px] overflow-hidden">
        {/* Panel Kiri: Konfigurasi Cepat & Presets */}
        <div
          className={`${
            mobileTab === 'config' ? 'flex flex-col w-full' : 'hidden'
          } lg:flex lg:flex-col min-h-0 overflow-hidden`}
        >
          <ConfigPanel
            config={config}
            onChangeConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
            onStartSession={handleStartFullSession}
            onStopSession={handleStop}
            onLoadPreset={handleLoadPreset}
            onSelectAgentMention={handleSelectAgentMention}
            onOpenVramModal={() => setVramModalOpen(true)}
            presets={SAMPLE_PRESETS}
            isRunning={isRunning}
            activeAgentId={activeAgentId}
          />
        </div>

        {/* Panel Tengah: Multi-Agent Group Chatbox */}
        <div
          className={`${
            mobileTab === 'chat' ? 'flex flex-col w-full' : 'hidden'
          } lg:flex lg:flex-col min-h-0 min-w-0 overflow-hidden`}
        >
          <ChatPanel
            projectConfig={config}
            endpoint={endpoint}
            messages={messages}
            inputValue={inputValue}
            onChangeInput={setInputValue}
            mentionTarget={mentionTarget}
            onChangeMention={setMentionTarget}
            onSendMessage={handleSendMessage}
            onStartFullSession={handleStartFullSession}
            onStop={handleStop}
            onClearChat={handleClearChat}
            onOpenFile={handleOpenFile}
            onLoadDefaultPreset={() => handleLoadPreset(SAMPLE_PRESETS[0])}
            isRunning={isRunning}
            activeAgentId={activeAgentId}
          />
        </div>

        {/* Panel Kanan: Live Artifact & File Explorer */}
        <div
          className={`${
            mobileTab === 'files' ? 'flex flex-col w-full' : 'hidden'
          } lg:flex lg:flex-col min-h-0 min-w-0 overflow-hidden`}
        >
          <ArtifactPanel
            files={files}
            selectedFilename={selectedFilename}
            onSelectFilename={setSelectedFilename}
            modelName={config.modelName}
          />
        </div>
      </main>

      {/* Endpoint Modal */}
      <EndpointModal
        open={endpointModalOpen}
        onClose={() => setEndpointModalOpen(false)}
        config={endpoint}
        onSave={setEndpoint}
        serverHasGeminiKey={serverHealth.hasGeminiKey}
        serverGeminiModel={serverHealth.model}
      />

      {/* VRAM Matrix Modal */}
      <VramCalculatorModal
        open={vramModalOpen}
        onClose={() => setVramModalOpen(false)}
        defaultParamsB={rec.paramsB}
        targetRamLabel={config.targetRam}
      />

      {/* Local CLI Guide Modal */}
      {cliGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cli-guide-title"
        >
          <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <div>
                <h2 id="cli-guide-title" className="text-base font-semibold text-slate-100">
                  Panduan Eksekusi CLI Lokal
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Jalankan bundel skrip yang dihasilkan studio di mesin lokal Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCliGuideOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Tutup panduan CLI"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 bg-slate-900/70">
                  <span className="font-mono text-[11px] text-slate-400">bash</span>
                  <button
                    type="button"
                    onClick={handleCopyCli}
                    className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    {copiedCli ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Perintah</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 text-xs font-mono leading-relaxed text-emerald-300 overflow-x-auto">
                  {cliSnippet}
                </pre>
              </div>
              <ol className="text-xs text-slate-300 space-y-2 list-decimal pl-5 leading-relaxed">
                <li>Unduh semua file proyek menggunakan tombol <strong className="text-slate-100">.md</strong> atau <strong className="text-slate-100">.txt</strong> di panel kanan, lalu simpan ke folder proyek Anda.</li>
                <li>Pastikan <code className="font-mono text-amber-300">llama.cpp</code> sudah dikompilasi (memiliki <code className="font-mono text-slate-200">convert_hf_to_gguf.py</code>, <code className="font-mono text-slate-200">llama-imatrix</code>, dan <code className="font-mono text-slate-200">llama-quantize</code>).</li>
                <li>Untuk penggunaan 100% offline di studio ini, buka tombol <strong className="text-slate-100">Endpoint</strong> lalu pilih <strong className="text-emerald-300">Endpoint Lokal</strong> dan arahkan ke Ollama atau llama-server.</li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
