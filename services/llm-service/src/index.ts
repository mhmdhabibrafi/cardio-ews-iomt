import * as crypto from 'crypto';
import * as dotenv from 'dotenv';
import {
  AlertRecord,
  AlertSeverity,
  LlmAuditRecord,
  LlmExplanationResponse,
} from '@cardio-ews/shared-types';
import { LlmExplanationResponseSchema } from '@cardio-ews/validation';

dotenv.config();

export interface LlmServiceConfig {
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
  enabled?: boolean;
}

export class LocalLlmService {
  private baseUrl: string;
  private model: string;
  private timeoutMs: number;
  private enabled: boolean;

  constructor(config?: LlmServiceConfig) {
    this.baseUrl = config?.baseUrl || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    this.model = config?.model || process.env.OLLAMA_MODEL || 'llama3.2:3b';
    this.timeoutMs = config?.timeoutMs || parseInt(process.env.LLM_TIMEOUT_MS || '15000', 10);
    this.enabled = config?.enabled ?? (process.env.LLM_ENABLED === 'true');
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public async explainAlert(alert: AlertRecord): Promise<{ response: LlmExplanationResponse; audit: LlmAuditRecord }> {
    const startTime = Date.now();
    const systemPrompt =
      'Anda adalah komponen penjelasan untuk prototipe sistem monitoring kardiovaskular berbasis data simulasi. ' +
      'Gunakan hanya data dan hasil Rule Engine yang diberikan. ' +
      'Jangan membuat diagnosis, keputusan terapi, atau rekomendasi klinis definitif. ' +
      'Jangan mengubah status peringatan. ' +
      'Jelaskan parameter, tren, keterbatasan data, serta aturan yang terpicu secara ringkas dan objektif dalam bahasa Indonesia.';

    const userPrompt = JSON.stringify({
      subjectId: alert.subjectId,
      severity: alert.severity,
      triggeredRules: alert.triggeredRules,
      vitalsSnapshot: alert.vitalsSnapshot,
      instructions: 'Format output harus mematuhi JSON schema dengan properti summary, severity, observations, triggeredRules, limitations, disclaimer.',
    });

    const inputHash = crypto.createHash('sha256').update(systemPrompt + userPrompt).digest('hex');

    // If LLM is disabled, return high-quality deterministic fallback immediately
    if (!this.enabled) {
      const fallbackResponse = this.generateDeterministicFallback(alert);
      const latencyMs = Date.now() - startTime;
      const audit: LlmAuditRecord = {
        id: crypto.randomUUID(),
        alertId: alert.id,
        modelName: 'deterministic-fallback',
        modelVersion: '1.0.0',
        promptVersion: '1.0',
        inputHash,
        outputJson: fallbackResponse,
        validationStatus: 'FALLBACK_GENERATED',
        latencyMs,
        createdAt: new Date().toISOString(),
      };
      return { response: fallbackResponse, audit };
    }

    // Call Ollama API
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt: `${systemPrompt}\n\nInput Data:\n${userPrompt}\n\nJawab HANYA dalam JSON valid:`,
          format: 'json',
          stream: false,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        throw new Error(`Ollama returned status ${res.status}`);
      }

      const data: any = await res.json();
      const rawText = data.response;
      const parsedJson = JSON.parse(rawText);

      // Enforce that severity matches Rule Engine severity strictly
      parsedJson.severity = alert.severity;

      // Validate schema with Zod
      const validated = LlmExplanationResponseSchema.parse(parsedJson);
      const latencyMs = Date.now() - startTime;

      const audit: LlmAuditRecord = {
        id: crypto.randomUUID(),
        alertId: alert.id,
        modelName: this.model,
        modelVersion: 'ollama-local',
        promptVersion: '1.0',
        inputHash,
        outputJson: validated,
        validationStatus: 'VALID',
        latencyMs,
        createdAt: new Date().toISOString(),
      };

      return { response: validated, audit };
    } catch (err) {
      console.warn(`[LLM Service] Ollama inference failed/timed out (${(err as Error).message}). Using deterministic fallback.`);
      const fallbackResponse = this.generateDeterministicFallback(alert);
      const latencyMs = Date.now() - startTime;
      const audit: LlmAuditRecord = {
        id: crypto.randomUUID(),
        alertId: alert.id,
        modelName: 'deterministic-fallback',
        modelVersion: '1.0.0',
        promptVersion: '1.0',
        inputHash,
        outputJson: fallbackResponse,
        validationStatus: 'FALLBACK_GENERATED',
        latencyMs,
        createdAt: new Date().toISOString(),
      };
      return { response: fallbackResponse, audit };
    }
  }

  public generateDeterministicFallback(alert: AlertRecord): LlmExplanationResponse {
    const observations = alert.triggeredRules.map((r) => ({
      metric: r.parameter,
      status: r.severity,
      detail: r.rationale,
    }));

    let summary = `Terdeteksi peringatan kondisi ${alert.severity} pada subjek ${alert.subjectId}.`;
    if (alert.severity === 'CRITICAL') {
      summary = `Peringatan KRITIS pada subjek ${alert.subjectId}. Terjadi anomali fisiologis signifikan yang memerlukan perhatian operator.`;
    } else if (alert.severity === 'WARNING') {
      summary = `Peringatan WASPADA pada subjek ${alert.subjectId}. Parameter tanda vital melampaui ambang batas normal simulasi.`;
    } else if (alert.severity === 'DATA_UNRELIABLE') {
      summary = `Data telemetri subjek ${alert.subjectId} tidak dapat diandalkan karena kualitas sinyal rendah atau sadapan lepas.`;
    } else if (alert.severity === 'DISCONNECTED') {
      summary = `Koneksi perangkat subjek ${alert.subjectId} terputus dari jaringan.`;
    }

    return {
      summary,
      severity: alert.severity, // STRICTLY from Rule Engine
      observations,
      triggeredRules: alert.triggeredRules.map((r) => r.ruleId),
      limitations: [
        'Penjelasan dihasilkan secara deterministik dari konfigurasi Rule Engine.',
        'Sistem beroperasi pada data simulasi virtual IoMT dan belum divalidasi pada subjek klinis nyata.',
      ],
      disclaimer: 'PROTOTIPE PENELITIAN. DATA SIMULASI. BUKAN REKOMENDASI DIAGNOSTIK MEDIS.',
    };
  }
}
