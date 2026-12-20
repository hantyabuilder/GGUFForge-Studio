import React from 'react';
import { CodeBlock } from './CodeBlock';
import type { ArtifactFile } from '../types';

function mapLang(tag: string): ArtifactFile['language'] {
  const lower = tag.trim().toLowerCase();
  if (lower === 'python' || lower === 'py') return 'python';
  if (lower === 'bash' || lower === 'sh' || lower === 'shell' || lower === 'zsh') return 'bash';
  if (lower === 'json' || lower === 'jsonl' || lower === 'ts' || lower === 'typescript') return 'jsonl';
  if (lower === 'dockerfile' || lower === 'modelfile') return 'dockerfile';
  if (lower === 'md' || lower === 'markdown') return 'markdown';
  return 'text';
}

function renderInline(text: string, onOpenFile?: (filename: string) => void): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const codeText = token.slice(1, -1);
      const isKnownFile =
        /^[A-Za-z0-9_.-]+\.(py|sh|jsonl|json|md|txt)$/.test(codeText) ||
        codeText === 'Modelfile';
      if (isKnownFile && onOpenFile) {
        nodes.push(
          <button
            key={key++}
            type="button"
            onClick={() => onOpenFile(codeText)}
            className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-slate-800/90 text-amber-300 border border-slate-700/80 hover:border-amber-400/60 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            {codeText}
          </button>
        );
      } else {
        nodes.push(
          <code
            key={key++}
            className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-slate-800/80 text-emerald-300"
          >
            {codeText}
          </code>
        );
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    last = match.index + token.length;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

interface MarkdownMessageProps {
  text: string;
  onOpenFile?: (filename: string) => void;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ text, onOpenFile }) => {
  const blocks: React.ReactNode[] = [];
  const codeFenceRegex = /```([\w-]*)\r?\n([\s\S]*?)```/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  const renderProse = (segment: string) => {
    const lines = segment.split(/\r?\n/);
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Markdown table
      if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          tableLines.push(lines[i].trim());
          i += 1;
        }
        const parseRow = (row: string) =>
          row
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim());
        const headers = parseRow(tableLines[0]);
        const bodyRows = tableLines
          .slice(1)
          .filter((r) => !/^\|[\s:|-]+\|$/.test(r))
          .map(parseRow);

        blocks.push(
          <div key={`tbl-${blockKey++}`} className="my-2.5 overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="bg-slate-900/90 text-slate-300">
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-3 py-2 font-semibold border-b border-slate-800 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-800/30">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3 py-1.5 ${/\d/.test(cell) ? 'font-mono tabular-nums text-[11.5px]' : ''}`}
                      >
                        {renderInline(cell, onOpenFile)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        blocks.push(
          <h4 key={`h-${blockKey++}`} className="mt-3 mb-1.5 text-[13.5px] font-semibold text-slate-100">
            {renderInline(headingMatch[2], onOpenFile)}
          </h4>
        );
        i += 1;
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i += 1;
        }
        blocks.push(
          <ul key={`ul-${blockKey++}`} className="my-1.5 space-y-1 pl-4 list-disc text-slate-300 marker:text-slate-500">
            {items.map((item, idx) => (
              <li key={idx} className="leading-[1.55]">
                {renderInline(item, onOpenFile)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i += 1;
        }
        blocks.push(
          <ol key={`ol-${blockKey++}`} className="my-1.5 space-y-1 pl-5 list-decimal text-slate-300 marker:text-slate-400">
            {items.map((item, idx) => (
              <li key={idx} className="leading-[1.55]">
                {renderInline(item, onOpenFile)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph
      blocks.push(
        <p key={`p-${blockKey++}`} className="my-1.5 leading-[1.6] text-slate-200">
          {renderInline(line, onOpenFile)}
        </p>
      );
      i += 1;
    }
  };

  while ((match = codeFenceRegex.exec(text)) !== null) {
    if (match.index > last) {
      renderProse(text.slice(last, match.index));
    }
    const langTag = match[1] || 'text';
    const code = match[2].replace(/\n$/, '');
    blocks.push(
      <div
        key={`code-${blockKey++}`}
        className="my-2.5 rounded-lg border border-slate-800 bg-slate-950/90 overflow-hidden"
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/80 bg-slate-900/70 text-[11px] font-mono text-slate-400">
          <span>{langTag}</span>
        </div>
        <div className="py-2">
          <CodeBlock code={code} language={mapLang(langTag)} showLineNumbers={false} />
        </div>
      </div>
    );
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    renderProse(text.slice(last));
  }

  return <div className="text-[13.5px] space-y-0.5">{blocks}</div>;
};
