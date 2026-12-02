export type VoiceOption = "Kore" | "Zephyr" | "Puck";

class NarrationAudioEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private inFlight = new Map<string, Promise<AudioBuffer | null>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;
  private gainNode: GainNode | null = null;
  private muted = false;
  private playbackRate = 1;
  private lastError: string | null = null;

  public getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.muted ? 0 : 1;
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getStreamDestination(): MediaStreamAudioDestinationNode {
    const ctx = this.getContext();
    if (!this.destinationNode) {
      this.destinationNode = ctx.createMediaStreamDestination();
    }
    return this.destinationNode;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : 1;
    }
    if (muted && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.activeSource) {
      this.activeSource.playbackRate.value = rate;
    }
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public stop() {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.activeSource = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public async loadSceneBuffer(
    sceneId: string,
    text: string,
    voiceName: VoiceOption = "Kore"
  ): Promise<AudioBuffer | null> {
    const cacheKey = `${voiceName}:${sceneId}:${text}`;
    const existing = this.bufferCache.get(cacheKey);
    if (existing) {
      return existing;
    }
    const pending = this.inFlight.get(cacheKey);
    if (pending) {
      return pending;
    }

    const promise = (async () => {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sceneId, text, voiceName }),
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          this.lastError =
            errJson.error || `Layanan narasi mengembalikan status ${res.status}`;
          return null;
        }

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.audioBase64) {
          this.lastError = "Data audio tidak ditemukan.";
          return null;
        }

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        const ctx = this.getContext();
        const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
        this.bufferCache.set(cacheKey, decoded);
        this.lastError = null;
        return decoded;
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : "Gagal memuat narasi suara.";
        return null;
      } finally {
        this.inFlight.delete(cacheKey);
      }
    })();

    this.inFlight.set(cacheKey, promise);
    return promise;
  }

  public async playScene(
    sceneId: string,
    text: string,
    voiceName: VoiceOption,
    options?: { connectToStream?: boolean; onEnded?: () => void }
  ): Promise<{ usedFallback: boolean; durationSec: number | null }> {
    this.stop();
    const buffer = await this.loadSceneBuffer(sceneId, text, voiceName);

    if (buffer) {
      const ctx = this.getContext();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = this.playbackRate;

      if (this.gainNode) {
        source.connect(this.gainNode);
      } else {
        source.connect(ctx.destination);
      }

      if (options?.connectToStream) {
        const dest = this.getStreamDestination();
        source.connect(dest);
      }

      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
        }
        options?.onEnded?.();
      };

      this.activeSource = source;
      source.start(0);
      return { usedFallback: false, durationSec: buffer.duration };
    }

    // Fallback to Web Speech API if TTS API unavailable
    if (
      !this.muted &&
      !options?.connectToStream &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = this.playbackRate;
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith("id")
      );
      if (idVoice) {
        utterance.voice = idVoice;
      }
      utterance.onend = () => {
        options?.onEnded?.();
      };
      window.speechSynthesis.speak(utterance);
      return { usedFallback: true, durationSec: null };
    }

    return { usedFallback: true, durationSec: null };
  }
}

export const narrationEngine = new NarrationAudioEngine();
