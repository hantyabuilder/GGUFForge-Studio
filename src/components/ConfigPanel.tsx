import React from 'react';
import { FolderOpen, Play, Square, Calculator } from 'lucide-react';
import type {
  AgentId,
  DomainType,
  ProjectConfig,
  SamplePreset,
  TargetRamType,
  TrainingGpuType,
} from '../types';
import {
  AGENTS,
  DOMAIN_OPTIONS,
  estimateModelMemoryGb,
  getRecommendedParams,
  TARGET_RAM_OPTIONS,
  TRAINING_GPU_OPTIONS,
} from '../lib/agents';

interface ConfigPanelProps {
  config: ProjectConfig;
  onChangeConfig: (patch: Partial<ProjectConfig>) => void;
  onStartSession: () => void;
  onStopSession: () => void;
  onLoadPreset: (preset: SamplePreset) => void;
  onSelectAgentMention: (agentId: AgentId) => void;
  onOpenVramModal: () => void;
  presets: SamplePreset[];
  isRunning: boolean;
  activeAgentId: AgentId | null;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  config,
  onChangeConfig,
  onStartSession,
  onStopSession,
  onLoadPreset,
  onSelectAgentMention,
  onOpenVramModal,
  presets,
  isRunning,
  activeAgentId,
}) => {
  const rec = getRecommendedParams(config.targetRam);
  const fp16Est = estimateModelMemoryGb(rec.paramsB, 16, 8192);
  const q4Est = estimateModelMemoryGb(rec.paramsB, 4.85, 8192);

  return (
    <aside className="flex flex-col h-full bg-slate-900/50 border-r border-slate-800/90 overflow-y-auto">
      <div className="p-4 space-y-5">
        {/* Heading */}
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-100">Konfigurasi Pipeline</h2>
          <p className="text-xs text-slate-400">
            Atur target model dan perangkat sebelum menjalankan diskusi 5 agen.
          </p>
        </div>

        {/* Form Controls */}
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="model-name" className="block text-xs font-medium text-slate-300">
              Nama Model
            </label>
            <input
              id="model-name"
              type="text"
              value={config.modelName}
              onChange={(e) => onChangeConfig({ modelName: e.target.value })}
              placeholder="ggufforge-mcp-coder-7b"
              className="w-full px-3 py-2 rounded-lg border border-slate-700/90 bg-slate-950/90 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500/80 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="domain-select" className="block text-xs font-medium text-slate-300">
              Domain Spesialisasi
            </label>
            <select
              id="domain-select"
              value={config.domain}
              onChange={(e) => onChangeConfig({ domain: e.target.value as DomainType })}
              className="w-full px-3 py-2 rounded-lg border border-slate-700/90 bg-slate-950/90 text-xs text-slate-100 focus:outline-none focus:border-amber-500/80 transition-colors cursor-pointer"
            >
              {DOMAIN_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-slate-900">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">
              Target RAM/VRAM Pengguna Akhir
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-950/90 border border-slate-800">
              {TARGET_RAM_OPTIONS.map((ram: TargetRamType) => (
                <button
                  key={ram}
                  type="button"
                  onClick={() => onChangeConfig({ targetRam: ram })}
                  className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    config.targetRam === ram
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {ram}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gpu-select" className="block text-xs font-medium text-slate-300">
              GPU Training
            </label>
            <select
              id="gpu-select"
              value={config.trainingGpu}
              onChange={(e) =>
                onChangeConfig({ trainingGpu: e.target.value as TrainingGpuType })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-700/90 bg-slate-950/90 text-xs text-slate-100 focus:outline-none focus:border-amber-500/80 transition-colors cursor-pointer"
            >
              {TRAINING_GPU_OPTIONS.map((gpu) => (
                <option key={gpu} value={gpu} className="bg-slate-900">
                  {gpu}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          {isRunning ? (
            <button
              type="button"
              onClick={onStopSession}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-rose-500/20 border border-rose-500/50 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Hentikan Sesi Agen</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartSession}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Mulai Sesi Tim Agen</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onLoadPreset(presets[0])}
            disabled={isRunning}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-slate-600 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Muat Contoh Proyek</span>
          </button>

          {presets.length > 1 && (
            <div className="flex flex-col gap-1 pt-0.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onLoadPreset(preset)}
                  className="text-left px-2.5 py-1.5 rounded-md text-[11px] text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 disabled:opacity-50 transition-colors cursor-pointer truncate"
                >
                  Preset · {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Deterministic VRAM Reference Summary */}
        <div className="pt-4 border-t border-slate-800/90 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200">
              Estimasi Memori (~{rec.paramsB}B)
            </h3>
            <button
              type="button"
              onClick={onOpenVramModal}
              className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <Calculator className="w-3 h-3" />
              <span>Detail</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/90">
              <div className="text-slate-500">FP16 Penuh</div>
              <div className="font-mono tabular-nums font-semibold text-slate-200 mt-0.5">
                {fp16Est.totalGb.toFixed(1)} GB
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/90">
              <div className="text-slate-500">Q4_K_M (8K)</div>
              <div className="font-mono tabular-nums font-semibold text-emerald-300 mt-0.5">
                {q4Est.totalGb.toFixed(1)} GB
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Rekomendasi awal · <span className="font-mono text-slate-400">{rec.defaultQuant}</span>
          </p>
        </div>

        {/* 5 Specialist Agents Directory */}
        <div className="pt-4 border-t border-slate-800/90 space-y-2">
          <h3 className="text-xs font-semibold text-slate-200">
            Tim 5 Agen Spesialis
          </h3>
          <div className="space-y-1.5">
            {AGENTS.map((agent) => {
              const isWorking = activeAgentId === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => onSelectAgentMention(agent.id)}
                  className={`w-full flex items-start gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    isWorking
                      ? `${agent.accentBorder} ${agent.accentBg}`
                      : 'border-transparent hover:border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-md shrink-0 flex items-center justify-center font-mono text-[11px] font-semibold border ${agent.accentBg} ${agent.accentText} ${agent.accentBorder}`}
                  >
                    {agent.avatarCode}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {agent.shortLabel} · {agent.role}
                      </span>
                      {isWorking && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {agent.mention}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
