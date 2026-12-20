import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  AtSign,
  FileCode2,
  Loader2,
  Play,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  AgentId,
  ChatMessage,
  EndpointConfig,
  MentionTarget,
  ProjectConfig,
} from '../types';
import { AGENT_MAP, AGENTS, QUICK_ACTION_CHIPS } from '../lib/agents';
import { MarkdownMessage } from './MarkdownMessage';

interface ChatPanelProps {
  projectConfig: ProjectConfig;
  endpoint: EndpointConfig;
  messages: ChatMessage[];
  inputValue: string;
  onChangeInput: (val: string) => void;
  mentionTarget: MentionTarget;
  onChangeMention: (target: MentionTarget) => void;
  onSendMessage: (overrideText?: string, overrideTarget?: MentionTarget) => void;
  onStartFullSession: () => void;
  onStop: () => void;
  onClearChat: () => void;
  onOpenFile: (filename: string) => void;
  onLoadDefaultPreset: () => void;
  isRunning: boolean;
  activeAgentId: AgentId | null;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  projectConfig,
  endpoint,
  messages,
  inputValue,
  onChangeInput,
  mentionTarget,
  onChangeMention,
  onSendMessage,
  onStartFullSession,
  onStop,
  onClearChat,
  onOpenFile,
  onLoadDefaultPreset,
  isRunning,
  activeAgentId,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isRunning]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isRunning && inputValue.trim()) {
        onSendMessage();
      }
    }
  };

  const activeAgentMeta = activeAgentId ? AGENT_MAP[activeAgentId] : null;

  return (
    <section className="flex flex-col h-full min-w-0 bg-slate-950">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-800/90 bg-slate-950/95 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 truncate">
            <span className="truncate">Diskusi Tim Agen</span>
            <span className="text-slate-600 font-normal" aria-hidden="true">·</span>
            <span className="font-mono text-xs font-medium text-amber-300 truncate">
              {projectConfig.modelName || 'tanpa-nama'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 truncate">
            <span>{projectConfig.domain}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{projectConfig.targetRam}</span>
            <span aria-hidden="true">·</span>
            <span>
              {endpoint.provider === 'gemini'
                ? 'Gemini API'
                : `Lokal (${endpoint.localModel || 'custom'})`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeAgentMeta && (
            <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-300 whitespace-nowrap">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{activeAgentMeta.shortLabel} bekerja</span>
            </div>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={isRunning}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900 disabled:opacity-40 transition-colors cursor-pointer"
              title="Bersihkan riwayat chat"
              aria-label="Bersihkan riwayat chat"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center max-w-lg mx-auto px-4">
            <h3 className="text-lg font-semibold text-slate-100">
              Ruang Diskusi 5 Agen GGUFForge
            </h3>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              Mulai sesi penuh agar 5 agen spesialis merancang model dasar, dataset JSONL, skrip QLoRA, pipeline llama.cpp/CLI, hingga Model Card secara berurutan dan mengisi File Explorer secara langsung.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={onStartFullSession}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Mulai Sesi Tim Agen</span>
              </button>
              <button
                type="button"
                onClick={onLoadDefaultPreset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Muat Contoh Proyek</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full mt-8 text-left">
              {AGENTS.slice(0, 4).map((ag) => (
                <div
                  key={ag.id}
                  className="p-3 rounded-lg border border-slate-800/90 bg-slate-900/40"
                >
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-[11px] font-semibold ${ag.accentText}`}>
                      {ag.shortLabel}
                    </span>
                    <span className="text-xs font-medium text-slate-200 truncate">
                      {ag.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                    {ag.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.sender === 'user') {
              const targetLabel =
                !msg.mentionTarget || msg.mentionTarget === 'all'
                  ? '@SemuaTim'
                  : AGENT_MAP[msg.mentionTarget].mention;
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-xl border border-slate-700/80 bg-slate-800/75 px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-end gap-2 text-[11px] text-slate-400">
                      <span className="font-mono text-amber-300">{targetLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Anda</span>
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-slate-100 whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            }

            const agent = AGENT_MAP[msg.sender];
            return (
              <article key={msg.id} className="flex items-start gap-3">
                {/* Distinct Agent Avatar */}
                <div
                  className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono text-xs font-semibold border mt-0.5 ${agent.accentBg} ${agent.accentText} ${agent.accentBorder}`}
                  title={agent.name}
                >
                  {agent.avatarCode}
                </div>

                {/* Agent Message Body */}
                <div className="min-w-0 flex-1 rounded-xl border border-slate-800/90 bg-slate-900/55 px-4 py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className={`text-xs font-semibold ${agent.accentText}`}>
                        {agent.shortLabel}: {agent.name}
                      </span>
                      <span className="text-slate-600 text-xs" aria-hidden="true">·</span>
                      <span className="text-xs text-slate-400">{agent.role}</span>
                    </div>
                    {msg.isStreaming && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 whitespace-nowrap">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Menulis...</span>
                      </span>
                    )}
                  </div>

                  {/* Decision Summary Box (all-around hairline border, no thick left bar) */}
                  {msg.summary && (
                    <div className="rounded-lg border border-slate-700/80 bg-slate-950/75 px-3 py-2 text-xs text-slate-200 leading-relaxed">
                      <span className="font-semibold text-amber-300 mr-1.5">Keputusan:</span>
                      {msg.summary}
                    </div>
                  )}

                  {msg.isError ? (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 leading-relaxed">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                      <span>{msg.text}</span>
                    </div>
                  ) : (
                    <MarkdownMessage text={msg.text} onOpenFile={onOpenFile} />
                  )}

                  {/* Updated Files Strip */}
                  {msg.filesUpdated && msg.filesUpdated.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                      <span className="text-[11px] text-slate-500">Artifak diperbarui:</span>
                      {msg.filesUpdated.map((fname) => (
                        <button
                          key={fname}
                          type="button"
                          onClick={() => onOpenFile(fname)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/50 transition-colors cursor-pointer"
                        >
                          <FileCode2 className="w-3 h-3" />
                          <span>{fname}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-slate-800/90 bg-slate-900/40 px-4 py-3 space-y-2.5 shrink-0">
        {/* 4 Quick Action Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {QUICK_ACTION_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              disabled={isRunning}
              onClick={() => onSendMessage(chip.prompt, chip.target)}
              className="px-3 py-1.5 rounded-lg border border-slate-700/90 bg-slate-900/90 text-[11.5px] text-slate-300 hover:text-amber-200 hover:border-amber-500/50 hover:bg-amber-500/10 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Mention Dropdown + Textarea + Send */}
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
          <div className="flex items-center gap-2 sm:w-auto">
            <div className="relative flex items-center">
              <AtSign className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 pointer-events-none" />
              <select
                value={mentionTarget}
                onChange={(e) => onChangeMention(e.target.value as MentionTarget)}
                aria-label="Pilih agen tujuan"
                className="pl-7 pr-3 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/80 cursor-pointer whitespace-nowrap"
              >
                <option value="all">@SemuaTim</option>
                {AGENTS.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.mention}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex-1 flex items-end gap-2">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputValue}
              onChange={(e) => onChangeInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Arahkan tim atau @mention agen untuk merevisi kode, tokenizer, kuantisasi, atau benchmark..."
              className="flex-1 min-h-[42px] max-h-28 resize-none px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/80 transition-colors leading-snug"
            />

            {isRunning ? (
              <button
                type="button"
                onClick={onStop}
                className="h-[42px] px-4 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-rose-500/30 transition-colors shrink-0 cursor-pointer"
                aria-label="Hentikan"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSendMessage()}
                disabled={!inputValue.trim()}
                className="h-[42px] px-4 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
                aria-label="Kirim pesan"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kirim</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
