import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderArchive,
  WrapText,
} from 'lucide-react';
import type { ArtifactFile } from '../types';
import { AGENT_MAP, CORE_FILENAMES } from '../lib/agents';
import { CodeBlock } from './CodeBlock';

interface ArtifactPanelProps {
  files: Record<string, ArtifactFile>;
  selectedFilename: string;
  onSelectFilename: (name: string) => void;
  modelName: string;
}

export const ArtifactPanel: React.FC<ArtifactPanelProps> = ({
  files,
  selectedFilename,
  onSelectFilename,
  modelName,
}) => {
  const [copied, setCopied] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);

  const extraNames = Object.keys(files).filter((n) => !CORE_FILENAMES.includes(n));
  const orderedNames = [
    ...CORE_FILENAMES,
    ...extraNames,
  ];

  const activeFile = files[selectedFilename] ?? Object.values(files)[0] ?? null;

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = activeFile.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const triggerDownload = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    triggerDownload(activeFile.filename, activeFile.content);
  };

  const handleDownloadBundle = (ext: 'md' | 'txt') => {
    const entries = orderedNames
      .map((name) => files[name])
      .filter((f): f is ArtifactFile => Boolean(f));
    if (entries.length === 0) return;

    const safeName = (modelName || 'ggufforge-project').replace(/[^a-zA-Z0-9_-]/g, '-');
    const sections = entries.map((file) => {
      const author = AGENT_MAP[file.updatedBy];
      if (ext === 'md') {
        const fence = file.language === 'dockerfile' ? 'dockerfile' : file.language === 'jsonl' ? 'json' : file.language;
        return `## ${file.filename}\n\n_Dibuat/diperbarui oleh ${author.shortLabel} (${author.role}) · v${file.version}_\n\n\`\`\`${fence}\n${file.content.trimEnd()}\n\`\`\`\n`;
      }
      return `====================================================================\nFILE: ${file.filename}\nAGENT: ${author.shortLabel} - ${author.name} (v${file.version})\n====================================================================\n\n${file.content.trimEnd()}\n`;
    });

    const header =
      ext === 'md'
        ? `# GGUFForge Project Bundle: ${safeName}\n\nTotal file: ${entries.length}\n\n---\n\n`
        : `GGUFForge Project Bundle: ${safeName}\nTotal file: ${entries.length}\n\n`;

    triggerDownload(
      `${safeName}-bundle.${ext}`,
      header + sections.join('\n'),
      ext === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'
    );
  };

  const existingCount = Object.keys(files).length;

  return (
    <aside className="flex flex-col h-full bg-slate-900/50 border-l border-slate-800/90 min-w-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/90 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              File Proyek Live
            </h2>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {existingCount} dari {orderedNames.length} artifak siap
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={existingCount === 0}
              onClick={() => handleDownloadBundle('md')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-[11px] font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-200 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
              title="Unduh semua file proyek dalam satu bundel Markdown"
            >
              <FolderArchive className="w-3 h-3 text-amber-400" />
              <span>.md</span>
            </button>
            <button
              type="button"
              disabled={existingCount === 0}
              onClick={() => handleDownloadBundle('txt')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-[11px] font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-200 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
              title="Unduh semua file proyek dalam satu bundel TXT"
            >
              <FileText className="w-3 h-3 text-emerald-400" />
              <span>.txt</span>
            </button>
          </div>
        </div>

        {/* File Explorer Tabs / Chips */}
        <div className="grid grid-cols-2 gap-1.5">
          {orderedNames.map((name) => {
            const file = files[name];
            const isSelected = activeFile?.filename === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onSelectFilename(name)}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border text-left transition-colors cursor-pointer min-w-0 ${
                  isSelected
                    ? 'border-amber-500/60 bg-amber-500/12 text-amber-200'
                    : file
                      ? 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                      : 'border-slate-800/50 bg-slate-950/30 text-slate-500 hover:text-slate-400'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <FileCode2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected
                        ? 'text-amber-400'
                        : file
                          ? 'text-emerald-400'
                          : 'text-slate-600'
                    }`}
                  />
                  <span className="font-mono text-[11px] truncate">{name}</span>
                </span>
                {file && (
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0">
                    v{file.version}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Viewer Toolbar */}
      {activeFile ? (
        <>
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-800/80 bg-slate-950/80 text-[11px] shrink-0">
            <div className="flex items-center gap-2 min-w-0 text-slate-400">
              <span className="font-mono font-medium text-slate-200 truncate">
                {activeFile.filename}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">
                {activeFile.content.split('\n').length} baris
              </span>
              <span aria-hidden="true" className="hidden xl:inline">·</span>
              <span
                className={`hidden xl:inline shrink-0 ${AGENT_MAP[activeFile.updatedBy].accentText}`}
              >
                {AGENT_MAP[activeFile.updatedBy].shortLabel}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setWrapLines((w) => !w)}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  wrapLines
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                }`}
                title="Lipat baris panjang"
                aria-label="Lipat baris panjang"
              >
                <WrapText className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
                title="Unduh file ini"
                aria-label="Unduh file ini"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 text-[11px] font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-300">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin File</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Syntax-Highlighted Code */}
          <div className="flex-1 overflow-auto bg-slate-950 py-3">
            <CodeBlock
              code={activeFile.content}
              language={activeFile.language}
              showLineNumbers
              wrap={wrapLines}
            />
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-950/60">
          <FileCode2 className="w-8 h-8 text-slate-700 mb-3" />
          <h3 className="text-sm font-medium text-slate-300">
            Menunggu Artifak Proyek
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-[260px] leading-relaxed">
            Jalankan <span className="text-amber-300">Mulai Sesi Tim Agen</span> atau klik{' '}
            <span className="text-slate-300">Muat Contoh Proyek</span> agar seluruh file proyek
            (dataset JSONL, skrip training, build GGUF, CLI Python, Modelfile, dan Model Card) muncul otomatis di sini.
          </p>
        </div>
      )}
    </aside>
  );
};
