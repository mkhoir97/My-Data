import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import type { StoryboardScene } from "../data/storyboard";
import type { InteractiveModelMode } from "../utils/canvasRenderer";

interface InteractiveControlsProps {
  scene: StoryboardScene;
  onJumpToScene: (sceneId: string) => void;
  selectedOption: string | null;
  onSelectOption: (optionId: string | null) => void;
  quizChecked: boolean;
  onCheckQuiz: (checked: boolean) => void;
  numerator: number;
  denominator: number;
  divisor: number;
  onChangeFraction: (num: number, den: number, div: number) => void;
  modelMode: InteractiveModelMode;
  onChangeModelMode: (mode: InteractiveModelMode) => void;
}

export const InteractiveControls: React.FC<InteractiveControlsProps> = ({
  scene,
  onJumpToScene,
  selectedOption,
  onSelectOption,
  quizChecked,
  onCheckQuiz,
  numerator,
  denominator,
  divisor,
  onChangeFraction,
  modelMode,
  onChangeModelMode,
}) => {
  const [shortInput, setShortInput] = useState("");
  const [reflectionCheck, setReflectionCheck] = useState("");
  const [reflectionResult, setReflectionResult] = useState<
    "idle" | "correct" | "wrong"
  >("idle");

  if (scene.id === "H01") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200/80 bg-white p-4">
        <p className="text-sm text-slate-600">
          Tekan <strong className="font-semibold text-slate-900">Putar Video</strong> di atas untuk menonton seluruh alur, atau buka peta belajar.
        </p>
        <button
          type="button"
          onClick={() => onJumpToScene("H02")}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0"
        >
          Mulai (H02)
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (scene.id === "H02") {
    const menuTargets = [
      { id: "H03", label: "Panduan (H03)" },
      { id: "H04", label: "Tujuan (H04)" },
      { id: "H05", label: "Materi (H05)" },
      { id: "H11", label: "Kuis (H11)" },
      { id: "H14", label: "Refleksi (H14)" },
      { id: "H15", label: "Referensi (H15)" },
    ];
    return (
      <div className="rounded-xl border border-amber-200/80 bg-white p-4">
        <p className="mb-3 text-sm font-medium text-slate-700">
          Navigasi Cepat Menu Pembelajaran:
        </p>
        <div className="flex flex-wrap gap-2">
          {menuTargets.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpToScene(item.id)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50 hover:text-sky-800 whitespace-nowrap shrink-0"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (scene.id === "H06") {
    const models: { id: InteractiveModelMode; label: string }[] = [
      { id: "pizza", label: "Pizza" },
      { id: "watermelon", label: "Semangka" },
      { id: "kue_tart", label: "Kue Tart" },
      { id: "ribbon", label: "Pita Pecahan" },
    ];

    return (
      <div className="rounded-xl border border-amber-200/80 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Eksplorasi Model Benda Nyata & Pita Pecahan
            </h3>
            <p className="text-xs text-slate-600">
              Pilih benda nyata (pizza, semangka, kue tart, atau pita) lalu atur pecahannya.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeFraction(3, 4, 2)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset 3/4 ÷ 2
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
          {models.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeModelMode(m.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                modelMode === m.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
            <span className="flex items-center justify-between">
              <span>Pembilang (a)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {numerator} bagian
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={denominator}
              value={numerator}
              onChange={(e) =>
                onChangeFraction(Number(e.target.value), denominator, divisor)
              }
              className="accent-sky-600"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
            <span className="flex items-center justify-between">
              <span>Penyebut (b)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {denominator} bagian
              </span>
            </span>
            <input
              type="range"
              min={2}
              max={8}
              value={denominator}
              onChange={(e) => {
                const nextDen = Number(e.target.value);
                onChangeFraction(
                  Math.min(numerator, nextDen),
                  nextDen,
                  divisor
                );
              }}
              className="accent-sky-600"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
            <span className="flex items-center justify-between">
              <span>Bilangan Pembagi (n)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {divisor} kelompok
              </span>
            </span>
            <input
              type="range"
              min={2}
              max={4}
              value={divisor}
              onChange={(e) =>
                onChangeFraction(numerator, denominator, Number(e.target.value))
              }
              className="accent-sky-600"
            />
          </label>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
          <span className="text-slate-600">Hasil pembagian pada model:</span>
          <span className="font-mono font-semibold text-sky-700 tabular-nums">
            {numerator}/{denominator} ÷ {divisor} = {numerator}/
            {denominator * divisor}
          </span>
        </div>
      </div>
    );
  }

  if (scene.quiz) {
    const quiz = scene.quiz;
    const isShort = quiz.type === "short_answer";
    const normalizedInput = shortInput.replace(/\s+/g, "");
    const isShortCorrect =
      normalizedInput === "2/7" || normalizedInput === "4/14";

    const chosenOpt = quiz.options?.find((o) => o.id === selectedOption);
    const isChoiceCorrect = Boolean(chosenOpt?.isCorrect);
    const isCorrect = isShort ? isShortCorrect : isChoiceCorrect;

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-3 text-sm font-semibold text-slate-900">
          {quiz.prompt}
        </p>

        {quiz.options && (
          <div className="flex flex-wrap gap-2">
            {quiz.options.map((opt) => {
              const active = selectedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelectOption(opt.id);
                    onCheckQuiz(true);
                  }}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "border-sky-600 bg-sky-50 text-sky-900"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {isShort && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (normalizedInput.length > 0) {
                onCheckQuiz(true);
              }
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label htmlFor="quiz-short-input" className="sr-only">
              Jawaban pecahan
            </label>
            <input
              id="quiz-short-input"
              type="text"
              value={shortInput}
              onChange={(e) => {
                setShortInput(e.target.value);
                if (quizChecked) onCheckQuiz(false);
              }}
              placeholder="Contoh: 2/7"
              className="w-44 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              Periksa Jawaban
            </button>
          </form>
        )}

        {quizChecked && (
          <div
            className={`mt-3 flex flex-col gap-2 rounded-lg border p-3 text-sm ${
              isCorrect
                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            <div className="flex items-start gap-2">
              {isCorrect ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
              )}
              <div>
                <span className="font-semibold">
                  {isCorrect ? "Tepat: " : "Kurang tepat: "}
                </span>
                <span>
                  {isCorrect ? quiz.feedbackCorrect : quiz.feedbackWrong}
                </span>
              </div>
            </div>

            {!isCorrect && (
              <div className="flex flex-wrap gap-2 pl-6">
                <button
                  type="button"
                  onClick={() => {
                    onSelectOption(null);
                    setShortInput("");
                    onCheckQuiz(false);
                  }}
                  className="rounded-md border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToScene(quiz.reviewSceneId)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  {quiz.reviewLabel}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (scene.id === "H14") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-slate-900">
          Uji Refleksi Singkat: Selesaikan 3/5 ÷ 2 = ...
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = reflectionCheck.replace(/\s+/g, "");
            setReflectionResult(val === "3/10" ? "correct" : "wrong");
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={reflectionCheck}
            onChange={(e) => {
              setReflectionCheck(e.target.value);
              setReflectionResult("idle");
            }}
            placeholder="Ketik hasil (misal 3/10)"
            className="w-48 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            Cek Refleksi
          </button>
          {reflectionResult === "correct" && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Benar! 3/5 ÷ 2 = 3/(5 × 2) = 3/10.
            </span>
          )}
          {reflectionResult === "wrong" && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              Coba lagi: pembilang tetap 3, penyebut 5 × 2 = 10.
            </span>
          )}
        </form>
      </div>
    );
  }

  if (scene.id === "H16") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-700">
          Pembelajaran selesai! Kamu dapat kembali ke menu utama atau mengulangi materi.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpToScene("H02")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            Menu (H02)
          </button>
          <button
            type="button"
            onClick={() => onJumpToScene("H05")}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            Ulangi Materi (H05)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-600">{scene.teacherNote}</p>
      <span className="text-xs font-mono text-slate-500 tabular-nums">
        Durasi adegan: {scene.durationSec} detik
      </span>
    </div>
  );
};
