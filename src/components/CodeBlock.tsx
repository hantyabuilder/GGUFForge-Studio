import React from 'react';
import type { ArtifactFile } from '../types';

interface Token {
  text: string;
  className: string;
}

const PY_KEYWORDS = new Set([
  'import', 'from', 'as', 'def', 'class', 'return', 'if', 'elif', 'else',
  'for', 'in', 'while', 'try', 'except', 'finally', 'with', 'raise', 'pass',
  'break', 'continue', 'and', 'or', 'not', 'True', 'False', 'None', 'lambda',
  'yield', 'global', 'nonlocal', 'async', 'await', 'del', 'is',
]);

const BASH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'case',
  'esac', 'set', 'export', 'local', 'exit', 'echo', 'mkdir', 'cat', 'ls',
  'python3', 'command', 'rm', 'cp', 'mv', 'chmod', 'cd',
]);

const DOCKER_KEYWORDS = new Set([
  'FROM', 'TEMPLATE', 'PARAMETER', 'SYSTEM', 'ADAPTER', 'LICENSE', 'MESSAGE',
]);

function highlightLine(line: string, language: ArtifactFile['language']): Token[] {
  if (language === 'markdown') {
    if (/^\s*#{1,6}\s/.test(line)) {
      return [{ text: line, className: 'text-amber-300 font-semibold' }];
    }
    if (/^\s*```/.test(line)) {
      return [{ text: line, className: 'text-emerald-400' }];
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      return [{ text: line, className: 'text-sky-200' }];
    }
    if (/^\s*[-*]\s/.test(line) || /^\s*\d+\.\s/.test(line)) {
      return [{ text: line, className: 'text-slate-200' }];
    }
    if (/^\s*---\s*$/.test(line)) {
      return [{ text: line, className: 'text-slate-500' }];
    }
    return [{ text: line, className: 'text-slate-300' }];
  }

  if (language === 'jsonl') {
    const tokens: Token[] = [];
    const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?|[{}[\],:]/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > last) {
        tokens.push({ text: line.slice(last, match.index), className: 'text-slate-300' });
      }
      if (match[1]) {
        if (match[2]) {
          tokens.push({ text: match[1], className: 'text-sky-300' });
          tokens.push({ text: match[2], className: 'text-slate-400' });
        } else {
          tokens.push({ text: match[1], className: 'text-emerald-300' });
        }
      } else if (match[3]) {
        tokens.push({ text: match[0], className: 'text-amber-300' });
      } else if (/^-?\d/.test(match[0])) {
        tokens.push({ text: match[0], className: 'text-violet-300' });
      } else {
        tokens.push({ text: match[0], className: 'text-slate-500' });
      }
      last = match.index + match[0].length;
    }
    if (last < line.length) {
      tokens.push({ text: line.slice(last), className: 'text-slate-300' });
    }
    return tokens;
  }

  // Python, Bash, Dockerfile/Modelfile
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#') && !trimmed.startsWith('#!')) {
    return [{ text: line, className: 'text-slate-500 italic' }];
  }
  if (trimmed.startsWith('#!')) {
    return [{ text: line, className: 'text-emerald-400/90' }];
  }

  const keywordSet =
    language === 'python'
      ? PY_KEYWORDS
      : language === 'bash'
        ? BASH_KEYWORDS
        : DOCKER_KEYWORDS;

  const tokens: Token[] = [];
  const regex =
    /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)|(--?[A-Za-z][A-Za-z0-9_-]*)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)/g;

  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > last) {
      tokens.push({ text: line.slice(last, match.index), className: 'text-slate-300' });
    }
    const word = match[0];
    if (match[1]) {
      tokens.push({ text: word, className: 'text-slate-500 italic' });
    } else if (match[2]) {
      tokens.push({ text: word, className: 'text-emerald-300' });
    } else if (match[3]) {
      tokens.push({ text: word, className: 'text-amber-300' });
    } else if (match[4]) {
      tokens.push({ text: word, className: 'text-sky-300' });
    } else if (match[5]) {
      if (keywordSet.has(word)) {
        tokens.push({ text: word, className: 'text-amber-300 font-medium' });
      } else if (language === 'python' && /^[A-Z][A-Za-z0-9_]*$/.test(word)) {
        tokens.push({ text: word, className: 'text-violet-300' });
      } else {
        tokens.push({ text: word, className: 'text-slate-200' });
      }
    } else if (match[6]) {
      tokens.push({ text: word, className: 'text-rose-300' });
    } else {
      tokens.push({ text: word, className: 'text-slate-300' });
    }
    last = match.index + word.length;
  }

  if (last < line.length) {
    tokens.push({ text: line.slice(last), className: 'text-slate-300' });
  }
  return tokens;
}

interface CodeBlockProps {
  code: string;
  language: ArtifactFile['language'];
  showLineNumbers?: boolean;
  wrap?: boolean;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  showLineNumbers = true,
  wrap = false,
}) => {
  const lines = code.split('\n');

  return (
    <pre
      className={`m-0 font-mono text-[12px] leading-[1.6] text-slate-200 ${
        wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre overflow-x-auto'
      }`}
    >
      <code>
        {lines.map((line, idx) => {
          const tokens = highlightLine(line, language);
          return (
            <div
              key={idx}
              className="flex min-w-0 hover:bg-slate-800/40 px-3"
            >
              {showLineNumbers && (
                <span className="select-none w-9 pr-3 text-right text-slate-600 tabular-nums shrink-0">
                  {idx + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                {tokens.length === 0 ? ' ' : tokens.map((tok, tIdx) => (
                  <span key={tIdx} className={tok.className}>
                    {tok.text}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </code>
    </pre>
  );
};
