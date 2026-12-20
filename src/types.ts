export type AgentId = 'agen1' | 'agen2' | 'agen3' | 'agen4' | 'agen5';

export type MentionTarget = 'all' | AgentId;

export type DomainType =
  | 'Coding/MCP'
  | 'Bahasa Indonesia'
  | 'Hukum/Kontrak'
  | 'Keuangan'
  | 'General';

export type TargetRamType = '8GB' | '16GB' | '32GB+';

export type TrainingGpuType =
  | 'Tanpa Training (Kuantisasi Saja)'
  | 'Colab T4 16GB'
  | 'RTX 3090/4090 24GB';

export type EndpointProvider = 'gemini' | 'local';

export interface EndpointConfig {
  provider: EndpointProvider;
  localBaseUrl: string;
  localModel: string;
  localApiKey: string;
}

export interface ProjectConfig {
  modelName: string;
  domain: DomainType;
  targetRam: TargetRamType;
  trainingGpu: TrainingGpuType;
}

export interface AgentMeta {
  id: AgentId;
  mention: string;
  shortLabel: string;
  name: string;
  role: string;
  description: string;
  avatarCode: string;
  primaryFiles: string[];
  accentText: string;
  accentBg: string;
  accentBorder: string;
  dotColor: string;
}

export interface ArtifactFile {
  filename: string;
  content: string;
  language: 'jsonl' | 'python' | 'bash' | 'dockerfile' | 'markdown' | 'text';
  updatedBy: AgentId;
  updatedAt: number;
  version: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | AgentId;
  text: string;
  summary?: string;
  mentionTarget?: MentionTarget;
  filesUpdated?: string[];
  createdAt: number;
  isStreaming?: boolean;
  isError?: boolean;
  providerUsed?: EndpointProvider;
  modelLabel?: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  config: ProjectConfig;
  messages: ChatMessage[];
  files: Record<string, ArtifactFile>;
}
