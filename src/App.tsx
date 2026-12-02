import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Captions,
  Download,
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  STORYBOARD_META,
  STORYBOARD_SCENES,
  TOTAL_DURATION_SEC,
} from "./data/storyboard";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type InteractiveModelMode,
  renderStoryboardFrame,
} from "./utils/canvasRenderer";
import {
  preloadAllMediaAssets,
  subscribeMediaLoaded,
} from "./utils/mediaAssets";
import { narrationEngine, type VoiceOption } from "./utils/narrationAudio";
import {
  exportStoryboardToWebM,
  type ExportProgress,
} from "./utils/videoExporter";
import { InteractiveControls } from "./components/InteractiveControls";

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function App() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [voiceName, setVoiceName] = useState<VoiceOption>("Kore");
  const [rightTab, setRightTab] = useState<"scenes" | "transcript">("scenes");

  // Interactive states inside storyboard scenes
  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(
    null
  );
  const [quizChecked, setQuizChecked] = useState(false);
  const [interactiveNumerator, setInteractiveNumerator] = useState(3);
  const [interactiveDenominator, setInteractiveDenominator] = useState(4);
  const [interactiveDivisor, setInteractiveDivisor] = useState(2);
  const [interactiveModelMode, setInteractiveModelMode] =
    useState<InteractiveModelMode>("pizza");
  const [mediaRevision, setMediaRevision] = useState(0);

  // Export modal state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState<"full" | "core">("core");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null
  );
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const sceneDurationOverrideRef = useRef<number | null>(null);

  const currentScene = STORYBOARD_SCENES[sceneIndex];

  // Precompute cumulative start times for global timeline scrubbing
  const sceneStartTimes = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const s of STORYBOARD_SCENES) {
      starts.push(acc);
      acc += s.durationSec;
    }
    return starts;
  }, []);

  const globalElapsedSec =
    sceneStartTimes[sceneIndex] + sceneProgress * currentScene.durationSec;

  const currentCaptionText = useMemo(() => {
    const cue =
      currentScene.captions.find(
        (c) => sceneProgress >= c.startRatio && sceneProgress <= c.endRatio
      ) ?? currentScene.captions[currentScene.captions.length - 1];
    return cue?.text ?? currentScene.screenText;
  }, [currentScene, sceneProgress]);

  const jumpToSceneIndex = useCallback(
    (idx: number, autoPlay?: boolean) => {
      const clamped = Math.max(0, Math.min(STORYBOARD_SCENES.length - 1, idx));
      narrationEngine.stop();
      sceneDurationOverrideRef.current = null;
      setSceneIndex(clamped);
      setSceneProgress(0);
      setSelectedQuizOption(null);
      setQuizChecked(false);
      if (typeof autoPlay === "boolean") {
        setIsPlaying(autoPlay);
      }
    },
    []
  );

  const jumpToSceneId = useCallback(
    (sceneId: string) => {
      const idx = STORYBOARD_SCENES.findIndex((s) => s.id === sceneId);
      if (idx >= 0) {
        jumpToSceneIndex(idx);
      }
    },
    [jumpToSceneIndex]
  );

  // Preload classroom backdrop & food photos and trigger canvas redraw when ready
  useEffect(() => {
    const unsub = subscribeMediaLoaded(() => {
      setMediaRevision((r) => r + 1);
    });
    void preloadAllMediaAssets();
    return unsub;
  }, []);

  // Sync mute & speed with audio engine
  useEffect(() => {
    narrationEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    narrationEngine.setPlaybackRate(playbackSpeed);
  }, [playbackSpeed]);

  // Play narration when entering a scene while playing
  useEffect(() => {
    if (!isPlaying) {
      narrationEngine.stop();
      return;
    }

    let cancelled = false;
    const active = STORYBOARD_SCENES[sceneIndex];

    void (async () => {
      const res = await narrationEngine.playScene(
        active.id,
        active.narrationText,
        voiceName
      );
      if (cancelled) return;
      if (res.durationSec && res.durationSec > active.durationSec) {
        sceneDurationOverrideRef.current = res.durationSec + 0.6;
      } else {
        sceneDurationOverrideRef.current = null;
      }
      const err = narrationEngine.getLastError();
      setTtsNotice(err ? "Menggunakan suara browser (TTS server tidak aktif)." : null);

      // Prefetch next scene audio seamlessly
      const next = STORYBOARD_SCENES[sceneIndex + 1];
      if (next) {
        void narrationEngine.loadSceneBuffer(
          next.id,
          next.narrationText,
          voiceName
        );
      }
    })();

    return () => {
      cancelled = true;
      narrationEngine.stop();
    };
  }, [isPlaying, sceneIndex, voiceName]);

  // Animation loop for video playback
  useEffect(() => {
    if (!isPlaying) {
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;

    const step = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dtSec = ((now - lastFrameTimeRef.current) / 1000) * playbackSpeed;
      lastFrameTimeRef.current = now;

      const targetDuration =
        sceneDurationOverrideRef.current ?? currentScene.durationSec;

      setSceneProgress((prev) => {
        const next = prev + dtSec / targetDuration;
        if (next >= 1) {
          if (sceneIndex < STORYBOARD_SCENES.length - 1) {
            sceneDurationOverrideRef.current = null;
            setSceneIndex((idx) => idx + 1);
            setSelectedQuizOption(null);
            setQuizChecked(false);
            return 0;
          } else {
            setIsPlaying(false);
            return 1;
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed, currentScene.durationSec, sceneIndex]);

  // Render current frame onto 1280x720 HD canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderStoryboardFrame(ctx, currentScene, sceneProgress, {
      showCaptions,
      revealQuizAnswer: quizChecked || (isPlaying && sceneProgress > 0.55),
      selectedQuizOption,
      interactiveNumerator,
      interactiveDenominator,
      interactiveDivisor,
      interactiveModelMode,
    });
  }, [
    currentScene,
    sceneProgress,
    showCaptions,
    quizChecked,
    isPlaying,
    selectedQuizOption,
    interactiveNumerator,
    interactiveDenominator,
    interactiveDivisor,
    interactiveModelMode,
    mediaRevision,
  ]);

  const handleScrub = (targetSeconds: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC, targetSeconds));
    let foundIdx = 0;
    for (let i = 0; i < STORYBOARD_SCENES.length; i++) {
      const start = sceneStartTimes[i];
      const end = start + STORYBOARD_SCENES[i].durationSec;
      if (clamped >= start && clamped <= end) {
        foundIdx = i;
        break;
      }
    }
    const localProgress =
      (clamped - sceneStartTimes[foundIdx]) /
      STORYBOARD_SCENES[foundIdx].durationSec;
    if (foundIdx !== sceneIndex) {
      narrationEngine.stop();
      setSceneIndex(foundIdx);
      setSelectedQuizOption(null);
      setQuizChecked(false);
    }
    setSceneProgress(Math.max(0, Math.min(1, localProgress)));
  };

  const handleTogglePlay = () => {
    if (!isPlaying && sceneIndex === STORYBOARD_SCENES.length - 1 && sceneProgress >= 0.99) {
      jumpToSceneIndex(0, true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleFullscreen = () => {
    const el = stageWrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  const handleOpenExportDialog = () => {
    setIsPlaying(false);
    narrationEngine.stop();
    setExportError(null);
    setExportOpen(true);
  };

  const handleStartExport = async () => {
    setExportError(null);
    if (exportedUrl) {
      URL.revokeObjectURL(exportedUrl);
      setExportedUrl(null);
    }

    const targetScenes =
      exportScope === "core"
        ? STORYBOARD_SCENES.filter((s) =>
            ["H05", "H06", "H07", "H08", "H09", "H10"].includes(s.id)
          )
        : STORYBOARD_SCENES;

    const controller = new AbortController();
    exportAbortRef.current = controller;
    setIsExporting(true);
    setExportProgress({
      sceneIndex: 0,
      totalScenes: targetScenes.length,
      sceneCode: targetScenes[0].code,
      percent: 1,
      stage: "preparing",
    });

    try {
      const blob = await exportStoryboardToWebM(
        targetScenes,
        voiceName,
        showCaptions,
        (prog) => setExportProgress(prog),
        controller.signal
      );
      const url = URL.createObjectURL(blob);
      setExportedUrl(url);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Gagal mengekspor video."
      );
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
    setIsExporting(false);
    setExportOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-amber-200/80 bg-white/95 backdrop-blur-xs px-6 py-3.5">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8">
          <a
            href="#panggung-video"
            onClick={(e) => {
              e.preventDefault();
              jumpToSceneId("H01");
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Pecahan VI
          </a>

          <nav
            aria-label="Navigasi Bab Storyboard"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => jumpToSceneId("H01")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pembukaan
            </button>
            <button
              type="button"
              onClick={() => jumpToSceneId("H05")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Materi Inti
            </button>
            <button
              type="button"
              onClick={() => jumpToSceneId("H11")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Kuis
            </button>
            <button
              type="button"
              onClick={() => jumpToSceneId("H14")}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Refleksi
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenExportDialog}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Unduh Video
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="panggung-video"
        className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-6"
      >
        {/* Clean Unboxed Header Context */}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 text-balance sm:text-3xl">
              {STORYBOARD_META.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {STORYBOARD_META.subtitle} · {STORYBOARD_META.author} ·{" "}
              {STORYBOARD_META.school}
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            16 Adegan (H01–H16) · Total {formatTime(TOTAL_DURATION_SEC)}
          </div>
        </div>

        {/* Two-Zone Educational Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Primary Zone: HD Video Canvas + Transport + Scene Interactive Bar */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div
              ref={stageWrapperRef}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900"
            >
              <div className="relative aspect-video w-full bg-slate-900">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Video Transport Controls */}
              <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 text-slate-100">
                {/* Timeline Scrubber */}
                <div className="mb-2.5 flex items-center gap-3">
                  <span className="font-mono text-xs text-slate-300 tabular-nums w-12">
                    {formatTime(globalElapsedSec)}
                  </span>
                  <input
                    type="range"
                    aria-label="Garis waktu video"
                    min={0}
                    max={TOTAL_DURATION_SEC}
                    step={0.1}
                    value={globalElapsedSec}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-sky-500"
                  />
                  <span className="font-mono text-xs text-slate-400 tabular-nums w-12 text-right">
                    {formatTime(TOTAL_DURATION_SEC)}
                  </span>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          Jeda
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          Putar Video
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToSceneIndex(sceneIndex - 1)}
                      disabled={sceneIndex === 0}
                      aria-label="Adegan sebelumnya"
                      className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-40"
                    >
                      <SkipBack className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToSceneIndex(sceneIndex + 1)}
                      disabled={sceneIndex === STORYBOARD_SCENES.length - 1}
                      aria-label="Adegan berikutnya"
                      className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-40"
                    >
                      <SkipForward className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <span className="ml-1 hidden font-mono text-xs text-slate-300 sm:inline whitespace-nowrap">
                      {currentScene.code} · {currentScene.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? "Aktifkan suara" : "Bisukan suara"}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      {isMuted ? (
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isMuted ? "Bisu" : "Narasi"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCaptions((c) => !c)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        showCaptions
                          ? "border-sky-500 bg-sky-950/60 text-sky-200"
                          : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      <Captions className="h-3.5 w-3.5" aria-hidden="true" />
                      Takarir
                    </button>

                    <select
                      aria-label="Kecepatan putar"
                      value={playbackSpeed}
                      onChange={(e) =>
                        setPlaybackSpeed(
                          Number(e.target.value) as 0.75 | 1 | 1.25
                        )
                      }
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none"
                    >
                      <option value={0.75}>0.75x</option>
                      <option value={1}>1x</option>
                      <option value={1.25}>1.25x</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleFullscreen}
                      aria-label="Layar penuh"
                      className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
                    >
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {ttsNotice && (
              <p className="text-xs text-slate-500">{ttsNotice}</p>
            )}

            {/* Contextual Scene Interactive Controls */}
            <InteractiveControls
              scene={currentScene}
              onJumpToScene={jumpToSceneId}
              selectedOption={selectedQuizOption}
              onSelectOption={setSelectedQuizOption}
              quizChecked={quizChecked}
              onCheckQuiz={setQuizChecked}
              numerator={interactiveNumerator}
              denominator={interactiveDenominator}
              divisor={interactiveDivisor}
              onChangeFraction={(num, den, div) => {
                setInteractiveNumerator(num);
                setInteractiveDenominator(den);
                setInteractiveDivisor(div);
              }}
              modelMode={interactiveModelMode}
              onChangeModelMode={setInteractiveModelMode}
            />
          </div>

          {/* Right Secondary Zone: Scene Playlist & Transcript Deck */}
          <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white lg:col-span-4">
            <div className="flex items-center justify-between border-b border-slate-200 p-3">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setRightTab("scenes")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    rightTab === "scenes"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Daftar Adegan
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("transcript")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    rightTab === "transcript"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Transkrip & Catatan
                </button>
              </div>

              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>Suara</span>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value as VoiceOption)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none"
                >
                  <option value="Kore">Kore</option>
                  <option value="Zephyr">Zephyr</option>
                  <option value="Puck">Puck</option>
                </select>
              </label>
            </div>

            {rightTab === "scenes" ? (
              <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto p-2">
                {STORYBOARD_SCENES.map((scene, idx) => {
                  const isActive = idx === sceneIndex;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => jumpToSceneIndex(idx)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-sky-50 text-sky-950"
                          : "hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span
                            className={`font-mono font-semibold ${
                              isActive ? "text-sky-700" : "text-slate-600"
                            }`}
                          >
                            {scene.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{scene.section}</span>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-semibold">
                          {scene.title}
                        </p>
                      </div>
                      <span className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {scene.durationSec}d
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-4 p-4 text-sm">
                <div>
                  <h2 className="font-mono text-xs font-semibold text-sky-700">
                    {currentScene.code} · {currentScene.title}
                  </h2>
                  <p className="mt-2 leading-relaxed text-slate-800">
                    {currentScene.narrationText}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Takarir Aktif
                  </p>
                  <p className="mt-1 rounded-lg bg-slate-100 p-2.5 text-xs font-medium text-slate-900">
                    {currentCaptionText}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Catatan Fasilitasi Guru
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {currentScene.teacherNote}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700">
                    CP Rujukan & Tujuan
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {STORYBOARD_META.tujuanPembelajaran}
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Export Video Modal */}
      {exportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="export-dialog-title"
                  className="font-display text-lg font-bold text-slate-900"
                >
                  Ekspor Video Pembelajaran (.webm)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Merekam animasi 1280×720 HD beserta takarir dan narasi suara.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelExport}
                aria-label="Tutup dialog"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!isExporting && !exportedUrl && (
              <div className="mt-5 flex flex-col gap-3">
                <p className="text-xs font-semibold text-slate-700">
                  Pilih cakupan adegan yang akan direkam:
                </p>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                  <input
                    type="radio"
                    name="export-scope"
                    checked={exportScope === "core"}
                    onChange={() => setExportScope("core")}
                    className="mt-0.5 accent-sky-600"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Video Demonstrasi Materi Inti (H05–H10)
                    </div>
                    <div className="text-xs text-slate-600">
                      6 adegan inti (~1,5 menit): Kue 3/4, Model Pita 3/8, Langkah Hitung, Kesalahan Umum, Sirup 5/12, & Rangkuman.
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                  <input
                    type="radio"
                    name="export-scope"
                    checked={exportScope === "full"}
                    onChange={() => setExportScope("full")}
                    className="mt-0.5 accent-sky-600"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Video Lengkap Storyboard (H01–H16)
                    </div>
                    <div className="text-xs text-slate-600">
                      Seluruh 16 adegan (~3,5 menit) dari Cover, Panduan, Materi Inti, 3 Kuis, Refleksi, hingga Selesai.
                    </div>
                  </div>
                </label>

                <div className="mt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setExportOpen(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStartExport()}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Mulai Rekam Video
                  </button>
                </div>
              </div>
            )}

            {isExporting && exportProgress && (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>
                    {exportProgress.stage === "preparing"
                      ? `Menyiapkan audio ${exportProgress.sceneCode}...`
                      : exportProgress.stage === "recording"
                      ? `Merekam adegan ${exportProgress.sceneCode} (${exportProgress.sceneIndex + 1}/${exportProgress.totalScenes})`
                      : "Menyelesaikan berkas video..."}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {exportProgress.percent}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-sky-600 transition-all duration-150"
                    style={{ width: `${exportProgress.percent}%` }}
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleCancelExport}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            )}

            {exportError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                {exportError}
              </div>
            )}

            {exportedUrl && !isExporting && (
              <div className="mt-5 flex flex-col gap-4">
                <video
                  src={exportedUrl}
                  controls
                  className="aspect-video w-full rounded-xl border border-slate-200 bg-slate-900"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (exportedUrl) URL.revokeObjectURL(exportedUrl);
                      setExportedUrl(null);
                    }}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Rekam Ulang
                  </button>
                  <a
                    href={exportedUrl}
                    download={
                      exportScope === "core"
                        ? "Video_Materi_Pecahan_H05-H10.webm"
                        : "Video_Pembagian_Pecahan_H01-H16.webm"
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Simpan Video (.webm)
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
