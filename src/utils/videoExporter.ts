import type { StoryboardScene } from "../data/storyboard";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  renderStoryboardFrame,
} from "./canvasRenderer";
import { preloadAllMediaAssets } from "./mediaAssets";
import { narrationEngine, type VoiceOption } from "./narrationAudio";

export interface ExportProgress {
  sceneIndex: number;
  totalScenes: number;
  sceneCode: string;
  percent: number;
  stage: "preparing" | "recording" | "finalizing";
}

export async function exportStoryboardToWebM(
  scenes: StoryboardScene[],
  voiceName: VoiceOption,
  showCaptions: boolean,
  onProgress: (progress: ExportProgress) => void,
  signal: AbortSignal
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Kanvas video tidak dapat diinisialisasi.");
  }

  await preloadAllMediaAssets();

  // Pre-load TTS buffers for scenes so recording runs smoothly
  for (let i = 0; i < scenes.length; i++) {
    if (signal.aborted) throw new Error("Ekspor video dibatalkan.");
    onProgress({
      sceneIndex: i,
      totalScenes: scenes.length,
      sceneCode: scenes[i].code,
      percent: Math.round(((i + 0.5) / scenes.length) * 20),
      stage: "preparing",
    });
    await narrationEngine.loadSceneBuffer(
      scenes[i].id,
      scenes[i].narrationText,
      voiceName
    );
  }

  const videoStream = canvas.captureStream(30);
  const audioDest = narrationEngine.getStreamDestination();
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const preferredTypes = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const mimeType =
    preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) ||
    "video/webm";

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error("Terjadi kesalahan saat merekam video."));
    };
  });

  recorder.start(250);

  try {
    for (let i = 0; i < scenes.length; i++) {
      if (signal.aborted) {
        recorder.stop();
        narrationEngine.stop();
        throw new Error("Ekspor video dibatalkan.");
      }

      const scene = scenes[i];
      const audioRes = await narrationEngine.playScene(
        scene.id,
        scene.narrationText,
        voiceName,
        { connectToStream: true }
      );

      const durationMs =
        Math.max(
          scene.durationSec,
          audioRes.durationSec ? audioRes.durationSec + 0.8 : scene.durationSec
        ) * 1000;

      const startTime = performance.now();

      await new Promise<void>((resolveScene) => {
        const tick = () => {
          if (signal.aborted) {
            resolveScene();
            return;
          }
          const elapsed = performance.now() - startTime;
          const progress = Math.min(1, elapsed / durationMs);

          renderStoryboardFrame(ctx, scene, progress, {
            showCaptions,
            revealQuizAnswer: progress > 0.55,
          });

          const overallPercent =
            20 +
            Math.round(((i + progress) / scenes.length) * 76);

          onProgress({
            sceneIndex: i,
            totalScenes: scenes.length,
            sceneCode: scene.code,
            percent: Math.min(96, overallPercent),
            stage: "recording",
          });

          if (elapsed >= durationMs) {
            resolveScene();
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      });
    }

    narrationEngine.stop();
    onProgress({
      sceneIndex: scenes.length - 1,
      totalScenes: scenes.length,
      sceneCode: "H16",
      percent: 98,
      stage: "finalizing",
    });

    recorder.stop();
    return await stopPromise;
  } catch (err) {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    narrationEngine.stop();
    throw err;
  }
}
