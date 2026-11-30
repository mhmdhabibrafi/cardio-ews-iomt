// Web Audio API Telemetry Synthesizer for Cardio-EWS
// Provides hospital-grade auditory feedback (QRS beep modulated by SpO2, and Crisis Alarm)

class AudioTelemetryService {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private alarmInterval: NodeJS.Timeout | null = null;
  private isAlarmActive: boolean = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.alarmInterval) {
      this.stopAlarm();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Medical QRS Beep: Short pitch-modulated sine tone.
   * Pitch varies slightly based on SpO2 (Medical monitor convention: higher SpO2 = higher pitch).
   */
  public playQrsBeep(spO2: number = 98) {
    if (this.isMuted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Base frequency 800 Hz at 98% SpO2, descending with desaturation
      const baseFreq = 600 + (Math.max(70, Math.min(100, spO2)) - 70) * 10;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

      // Fast 45ms percussive blip with exponential decay
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // AudioContext policy handled gracefully
    }
  }

  /**
   * Dual-tone medical warning/critical alarm chime
   */
  public playAlarmTone(severity: 'CRITICAL' | 'WARNING' = 'CRITICAL') {
    if (this.isMuted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freq1 = severity === 'CRITICAL' ? 987.77 : 659.25; // B5 or E5
      const freq2 = severity === 'CRITICAL' ? 880.00 : 587.33; // A5 or D5

      // Note 1
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq1, now);
      gain1.gain.setValueAtTime(0.08, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.13);

      // Note 2
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq2, now + 0.14);
      gain2.gain.setValueAtTime(0.08, now + 0.14);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.14);
      osc2.stop(now + 0.29);
    } catch {}
  }

  /**
   * Start recurring alarm tone if a critical unacknowledged alert is active
   */
  public startAlarmLoop(severity: 'CRITICAL' | 'WARNING' = 'CRITICAL') {
    if (this.isAlarmActive || this.isMuted) return;
    this.isAlarmActive = true;
    this.playAlarmTone(severity);
    this.alarmInterval = setInterval(() => {
      if (this.isMuted) {
        this.stopAlarm();
        return;
      }
      this.playAlarmTone(severity);
    }, 4000);
  }

  public stopAlarm() {
    this.isAlarmActive = false;
    if (this.alarmInterval) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
  }
}

export const audioTelemetry = new AudioTelemetryService();
