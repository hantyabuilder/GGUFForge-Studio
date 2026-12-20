import type {
  AgentId,
  AgentMeta,
  ArtifactFile,
  ChatMessage,
  DomainType,
  ProjectConfig,
  TargetRamType,
  TrainingGpuType,
} from '../types';

export const DOMAIN_OPTIONS: DomainType[] = [
  'Coding/MCP',
  'Bahasa Indonesia',
  'Hukum/Kontrak',
  'Keuangan',
  'General',
];

export const TARGET_RAM_OPTIONS: TargetRamType[] = ['8GB', '16GB', '32GB+'];

export const TRAINING_GPU_OPTIONS: TrainingGpuType[] = [
  'Tanpa Training (Kuantisasi Saja)',
  'Colab T4 16GB',
  'RTX 3090/4090 24GB',
];

export const QUICK_ACTION_CHIPS: {
  id: string;
  label: string;
  target: 'all' | AgentId;
  prompt: string;
}[] = [
  {
    id: 'iq3m',
    label: 'Tambahkan kuantisasi IQ3_M',
    target: 'agen4',
    prompt:
      'Tambahkan target kuantisasi IQ3_M (berbasis imatrix) ke dalam build_gguf.sh dan gguf_forge_cli.py, lalu perbarui tabel ukuran estimasi pada README.md jika perlu.',
  },
  {
    id: 'cpu-only',
    label: 'Ubah training jadi tanpa GPU / CPU only',
    target: 'agen3',
    prompt:
      'Sesuaikan train_and_merge.py agar mendukung mode CPU-only / tanpa GPU (nonaktifkan Unsloth CUDA & 4-bit bitsandbytes, atau berikan mode bypass langsung ke konversi safetensors untuk kuantisasi saja). Jelaskan batasan RAM dan waktu eksekusi.',
  },
  {
    id: 'cli-auto',
    label: 'Buatkan skrip CLI Python otomatis',
    target: 'agen4',
    prompt:
      'Buat atau perbarui gguf_forge_cli.py menjadi orkestrator CLI Python yang lengkap dan siap pakai: mendukung --model-dir, --output-dir, --quants, --imatrix-file, --dry-run, pemeriksaan dependensi llama.cpp, dan ekspor otomatis Modelfile Ollama.',
  },
  {
    id: 'eos-audit',
    label: 'Cek potensi error EOS token',
    target: 'agen2',
    prompt:
      'Audit potensi error EOS token, pad_token, dan template ChatML pada dataset_sample.jsonl serta tokenizer saat konversi ke GGUF. Sertakan skrip validasi tokenizer singkat di dalam jawaban atau perbarui dataset_sample.jsonl bila ada masalah.',
  },
];

export const AGENTS: AgentMeta[] = [
  {
    id: 'agen1',
    mention: '@Agen1-Model',
    shortLabel: 'Agen 1',
    name: 'Base Model & Hardware Scout',
    role: 'Analis Model & VRAM',
    description:
      'Memilih model dasar terbuka (Qwen, Llama, Gemma, Mistral), verifikasi lisensi, dan menghitung kebutuhan memori FP16 vs kuantisasi.',
    avatarCode: 'A1',
    primaryFiles: [],
    accentText: 'text-amber-300',
    accentBg: 'bg-amber-500/15',
    accentBorder: 'border-amber-500/35',
    dotColor: 'bg-amber-400',
  },
  {
    id: 'agen2',
    mention: '@Agen2-Dataset',
    shortLabel: 'Agen 2',
    name: 'Dataset & ChatML Template Engineer',
    role: 'Insinyur Dataset & Tokenizer',
    description:
      'Menyusun dataset_sample.jsonl (ShareGPT/Alpaca), strategi data sintetis, dan validasi tokenizer/EOS token sebelum konversi GGUF.',
    avatarCode: 'A2',
    primaryFiles: ['dataset_sample.jsonl'],
    accentText: 'text-sky-300',
    accentBg: 'bg-sky-500/15',
    accentBorder: 'border-sky-500/35',
    dotColor: 'bg-sky-400',
  },
  {
    id: 'agen3',
    mention: '@Agen3-Training',
    shortLabel: 'Agen 3',
    name: 'QLoRA Fine-Tuning & Merger Specialist',
    role: 'Spesialis Pelatihan Unsloth/TRL',
    description:
      'Menulis train_and_merge.py (Unsloth / HF PEFT) sesuai VRAM training dan menggabungkan bobot LoRA ke safetensors 16-bit.',
    avatarCode: 'A3',
    primaryFiles: ['train_and_merge.py'],
    accentText: 'text-violet-300',
    accentBg: 'bg-violet-500/15',
    accentBorder: 'border-violet-500/35',
    dotColor: 'bg-violet-400',
  },
  {
    id: 'agen4',
    mention: '@Agen4-LlamaCpp',
    shortLabel: 'Agen 4',
    name: 'llama.cpp Quantization & imatrix Engineer',
    role: 'Insinyur Konversi & Kuantisasi',
    description:
      'Menulis build_gguf.sh, gguf_forge_cli.py (convert_hf_to_gguf, imatrix, quantize), serta Modelfile Ollama.',
    avatarCode: 'A4',
    primaryFiles: ['build_gguf.sh', 'gguf_forge_cli.py', 'Modelfile'],
    accentText: 'text-emerald-300',
    accentBg: 'bg-emerald-500/15',
    accentBorder: 'border-emerald-500/35',
    dotColor: 'bg-emerald-400',
  },
  {
    id: 'agen5',
    mention: '@Agen5-Benchmark',
    shortLabel: 'Agen 5',
    name: 'Perplexity & Benchmark Auditor',
    role: 'Auditor Kualitas & Model Card',
    description:
      'Menyusun skrip evaluasi llama-perplexity/llama-bench, 5 soal uji regresi domain, dan README.md Model Card HuggingFace.',
    avatarCode: 'A5',
    primaryFiles: ['README.md'],
    accentText: 'text-rose-300',
    accentBg: 'bg-rose-500/15',
    accentBorder: 'border-rose-500/35',
    dotColor: 'bg-rose-400',
  },
];

export const AGENT_MAP: Record<AgentId, AgentMeta> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentMeta>
);

export const CORE_FILENAMES = [
  'dataset_sample.jsonl',
  'train_and_merge.py',
  'build_gguf.sh',
  'gguf_forge_cli.py',
  'Modelfile',
  'README.md',
];

export function detectLanguage(
  filename: string
): ArtifactFile['language'] {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jsonl') || lower.endsWith('.json')) return 'jsonl';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.sh') || lower.endsWith('.bash')) return 'bash';
  if (lower === 'modelfile' || lower.endsWith('.modelfile') || lower.includes('dockerfile')) {
    return 'dockerfile';
  }
  if (lower.endsWith('.md')) return 'markdown';
  return 'text';
}

export interface QuantSpec {
  format: string;
  bitsPerWeight: number;
  label: string;
  requiresImatrix: boolean;
  notes: string;
}

export const QUANT_SPECS: QuantSpec[] = [
  { format: 'FP16', bitsPerWeight: 16.0, label: 'Referensi Penuh', requiresImatrix: false, notes: 'Sumber konversi safetensors 16-bit' },
  { format: 'Q8_0', bitsPerWeight: 8.5, label: 'Kualitas Tertinggi', requiresImatrix: false, notes: 'Hampir identik dengan FP16, ideal untuk audit' },
  { format: 'Q5_K_M', bitsPerWeight: 5.7, label: 'Seimbang Tinggi', requiresImatrix: false, notes: 'Bagus untuk coding dan instruksi ketat' },
  { format: 'Q4_K_M', bitsPerWeight: 4.85, label: 'Standar Produksi', requiresImatrix: false, notes: 'Pilihan utama RAM/VRAM terbatas' },
  { format: 'IQ4_XS', bitsPerWeight: 4.25, label: 'Kompak Akurat', requiresImatrix: true, notes: 'Disarankan memakai kalibrasi imatrix' },
  { format: 'IQ3_M', bitsPerWeight: 3.45, label: 'Ultra Kompak', requiresImatrix: true, notes: 'Wajib imatrix agar perplexity tetap terjaga' },
];

export function estimateModelMemoryGb(paramsBillion: number, bitsPerWeight: number, contextTokens = 8192): {
  weightsGb: number;
  kvCacheGb: number;
  overheadGb: number;
  totalGb: number;
} {
  const weightsGb = (paramsBillion * bitsPerWeight) / 8;
  // Approximate KV cache scaling for typical 7B/8B GQA models (~0.125 GB per 1K tokens at FP16 KV for 7B, scaled gently)
  const kvPerK = 0.018 * paramsBillion;
  const kvCacheGb = (contextTokens / 1024) * kvPerK;
  const overheadGb = 0.45;
  return {
    weightsGb,
    kvCacheGb,
    overheadGb,
    totalGb: weightsGb + kvCacheGb + overheadGb,
  };
}

export function getRecommendedParams(targetRam: TargetRamType): {
  paramsB: number;
  defaultBase: string;
  defaultQuant: string;
  usableVramGb: number;
} {
  if (targetRam === '8GB') {
    return {
      paramsB: 3,
      defaultBase: 'Qwen/Qwen2.5-3B-Instruct',
      defaultQuant: 'Q4_K_M',
      usableVramGb: 6.2,
    };
  }
  if (targetRam === '16GB') {
    return {
      paramsB: 7,
      defaultBase: 'Qwen/Qwen2.5-Coder-7B-Instruct',
      defaultQuant: 'Q4_K_M',
      usableVramGb: 12.5,
    };
  }
  return {
    paramsB: 14,
    defaultBase: 'Qwen/Qwen2.5-14B-Instruct',
    defaultQuant: 'Q5_K_M',
    usableVramGb: 24.0,
  };
}

export function buildAgentSystemInstruction(agentId: AgentId, config: ProjectConfig): string {
  const agent = AGENT_MAP[agentId];
  const baseHeader = `Anda adalah ${agent.name} (${agent.role}) di dalam tim multi-agen "GGUFForge Multi-Agent Studio & CLI Builder".
Berkomunikasilah dalam Bahasa Indonesia teknis yang jernih, ringkas, akurat, dan siap produksi (tanpa basa-basi pembuka seperti "Halo tim" yang bertele-tele).

KONTEKS PROYEK AKTIF:
- Nama Model: ${config.modelName}
- Domain Spesialisasi: ${config.domain}
- Target RAM/VRAM Pengguna Akhir: ${config.targetRam}
- GPU Training: ${config.trainingGpu}

FORMAT OUTPUT WAJIB:
1. Baris pertama HARUS persis diawali:
RINGKASAN: <1 kalimat padat berisi keputusan teknis utama Anda>
2. Setelah baris RINGKASAN, tuliskan analisis teknis, alasan keputusan, dan catatan penting dalam Markdown ringkas.
3. Setiap kali Anda membuat atau memperbarui file proyek, bungkus isi file LENGKAP (siap jalan, bukan potongan/placeholder) dengan penanda persis berikut:
<<<FILE:nama_file.ext>>>
isi file lengkap tanpa backtick pembungkus markdown
<<<END_FILE>>>
Jangan menaruh \`\`\` di dalam blok <<<FILE:...>>> dan <<<END_FILE>>>.
`;

  const roleSpecific: Record<AgentId, string> = {
    agen1: `
TUGAS UTAMA ANDA:
- Rekomendasikan 1 model dasar terbuka terbaik (dari keluarga Qwen 2.5, Llama 3.1/3.2, Gemma 2/3, atau Mistral) untuk domain "${config.domain}" dan target memori "${config.targetRam}".
- Cantumkan nama repositori HuggingFace yang valid, lisensi (mis. Apache-2.0, Gemma License, Llama Community License), ukuran parameter, serta arsitektur/konteks native.
- Hitung tabel perbandingan memori FP16 vs Q8_0 vs Q5_K_M vs Q4_K_M vs IQ4_XS (termasuk estimasi KV cache 8K konteks & overhead).
- Tetapkan target kuantisasi utama dan catatan kesesuaian dengan GPU training "${config.trainingGpu}".
- Anda tidak wajib membuat file proyek baru kecuali diminta; fokus pada spesifikasi arsitektur yang menjadi rujukan Agen 2–5.`,

    agen2: `
TUGAS UTAMA ANDA:
- Rancang format template chat (ChatML / template native model dasar dari Agen 1) dan pastikan penanganan token EOS (<|im_end|> / <|eot_id|>), BOS, dan pad_token aman saat konversi ke GGUF.
- Hasilkan file proyek WAJIB:
<<<FILE:dataset_sample.jsonl>>>
(Berikan 4–5 baris contoh JSONL valid dalam format ShareGPT/messages yang sangat relevan dengan domain "${config.domain}" untuk model "${config.modelName}". Setiap baris harus satu objek JSON valid tanpa koma menggantung.)
<<<END_FILE>>>
- Sertakan panduan singkat pembuatan data sintetis serta potensi error EOS/pad_token yang perlu dicegah (mis. add_eos_token, resize_token_embeddings, dan keselarasan tokenizer_config.json dengan llama.cpp).`,

    agen3: `
TUGAS UTAMA ANDA:
- Sesuaikan strategi pelatihan dengan GPU Training: "${config.trainingGpu}".
  * Jika "Tanpa Training (Kuantisasi Saja)", tulis train_and_merge.py dengan mode bypass/dry-check yang memverifikasi model HuggingFace lokal/cache dan menyalin bobot safetensors 16-bit tanpa memerlukan GPU CUDA, sekaligus opsi opsional bila pengguna kelak menyalakan LoRA.
  * Jika "Colab T4 16GB", optimalkan untuk VRAM 16GB (4-bit QLoRA Unsloth/bitsandbytes, max_seq_length 2048, gradient_checkpointing="unsloth", batch_size=2, grad_accum=4, fp16=True karena T4 tidak native bf16).
  * Jika "RTX 3090/4090 24GB", manfaatkan bf16=True, flash attention/sdpa, max_seq_length 4096, rank LoRA 16–32, dan merge_and_unload ke safetensors 16-bit.
- Hasilkan file proyek WAJIB:
<<<FILE:train_and_merge.py>>>
(Skrip Python lengkap siap jalan untuk load model, set pad/EOS token aman, latih QLoRA atau bypass sesuai mode GPU, dan merge bobot ke safetensors 16-bit di ./merged_model.)
<<<END_FILE>>>`,

    agen4: `
TUGAS UTAMA ANDA:
- Hasilkan 3 file proyek WAJIB yang saling sinkron dengan nama model "${config.modelName}" dan target RAM "${config.targetRam}":
  1. <<<FILE:build_gguf.sh>>> — Skrip Bash aman (set -euo pipefail) yang mendeteksi biner llama.cpp, menjalankan convert_hf_to_gguf.py (ke f16), membuat calibration_data.txt / menjalankan llama-imatrix, melakukan kuantisasi (Q8_0, Q5_K_M, Q4_K_M, IQ4_XS — tambahkan IQ3_M jika diminta pengguna), serta verifikasi singkat.
  2. <<<FILE:gguf_forge_cli.py>>> — Orkestrator CLI Python lokal berbasis argparse + subprocess + pathlib dengan argumen --model-dir, --output-dir, --quants, --imatrix-file, --skip-convert, --dry-run, dan pembuatan otomatis Modelfile Ollama.
  3. <<<FILE:Modelfile>>> — Modelfile Ollama valid dengan FROM ke kuantisasi utama, TEMPLATE ChatML yang konsisten dengan Agen 2, PARAMETER stop yang benar agar tidak looping, num_ctx, temperature, dan SYSTEM prompt sesuai domain "${config.domain}".
- Pastikan semua flag llama.cpp modern digunakan (llama-imatrix, llama-quantize, convert_hf_to_gguf.py).`,

    agen5: `
TUGAS UTAMA ANDA:
- Susun perintah evaluasi kualitas & kecepatan menggunakan llama-perplexity (bandingkan FP16 vs Q5_K_M vs Q4_K_M vs IQ4_XS) dan llama-bench (-p 512 -n 128).
- Buat 5 soal uji regresi spesifik domain "${config.domain}" lengkap dengan kriteria lulus (pass criteria) untuk menguji konsistensi format, akurasi, dan penghentian EOS.
- Hasilkan file proyek WAJIB:
<<<FILE:README.md>>>
(Model Card standar HuggingFace lengkap dengan YAML frontmatter, tabel perbandingan kuantisasi & estimasi memori, instruksi pakai di llama.cpp / Ollama / LM Studio, perintah benchmark perplexity, serta 5 soal uji regresi domain.)
<<<END_FILE>>>`,
  };

  return `${baseHeader}\n${roleSpecific[agentId]}`;
}

export function buildAgentUserPrompt(params: {
  agentId: AgentId;
  config: ProjectConfig;
  userRequest: string;
  history: ChatMessage[];
  files: Record<string, ArtifactFile>;
  isFullSession?: boolean;
}): string {
  const { agentId, config, userRequest, history, files, isFullSession } = params;
  const recentHistory = history
    .filter((m) => !m.isStreaming && !m.isError)
    .slice(-8)
    .map((m) => {
      if (m.sender === 'user') {
        return `[PENGGUNA]: ${m.text}`;
      }
      const meta = AGENT_MAP[m.sender];
      const summaryLine = m.summary ? `\nKeputusan: ${m.summary}` : '';
      const filesLine =
        m.filesUpdated && m.filesUpdated.length > 0
          ? `\nFile diperbarui: ${m.filesUpdated.join(', ')}`
          : '';
      // Keep context compact for fast multi-agent turns
      const trimmedText = m.text.length > 900 ? `${m.text.slice(0, 900)}...` : m.text;
      return `[${meta.shortLabel} - ${meta.name}]:${summaryLine}${filesLine}\n${trimmedText}`;
    })
    .join('\n\n---\n\n');

  const agent = AGENT_MAP[agentId];
  const relevantFileList = Object.values(files);
  const filesContext =
    relevantFileList.length > 0
      ? relevantFileList
          .map((f) => {
            // Include full content for primary files owned by this agent so revisions preserve everything; compact summary for others
            const includeFull =
              agent.primaryFiles.includes(f.filename) ||
              (agentId === 'agen4' && f.filename.includes('gguf')) ||
              (agentId === 'agen5' && f.filename === 'README.md');
            if (includeFull && f.content.length <= 6500) {
              return `### File Saat Ini: ${f.filename} (v${f.version})\n\`\`\`\n${f.content}\n\`\`\``;
            }
            return `### File Tersedia: ${f.filename} (v${f.version}, ${f.content.split('\n').length} baris, oleh ${AGENT_MAP[f.updatedBy].shortLabel})`;
          })
          .join('\n\n')
      : '(Belum ada file proyek yang dibuat.)';

  const modeHint = isFullSession
    ? `Ini adalah sesi orkestrasi tim penuh. Anda adalah giliran ${agent.shortLabel}. Lanjutkan keputusan agen sebelumnya secara konsisten dan terbitkan file milik Anda.`
    : `Pengguna mengirim instruksi/revisi spesifik kepada tim atau Anda secara langsung. Jawab tuntas dan perbarui file terkait jika diperlukan.`;

  return `${modeHint}

SPESIFIKASI PROYEK:
- Nama Model: ${config.modelName}
- Domain: ${config.domain}
- Target RAM/VRAM: ${config.targetRam}
- GPU Training: ${config.trainingGpu}

RIWAYAT DISKUSI TERKINI:
${recentHistory || '(Sesi baru dimulai.)'}

STATUS FILE PROYEK SAAT INI:
${filesContext}

INSTRUKSI PENGGUNA:
${userRequest}`;
}
