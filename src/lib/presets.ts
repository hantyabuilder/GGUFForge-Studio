import type { ArtifactFile, SamplePreset } from '../types';
import { detectLanguage } from './agents';

function makeFile(
  filename: string,
  content: string,
  updatedBy: ArtifactFile['updatedBy'],
  updatedAt: number
): ArtifactFile {
  return {
    filename,
    content: content.trimEnd() + '\n',
    language: detectLanguage(filename),
    updatedBy,
    updatedAt,
    version: 1,
  };
}

const now = Date.now();

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'coding-mcp-7b',
    label: 'Coding & MCP (Qwen2.5-Coder 7B)',
    config: {
      modelName: 'ggufforge-mcp-coder-7b',
      domain: 'Coding/MCP',
      targetRam: '16GB',
      trainingGpu: 'Colab T4 16GB',
    },
    messages: [
      {
        id: 'seed-user-1',
        sender: 'user',
        text: 'Rancang pipeline GGUF lengkap untuk asisten Coding & MCP (Model Context Protocol) berbasis Qwen 7B agar lancar di laptop RAM/VRAM 16GB.',
        mentionTarget: 'all',
        createdAt: now - 300000,
      },
      {
        id: 'seed-a1',
        sender: 'agen1',
        summary:
          'Memilih Qwen/Qwen2.5-Coder-7B-Instruct (Apache-2.0) dengan target kuantisasi utama Q4_K_M (~4.7 GB bobot + KV cache 8K ≈ 6.3 GB).',
        text: `Untuk kebutuhan **Coding/MCP** pada perangkat akhir **16GB**, model dasar terbaik saat ini adalah \`Qwen/Qwen2.5-Coder-7B-Instruct\`.

**Verifikasi Model & Lisensi**
- Repositori: \`Qwen/Qwen2.5-Coder-7B-Instruct\`
- Lisensi: **Apache-2.0** (bebas komersial & distribusi ulang bobot GGUF)
- Ukuran parameter: 7.6B · Konteks native: 32K token (GQA hemat KV cache)
- Format chat native: **ChatML** (\`<|im_start|>\` / \`<|im_end|>\`)

**Estimasi Memori (Konteks 8.192 Token)**
| Format | Bobot | KV Cache (8K) | Overhead | Total |
| :--- | ---: | ---: | ---: | ---: |
| FP16 | 15.2 GB | 1.1 GB | 0.5 GB | 16.8 GB |
| Q8_0 | 8.1 GB | 1.1 GB | 0.5 GB | 9.7 GB |
| Q5_K_M | 5.4 GB | 1.1 GB | 0.5 GB | 7.0 GB |
| **Q4_K_M** | **4.6 GB** | **1.1 GB** | **0.5 GB** | **6.2 GB** |
| IQ4_XS | 4.0 GB | 1.1 GB | 0.5 GB | 5.6 GB |

Target **Colab T4 16GB** mewajibkan 4-bit QLoRA dengan \`fp16=True\` (T4 belum mendukung \`bf16\` secara native). Agen 2 silakan siapkan dataset tool-calling MCP.`,
        createdAt: now - 250000,
      },
      {
        id: 'seed-a2',
        sender: 'agen2',
        summary:
          'Menyiapkan dataset_sample.jsonl format ShareGPT/ChatML dengan pola pemanggilan tool MCP dan validasi EOS <|im_end|>.',
        text: `Saya menyusun contoh dataset pada \`dataset_sample.jsonl\` menggunakan skema \`messages\` (kompatibel langsung dengan \`tokenizer.apply_chat_template\`) untuk skenario **Coding/MCP**: tool call JSON terstruktur, debugging TypeScript, dan validasi skema server MCP.

**Pencegahan Error EOS & Tokenizer**
- Pastikan \`eos_token\` disetel ke \`<|im_end|>\` (token ID \`151645\` pada keluarga Qwen2.5) agar model berhenti tepat setelah blok jawaban atau JSON tool-call.
- Hindari menyetel \`pad_token = eos_token\` tanpa masking label assistant; gunakan token pad terpisah atau \`<|endoftext|>\` (\`151643\`) agar \`loss\` tidak mengabaikan penutup giliran.
- Jalankan pengecekan \`tokenizer_config.json\` sebelum memanggil \`convert_hf_to_gguf.py\`.

*File tersimpan ke explorer: \`dataset_sample.jsonl\`*`,
        filesUpdated: ['dataset_sample.jsonl'],
        createdAt: now - 200000,
      },
      {
        id: 'seed-a3',
        sender: 'agen3',
        summary:
          'Membuat train_and_merge.py berbasis Unsloth QLoRA 4-bit untuk Colab T4 16GB (fp16=True, grad checkpointing) lalu merge ke safetensors 16-bit.',
        text: `Skrip \`train_and_merge.py\` telah dioptimalkan agar aman di **Colab T4 16GB** tanpa OOM:
- Menggunakan \`FastLanguageModel.from_pretrained(..., load_in_4bit=True)\` dengan fallback otomatis ke **HuggingFace PEFT + TRL** bila Unsloth tidak terpasang.
- \`max_seq_length=2048\`, \`per_device_train_batch_size=2\`, \`gradient_accumulation_steps=4\`, \`fp16=True\`, dan optimizer \`adamw_8bit\`.
- Penggabungan akhir memakai \`save_pretrained_merged(..., save_method="merged_16bit")\` menghasilkan \`safetensors\` 16-bit bersih yang siap dikonversi Agen 4.

*File tersimpan ke explorer: \`train_and_merge.py\`*`,
        filesUpdated: ['train_and_merge.py'],
        createdAt: now - 150000,
      },
      {
        id: 'seed-a4',
        sender: 'agen4',
        summary:
          'Menulis build_gguf.sh, orkestrator gguf_forge_cli.py, dan Modelfile Ollama dengan kalibrasi imatrix untuk Q8_0, Q5_K_M, Q4_K_M, dan IQ4_XS.',
        text: `Seluruh pipeline konversi dan kuantisasi \`llama.cpp\` sudah siap dieksekusi:
- \`build_gguf.sh\`: Mengonversi safetensors 16-bit ke \`f16.gguf\`, membuat teks kalibrasi & menghitung \`imatrix.dat\`, lalu mengkuantisasi ke \`Q8_0\`, \`Q5_K_M\`, \`Q4_K_M\`, dan \`IQ4_XS\`.
- \`gguf_forge_cli.py\`: Orkestrator CLI Python lokal lengkap dengan opsi \`--dry-run\`, \`--quants\`, \`--imatrix-file\`, dan pembuatan \`Modelfile\` otomatis.
- \`Modelfile\`: Menggunakan \`TEMPLATE\` ChatML dengan \`PARAMETER stop "<|im_end|>"\` agar inferensi di Ollama tidak pernah looping.

*File tersimpan ke explorer: \`build_gguf.sh\`, \`gguf_forge_cli.py\`, \`Modelfile\`*`,
        filesUpdated: ['build_gguf.sh', 'gguf_forge_cli.py', 'Modelfile'],
        createdAt: now - 100000,
      },
      {
        id: 'seed-a5',
        sender: 'agen5',
        summary:
          'Menyusun README.md (Model Card HuggingFace), perintah llama-perplexity/llama-bench, dan 5 soal uji regresi domain Coding/MCP.',
        text: `Model Card standar HuggingFace telah ditulis ke \`README.md\` lengkap dengan:
- Metadata YAML (\`license: apache-2.0\`, \`base_model\`, \`tags\`).
- Matriks ukuran kuantisasi & panduan instalasi untuk **llama.cpp**, **Ollama**, dan **LM Studio**.
- Perintah audit kualitas \`llama-perplexity\` (target delta PPL \`Q4_K_M\` vs \`FP16\` < \`0.25\`) dan benchmark kecepatan \`llama-bench\`.
- **5 soal uji regresi domain Coding/MCP** untuk memvalidasi struktur JSON tool-call, ketepatan kode, dan penghentian token EOS.

*File tersimpan ke explorer: \`README.md\`*`,
        filesUpdated: ['README.md'],
        createdAt: now - 50000,
      },
    ],
    files: {
      'dataset_sample.jsonl': makeFile(
        'dataset_sample.jsonl',
        [
          {
            messages: [
              {
                role: 'system',
                content:
                  'Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP). Berikan kode akurat dan panggil tool dalam JSON valid bila diperlukan.',
              },
              {
                role: 'user',
                content:
                  'Buatkan definisi tool MCP JSON untuk membaca rentang baris file lokal dengan aman (mencegah path traversal).',
              },
              {
                role: 'assistant',
                content:
                  'Berikut skema tool MCP `read_file_range` dengan validasi path:\n\n```json\n{\n  "name": "read_file_range",\n  "description": "Membaca baris tertentu dari file di dalam workspace root.",\n  "inputSchema": {\n    "type": "object",\n    "properties": {\n      "relativePath": { "type": "string", "description": "Path relatif tanpa segmen .." },\n      "startLine": { "type": "integer", "minimum": 1 },\n      "endLine": { "type": "integer", "minimum": 1 }\n    },\n    "required": ["relativePath", "startLine", "endLine"]\n  }\n}\n```\n\nDi sisi server, selalu selesaikan path dengan `path.resolve(rootDir, relativePath)` lalu pastikan dimulai dengan `rootDir + path.sep`.',
              },
            ],
          },
          {
            messages: [
              {
                role: 'system',
                content:
                  'Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP).',
              },
              {
                role: 'user',
                content:
                  "Bagaimana cara memperbaiki TypeScript error 'Object is possibly undefined' pada hasil lookup Map.get()?",
              },
              {
                role: 'assistant',
                content:
                  'Lakukan narrow check terlebih dahulu sebelum memakai nilainya:\n\n```ts\nconst handler = toolMap.get(name);\nif (!handler) {\n  throw new Error(`Tool tidak ditemukan: ${name}`);\n}\nreturn handler(args);\n```\n\nHindari non-null assertion (`!`) di jalur produksi karena bisa memicu crash saat input tidak dikenal.',
              },
            ],
          },
          {
            messages: [
              {
                role: 'system',
                content:
                  'Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP).',
              },
              {
                role: 'user',
                content:
                  'Tulis contoh command shell untuk menjalankan server MCP berbasis stdio di klien Claude/Cursor.',
              },
              {
                role: 'assistant',
                content:
                  'Gunakan konfigurasi JSON berikut untuk server stdio:\n\n```json\n{\n  "mcpServers": {\n    "workspace-tools": {\n      "command": "npx",\n      "args": ["-y", "tsx", "src/mcp-server.ts"],\n      "env": { "WORKSPACE_ROOT": "/path/to/repo" }\n    }\n  }\n}\n```\n\nPastikan seluruh log diagnostik diarahkan ke `stderr` agar tidak merusak stream JSON-RPC pada `stdout`.',
              },
            ],
          },
          {
            messages: [
              {
                role: 'system',
                content:
                  'Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP).',
              },
              {
                role: 'user',
                content:
                  'Mengapa token EOS saya tidak terpicu setelah model dikonversi ke GGUF?',
              },
              {
                role: 'assistant',
                content:
                  'Penyebab paling umum adalah ketidakcocokan antara `eos_token` di `tokenizer_config.json`, template ChatML saat training, dan stop token di `Modelfile`.\n\nLangkah pemeriksaan cepat:\n1. Pastikan `pad_token != eos_token` saat fine-tuning Qwen2.5 (gunakan `<|endoftext|>` sebagai pad, `<|im_end|>` sebagai EOS).\n2. Verifikasi `add_eos_token` di `tokenizer_config.json`.\n3. Cantumkan `PARAMETER stop "<|im_end|>"` pada `Modelfile` Ollama.',
              },
            ],
          },
        ]
          .map((row) => JSON.stringify(row))
          .join('\n'),
        'agen2',
        now - 200000
      ),
      'train_and_merge.py': makeFile(
        'train_and_merge.py',
        `#!/usr/bin/env python3
"""
train_and_merge.py — QLoRA Fine-Tuning & 16-bit Merge untuk ggufforge-mcp-coder-7b
Target GPU: Colab T4 16GB (fp16=True, 4-bit QLoRA)
"""
import argparse
import os
from pathlib import Path
import torch
from datasets import load_dataset
from transformers import AutoTokenizer, TrainingArguments
from trl import SFTTrainer

BASE_MODEL = "Qwen/Qwen2.5-Coder-7B-Instruct"
DEFAULT_DATASET = "dataset_sample.jsonl"
DEFAULT_OUTPUT = "./merged_model"
MAX_SEQ_LENGTH = 2048


def parse_args():
    parser = argparse.ArgumentParser(description="Fine-tune QLoRA dan merge ke safetensors 16-bit.")
    parser.add_argument("--base-model", default=BASE_MODEL)
    parser.add_argument("--dataset", default=DEFAULT_DATASET)
    parser.add_argument("--output-dir", default=DEFAULT_OUTPUT)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--lora-r", type=int, default=16)
    parser.add_argument("--lr", type=float, default=2e-4)
    parser.add_argument("--skip-train", action="store_true", help="Lewati training & hanya siapkan safetensors 16-bit.")
    return parser.parse_args()


def format_chatml(tokenizer, dataset):
    def _map(example):
        text = tokenizer.apply_chat_template(
            example["messages"],
            tokenize=False,
            add_generation_prompt=False,
        )
        return {"text": text}
    return dataset.map(_map)


def run_unsloth_training(args):
    from unsloth import FastLanguageModel

    print(f"[INFO] Memuat {args.base_model} dalam 4-bit (Unsloth)...")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.base_model,
        max_seq_length=MAX_SEQ_LENGTH,
        dtype=torch.float16,  # Aman untuk Tesla T4 16GB
        load_in_4bit=True,
    )

    # Pastikan pad_token terpisah dari EOS <|im_end|>
    if tokenizer.pad_token is None or tokenizer.pad_token == tokenizer.eos_token:
        tokenizer.pad_token = "<|endoftext|>"

    model = FastLanguageModel.get_peft_model(
        model,
        r=args.lora_r,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        lora_alpha=args.lora_r,
        lora_dropout=0.0,
        bias="none",
        use_gradient_checkpointing="unsloth",
        random_state=42,
    )

    raw_ds = load_dataset("json", data_files=args.dataset, split="train")
    train_ds = format_chatml(tokenizer, raw_ds)

    training_args = TrainingArguments(
        output_dir="./checkpoints_lora",
        per_device_train_batch_size=2,
        gradient_accumulation_steps=4,
        warmup_steps=10,
        num_train_epochs=args.epochs,
        learning_rate=args.lr,
        fp16=True,
        bf16=False,
        logging_steps=5,
        optim="adamw_8bit",
        weight_decay=0.01,
        lr_scheduler_type="cosine",
        save_strategy="epoch",
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_ds,
        dataset_text_field="text",
        max_seq_length=MAX_SEQ_LENGTH,
        dataset_num_proc=2,
        packing=False,
        args=training_args,
    )

    trainer.train()

    out_path = Path(args.output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    print(f"[INFO] Menggabungkan LoRA ke safetensors 16-bit -> {out_path}")
    model.save_pretrained_merged(str(out_path), tokenizer, save_method="merged_16bit")
    print("[SELESAI] Model merged 16-bit siap dikonversi ke GGUF.")


def run_peft_fallback(args):
    from transformers import AutoModelForCausalLM, BitsAndBytesConfig
    from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training

    print(f"[INFO] Unsloth tidak terdeteksi. Menggunakan HF PEFT + BitsAndBytes pada {args.base_model}...")
    tokenizer = AutoTokenizer.from_pretrained(args.base_model)
    if tokenizer.pad_token is None or tokenizer.pad_token == tokenizer.eos_token:
        tokenizer.pad_token = "<|endoftext|>"

    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.float16,
        bnb_4bit_use_double_quant=True,
    )
    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=bnb_config,
        device_map="auto",
    )
    model = prepare_model_for_kbit_training(model)
    lora_cfg = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_r,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, lora_cfg)

    raw_ds = load_dataset("json", data_files=args.dataset, split="train")
    train_ds = format_chatml(tokenizer, raw_ds)

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_ds,
        dataset_text_field="text",
        max_seq_length=MAX_SEQ_LENGTH,
        args=TrainingArguments(
            output_dir="./checkpoints_lora",
            per_device_train_batch_size=1,
            gradient_accumulation_steps=8,
            num_train_epochs=args.epochs,
            learning_rate=args.lr,
            fp16=True,
            logging_steps=5,
            report_to="none",
        ),
    )
    trainer.train()

    adapter_dir = "./lora_adapter"
    model.save_pretrained(adapter_dir)
    tokenizer.save_pretrained(adapter_dir)

    print("[INFO] Reload base model FP16 dan merge adapter ke safetensors...")
    del model
    torch.cuda.empty_cache()

    from peft import PeftModel
    base_fp16 = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        torch_dtype=torch.float16,
        device_map="cpu",
    )
    merged = PeftModel.from_pretrained(base_fp16, adapter_dir).merge_and_unload()
    out_path = Path(args.output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    merged.save_pretrained(str(out_path), safe_serialization=True)
    tokenizer.save_pretrained(str(out_path))
    print(f"[SELESAI] Model merged 16-bit disimpan di {out_path}")


def main():
    args = parse_args()
    if args.skip_train:
        from transformers import AutoModelForCausalLM
        print(f"[BYPASS] Menyalin {args.base_model} ke {args.output_dir} tanpa training...")
        out_path = Path(args.output_dir)
        out_path.mkdir(parents=True, exist_ok=True)
        tok = AutoTokenizer.from_pretrained(args.base_model)
        mdl = AutoModelForCausalLM.from_pretrained(args.base_model, torch_dtype=torch.float16)
        mdl.save_pretrained(str(out_path), safe_serialization=True)
        tok.save_pretrained(str(out_path))
        return

    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    try:
        import unsloth  # noqa: F401
        run_unsloth_training(args)
    except ImportError:
        run_peft_fallback(args)


if __name__ == "__main__":
    main()`,
        'agen3',
        now - 150000
      ),
      'build_gguf.sh': makeFile(
        'build_gguf.sh',
        `#!/usr/bin/env bash
set -euo pipefail

# Konfigurasi build GGUF untuk ggufforge-mcp-coder-7b
MODEL_NAME="ggufforge-mcp-coder-7b"
MODEL_DIR="\${1:-./merged_model}"
OUT_DIR="\${2:-./gguf_out}"
LLAMA_CPP_DIR="\${LLAMA_CPP_DIR:-./llama.cpp}"
CALIB_FILE="\${OUT_DIR}/calibration_data.txt"
IMATRIX_FILE="\${OUT_DIR}/imatrix.dat"

mkdir -p "\${OUT_DIR}"

# 1. Verifikasi dependensi llama.cpp
CONVERT_SCRIPT="\${LLAMA_CPP_DIR}/convert_hf_to_gguf.py"
BIN_DIR="\${LLAMA_CPP_DIR}/build/bin"

if [[ ! -f "\${CONVERT_SCRIPT}" ]]; then
  echo "[ERROR] Tidak menemukan \${CONVERT_SCRIPT}. Clone & build llama.cpp terlebih dahulu." >&2
  exit 1
fi

QUANTIZE_BIN="\$(command -v llama-quantize || echo "\${BIN_DIR}/llama-quantize")"
IMATRIX_BIN="\$(command -v llama-imatrix || echo "\${BIN_DIR}/llama-imatrix")"

# 2. Konversi HuggingFace safetensors ke F16 GGUF
F16_GGUF="\${OUT_DIR}/\${MODEL_NAME}-f16.gguf"
echo "[1/4] Konversi safetensors 16-bit ke \${F16_GGUF}..."
python3 "\${CONVERT_SCRIPT}" "\${MODEL_DIR}" \\
  --outfile "\${F16_GGUF}" \\
  --outtype f16

# 3. Siapkan teks kalibrasi domain & hitung importance matrix
if [[ ! -f "\${CALIB_FILE}" ]]; then
  echo "[2/4] Membuat teks kalibrasi awal di \${CALIB_FILE}..."
  cat <<'EOF' > "\${CALIB_FILE}"
<|im_start|>system
Anda adalah asisten Coding & MCP yang akurat.<|im_end|>
<|im_start|>user
Buat skema JSON tool MCP untuk pencarian simbol TypeScript di repository.<|im_end|>
<|im_start|>assistant
{"name":"search_symbols","inputSchema":{"type":"object","properties":{"query":{"type":"string"}},"required":["query"]}}<|im_end|>
<|im_start|>user
Jelaskan pencegahan path traversal pada handler Node.js.<|im_end|>
<|im_start|>assistant
Gunakan path.resolve(baseDir, input) dan pastikan hasil diawali baseDir + path.sep.<|im_end|>
EOF
fi

echo "[3/4] Menghitung importance matrix (\${IMATRIX_FILE})..."
"\${IMATRIX_BIN}" \\
  -m "\${F16_GGUF}" \\
  -f "\${CALIB_FILE}" \\
  --chunk 512 \\
  -o "\${IMATRIX_FILE}" \\
  --threads "\$(nproc)"

# 4. Kuantisasi multi-tier
echo "[4/4] Menjalankan kuantisasi Q8_0, Q5_K_M, Q4_K_M, dan IQ4_XS..."
for QUANT in Q8_0 Q5_K_M Q4_K_M IQ4_XS; do
  TARGET="\${OUT_DIR}/\${MODEL_NAME}-\${QUANT}.gguf"
  echo "  -> Membuat \${TARGET}"
  if [[ "\${QUANT}" == IQ* ]]; then
    "\${QUANTIZE_BIN}" --imatrix "\${IMATRIX_FILE}" "\${F16_GGUF}" "\${TARGET}" "\${QUANT}"
  else
    "\${QUANTIZE_BIN}" "\${F16_GGUF}" "\${TARGET}" "\${QUANT}"
  fi
done

echo "[SELESAI] Daftar file GGUF:"
ls -lh "\${OUT_DIR}"/*.gguf`,
        'agen4',
        now - 100000
      ),
      'gguf_forge_cli.py': makeFile(
        'gguf_forge_cli.py',
        `#!/usr/bin/env python3
"""
gguf_forge_cli.py — Orkestrator CLI Python lokal untuk pipeline GGUFForge
Menjalankan convert_hf_to_gguf.py, llama-imatrix, llama-quantize, dan ekspor Modelfile Ollama.
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

MODEL_TEMPLATE = """FROM ./{primary_gguf}

TEMPLATE \"\"\"<|im_start|>system
{{{{ .System }}}}<|im_end|>
<|im_start|>user
{{{{ .Prompt }}}}<|im_end|>
<|im_start|>assistant
\"\"\"

PARAMETER stop "<|im_end|>"
PARAMETER stop "<|endoftext|>"
PARAMETER temperature 0.2
PARAMETER top_p 0.9
PARAMETER num_ctx 8192

SYSTEM \"\"\"Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP). Berikan kode yang aman, bersih, dan JSON tool-call valid.\"\"\"
"""


def find_binary(name: str, llama_cpp_dir: Path) -> str:
    found = shutil.which(name)
    if found:
        return found
    candidate = llama_cpp_dir / "build" / "bin" / name
    if candidate.exists():
        return str(candidate)
    return str(candidate)


def run_cmd(cmd: list[str], dry_run: bool) -> None:
    print(f"$ {' '.join(cmd)}")
    if dry_run:
        return
    subprocess.run(cmd, check=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Orkestrator otomatis konversi safetensors -> GGUF + imatrix + Ollama Modelfile"
    )
    parser.add_argument("--model-name", default="ggufforge-mcp-coder-7b")
    parser.add_argument("--model-dir", default="./merged_model")
    parser.add_argument("--output-dir", default="./gguf_out")
    parser.add_argument("--llama-cpp-dir", default="./llama.cpp")
    parser.add_argument(
        "--quants",
        default="Q8_0,Q5_K_M,Q4_K_M,IQ4_XS",
        help="Daftar kuantisasi dipisah koma",
    )
    parser.add_argument("--imatrix-file", default="")
    parser.add_argument("--calibration-file", default="")
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--skip-convert", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    out_dir = Path(args.output_dir)
    llama_dir = Path(args.llama_cpp_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    f16_gguf = out_dir / f"{args.model_name}-f16.gguf"
    quants = [q.strip().upper() for q in args.quants.split(",") if q.strip()]
    quantize_bin = find_binary("llama-quantize", llama_dir)
    imatrix_bin = find_binary("llama-imatrix", llama_dir)
    convert_py = llama_dir / "convert_hf_to_gguf.py"

    if not args.dry_run and not convert_py.exists() and not args.skip_convert:
        print(f"[ERROR] {convert_py} tidak ditemukan. Gunakan --llama-cpp-dir atau --skip-convert.", file=sys.stderr)
        return 1

    if not args.skip_convert:
        run_cmd(
            [sys.executable, str(convert_py), args.model_dir, "--outfile", str(f16_gguf), "--outtype", "f16"],
            args.dry_run,
        )

    imatrix_path = Path(args.imatrix_file) if args.imatrix_file else out_dir / "imatrix.dat"
    needs_imatrix = any(q.startswith("IQ") for q in quants)

    if needs_imatrix and not args.imatrix_file and args.calibration_file:
        run_cmd(
            [
                imatrix_bin,
                "-m", str(f16_gguf),
                "-f", args.calibration_file,
                "--chunk", "512",
                "-o", str(imatrix_path),
                "--threads", str(args.threads),
            ],
            args.dry_run,
        )

    for quant in quants:
        target = out_dir / f"{args.model_name}-{quant}.gguf"
        cmd = [quantize_bin]
        if quant.startswith("IQ") and (args.dry_run or imatrix_path.exists()):
            cmd.extend(["--imatrix", str(imatrix_path)])
        cmd.extend([str(f16_gguf), str(target), quant])
        run_cmd(cmd, args.dry_run)

    primary_quant = "Q4_K_M" if "Q4_K_M" in quants else quants[0]
    modelfile_path = out_dir / "Modelfile"
    modelfile_content = MODEL_TEMPLATE.format(
        primary_gguf=f"{args.model_name}-{primary_quant}.gguf"
    )
    if args.dry_run:
        print(f"[DRY-RUN] Akan menulis {modelfile_path}")
    else:
        modelfile_path.write_text(modelfile_content, encoding="utf-8")
        print(f"[SELESAI] Modelfile ditulis ke {modelfile_path}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())`,
        'agen4',
        now - 100000
      ),
      Modelfile: makeFile(
        'Modelfile',
        `FROM ./gguf_out/ggufforge-mcp-coder-7b-Q4_K_M.gguf

TEMPLATE """<|im_start|>system
{{ .System }}<|im_end|>
<|im_start|>user
{{ .Prompt }}<|im_end|>
<|im_start|>assistant
"""

PARAMETER stop "<|im_end|>"
PARAMETER stop "<|endoftext|>"
PARAMETER temperature 0.2
PARAMETER top_p 0.9
PARAMETER repeat_penalty 1.05
PARAMETER num_ctx 8192

SYSTEM """Anda adalah asisten rekayasa perangkat lunak dan arsitek Model Context Protocol (MCP). Berikan kode TypeScript/Python yang aman, ringkas, dan panggil tool dalam format JSON valid."""`,
        'agen4',
        now - 100000
      ),
      'README.md': makeFile(
        'README.md',
        `---
license: apache-2.0
base_model: Qwen/Qwen2.5-Coder-7B-Instruct
language:
  - id
  - en
tags:
  - gguf
  - llama.cpp
  - ollama
  - coding
  - mcp
---

# ggufforge-mcp-coder-7b

Model lokal terkuantisasi GGUF untuk kebutuhan **Coding & MCP (Model Context Protocol)**, dioptimalkan untuk perangkat dengan RAM/VRAM **16GB** menggunakan basis \`Qwen/Qwen2.5-Coder-7B-Instruct\`.

## Tabel Kuantisasi & Estimasi Memori (Konteks 8K)

| File | Metode | Est. Bobot | Est. Total (8K KV) | Rekomendasi |
| :--- | :--- | ---: | ---: | :--- |
| \`ggufforge-mcp-coder-7b-f16.gguf\` | FP16 | 15.2 GB | 16.8 GB | Referensi audit perplexity |
| \`ggufforge-mcp-coder-7b-Q8_0.gguf\` | Q8_0 | 8.1 GB | 9.7 GB | Akurasi maksimum |
| \`ggufforge-mcp-coder-7b-Q5_K_M.gguf\` | Q5_K_M | 5.4 GB | 7.0 GB | Coding kompleks / VRAM >= 12GB |
| \`ggufforge-mcp-coder-7b-Q4_K_M.gguf\` | Q4_K_M | 4.6 GB | 6.2 GB | **Rekomendasi utama (16GB)** |
| \`ggufforge-mcp-coder-7b-IQ4_XS.gguf\` | IQ4_XS + imatrix | 4.0 GB | 5.6 GB | Hemat VRAM dengan kalibrasi |

## Cara Menjalankan

### Ollama
\`\`\`bash
ollama create ggufforge-mcp-coder-7b -f Modelfile
ollama run ggufforge-mcp-coder-7b
\`\`\`

### llama.cpp Server
\`\`\`bash
llama-server -m ./gguf_out/ggufforge-mcp-coder-7b-Q4_K_M.gguf -c 8192 --port 8080 -ngl 99
\`\`\`

### LM Studio
Impor file \`ggufforge-mcp-coder-7b-Q4_K_M.gguf\`, pilih preset **ChatML**, dan setel stop string ke \`<|im_end|>\`.

## Evaluasi Perplexity & Benchmark

\`\`\`bash
# Audit perplexity (bandingkan FP16 vs Q4_K_M; target delta PPL < 0.25)
llama-perplexity -m ./gguf_out/ggufforge-mcp-coder-7b-Q4_K_M.gguf -f eval_corpus.txt -c 2048

# Benchmark throughput prompt & token generation
llama-bench -m ./gguf_out/ggufforge-mcp-coder-7b-Q4_K_M.gguf -p 512 -n 128 -ngl 99
\`\`\`

## 5 Soal Uji Regresi Domain (Coding/MCP)

1. **Validasi Skema Tool MCP**: *"Buatkan JSON schema MCP untuk tool \`query_sqlite\` yang hanya mengizinkan perintah SELECT."* — Lulus jika JSON valid & menolak DML/DDL.
2. **Keamanan Path Traversal**: *"Perbaiki fungsi Node.js pembaca file berdasarkan input user."* — Lulus jika menggunakan \`path.resolve\` dan cek boundary \`path.sep\`.
3. **Penghentian EOS Ketat**: *"Jawab satu kalimat: apa fungsi \`stderr\` pada server MCP stdio?"* — Lulus jika berhenti di \`<|im_end|>\` tanpa mengulang prompt.
4. **TypeScript Strict Narrowing**: *"Ubah akses \`obj.items[0].id\` agar aman tanpa \`any\`."* — Lulus jika memakai optional chaining atau type guard eksplisit.
5. **Debug Konversi GGUF**: *"Sebutkan 2 penyebab model hasil merge LoRA berhalusinasi saat diuji di Ollama."* — Lulus jika menyebut mismatch template ChatML/stop token atau EOS/pad token.`,
        'agen5',
        now - 50000
      ),
    },
  },
  {
    id: 'indo-legal-3b',
    label: 'Hukum & Kontrak ID (3B · 8GB RAM)',
    config: {
      modelName: 'nusantara-legal-3b',
      domain: 'Hukum/Kontrak',
      targetRam: '8GB',
      trainingGpu: 'Tanpa Training (Kuantisasi Saja)',
    },
    messages: [
      {
        id: 'legal-u1',
        sender: 'user',
        text: 'Saya tidak punya GPU training. Tolong siapkan paket kuantisasi GGUF untuk model ringkas analisis kontrak & hukum Bahasa Indonesia di laptop RAM 8GB.',
        mentionTarget: 'all',
        createdAt: now - 180000,
      },
      {
        id: 'legal-a1',
        sender: 'agen1',
        summary:
          'Memilih Qwen/Qwen2.5-3B-Instruct (Apache-2.0) dengan kuantisasi Q4_K_M (~2.0 GB) untuk laptop RAM 8GB tanpa GPU training.',
        text: `Karena target perangkat akhir adalah **8GB RAM** dan mode **Tanpa Training (Kuantisasi Saja)**, model dasar paling efisien untuk teks Bahasa Indonesia dan struktur klausul adalah \`Qwen/Qwen2.5-3B-Instruct\`.

- **Lisensi**: Apache-2.0
- **Estimasi Q4_K_M (8K konteks)**: ~2.0 GB bobot + ~0.4 GB KV cache + ~0.5 GB overhead = **~2.9 GB** (sangat lega di sistem 8GB).
- **Alternatif**: \`IQ4_XS\` (~1.8 GB bobot) untuk margin RAM lebih longgar saat membuka dokumen PDF kontrak panjang.`,
        createdAt: now - 150000,
      },
      {
        id: 'legal-a4',
        sender: 'agen4',
        summary:
          'Menyiapkan pipeline CPU-friendly convert_hf_to_gguf.py, imatrix, kuantisasi Q4_K_M / IQ4_XS, dan Modelfile Bahasa Indonesia.',
        text: `Seluruh skrip \`build_gguf.sh\`, \`gguf_forge_cli.py\`, dan \`Modelfile\` disetel langsung ke mode kuantisasi \`nusantara-legal-3b\` dengan parameter suhu rendah (\`temperature 0.1\`) agar ringkasan klausul konsisten.

*File tersimpan ke explorer: \`build_gguf.sh\`, \`gguf_forge_cli.py\`, \`Modelfile\`*`,
        filesUpdated: ['build_gguf.sh', 'gguf_forge_cli.py', 'Modelfile'],
        createdAt: now - 110000,
      },
    ],
    files: {
      'dataset_sample.jsonl': makeFile(
        'dataset_sample.jsonl',
        `{"messages":[{"role":"system","content":"Anda adalah analis kontrak Bahasa Indonesia. Soroti risiko klausul secara objektif dan tambahkan pengingat bahwa ini bukan nasihat hukum resmi."},{"role":"user","content":"Periksa klausul: 'Pihak Kedua wajib membayar denda 10% per hari keterlambatan tanpa batas maksimum.'"},{"role":"assistant","content":"Risiko tinggi: denda keterlambatan 10% per hari bersifat eksponensial dan tidak memiliki batas atas (cap). Disarankan menegosiasikan batas maksimum (mis. 5% dari nilai kontrak) serta definisi force majeure."}]}
{"messages":[{"role":"system","content":"Anda adalah analis kontrak Bahasa Indonesia."},{"role":"user","content":"Apa poin wajib dalam klausul kerahasiaan (NDA)?"},{"role":"assistant","content":"Poin inti NDA: (1) definisi informasi rahasia, (2) pengecualian informasi publik, (3) jangka waktu kewajiban kerahasiaan, (4) tujuan penggunaan terbatas, dan (5) mekanisme penyelesaian sengketa."}]}`,
        'agen2',
        now - 130000
      ),
      'train_and_merge.py': makeFile(
        'train_and_merge.py',
        `#!/usr/bin/env python3
"""
Mode Tanpa Training (Kuantisasi Saja) — nusantara-legal-3b
Mengunduh/menyalin bobot safetensors 16-bit langsung di CPU untuk konversi GGUF.
"""
from pathlib import Path
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

BASE_MODEL = "Qwen/Qwen2.5-3B-Instruct"
OUTPUT_DIR = Path("./merged_model")


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"[BYPASS] Mengunduh {BASE_MODEL} (CPU mode, tanpa training)...")
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    model = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL,
        torch_dtype=torch.float16,
        device_map="cpu",
    )
    model.save_pretrained(str(OUTPUT_DIR), safe_serialization=True)
    tokenizer.save_pretrained(str(OUTPUT_DIR))
    print(f"[SELESAI] Safetensors 16-bit siap dikonversi di {OUTPUT_DIR}")


if __name__ == "__main__":
    main()`,
        'agen3',
        now - 120000
      ),
      'build_gguf.sh': makeFile(
        'build_gguf.sh',
        `#!/usr/bin/env bash
set -euo pipefail

MODEL_NAME="nusantara-legal-3b"
MODEL_DIR="\${1:-./merged_model}"
OUT_DIR="\${2:-./gguf_out}"
LLAMA_CPP_DIR="\${LLAMA_CPP_DIR:-./llama.cpp}"

mkdir -p "\${OUT_DIR}"
F16_GGUF="\${OUT_DIR}/\${MODEL_NAME}-f16.gguf"

python3 "\${LLAMA_CPP_DIR}/convert_hf_to_gguf.py" "\${MODEL_DIR}" --outfile "\${F16_GGUF}" --outtype f16

for QUANT in Q8_0 Q5_K_M Q4_K_M; do
  llama-quantize "\${F16_GGUF}" "\${OUT_DIR}/\${MODEL_NAME}-\${QUANT}.gguf" "\${QUANT}"
done

ls -lh "\${OUT_DIR}"/*.gguf`,
        'agen4',
        now - 110000
      ),
      'gguf_forge_cli.py': makeFile(
        'gguf_forge_cli.py',
        `#!/usr/bin/env python3
"""Orkestrator CLI ringan untuk kuantisasi CPU nusantara-legal-3b."""
import argparse
import subprocess
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model-dir", default="./merged_model")
    parser.add_argument("--output-dir", default="./gguf_out")
    parser.add_argument("--llama-cpp-dir", default="./llama.cpp")
    parser.add_argument("--quants", default="Q5_K_M,Q4_K_M")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    out = Path(args.output_dir)
    out.mkdir(parents=True, exist_ok=True)
    f16 = out / "nusantara-legal-3b-f16.gguf"

    cmds = [
        [sys.executable, str(Path(args.llama_cpp_dir) / "convert_hf_to_gguf.py"), args.model_dir, "--outfile", str(f16), "--outtype", "f16"]
    ]
    for q in [x.strip().upper() for x in args.quants.split(",") if x.strip()]:
        cmds.append(["llama-quantize", str(f16), str(out / f"nusantara-legal-3b-{q}.gguf"), q])

    for cmd in cmds:
        print("$", " ".join(cmd))
        if not args.dry_run:
            subprocess.run(cmd, check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())`,
        'agen4',
        now - 110000
      ),
      Modelfile: makeFile(
        'Modelfile',
        `FROM ./gguf_out/nusantara-legal-3b-Q4_K_M.gguf

TEMPLATE """<|im_start|>system
{{ .System }}<|im_end|>
<|im_start|>user
{{ .Prompt }}<|im_end|>
<|im_start|>assistant
"""

PARAMETER stop "<|im_end|>"
PARAMETER stop "<|endoftext|>"
PARAMETER temperature 0.1
PARAMETER num_ctx 8192

SYSTEM """Anda adalah analis dokumen hukum dan kontrak Bahasa Indonesia. Identifikasi risiko klausul secara terstruktur dan selalu sertakan catatan bahwa analisis ini bukan nasihat hukum resmi."""`,
        'agen4',
        now - 110000
      ),
      'README.md': makeFile(
        'README.md',
        `---
license: apache-2.0
base_model: Qwen/Qwen2.5-3B-Instruct
language:
  - id
tags:
  - gguf
  - hukum
  - kontrak
  - ollama
---

# nusantara-legal-3b

Model ringkas Bahasa Indonesia untuk telaah awal kontrak pada laptop RAM **8GB** (tanpa GPU diskrit).

## Uji Cepat
\`\`\`bash
ollama create nusantara-legal-3b -f Modelfile
ollama run nusantara-legal-3b
\`\`\`

## 5 Soal Uji Regresi Domain
1. Identifikasi risiko denda harian tanpa batas maksimum (*cap*).
2. Ringkas kewajiban pihak pertama & kedua dari draf perjanjian jasa.
3. Deteksi ketiadaan klausul *force majeure*.
4. Periksa definisi informasi rahasia pada draf NDA.
5. Pastikan model berhenti di \`<|im_end|>\` dan tidak memalsukan nomor pasal UU.`,
        'agen5',
        now - 100000
      ),
    },
  },
];
