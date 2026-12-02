import type { StoryboardScene } from "../data/storyboard";
import { getLoadedImage, type FoodObjectType, type MediaKey } from "./mediaAssets";

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export type InteractiveModelMode = "ribbon" | FoodObjectType;

export interface RenderOptions {
  showCaptions: boolean;
  revealQuizAnswer: boolean;
  selectedQuizOption?: string | null;
  interactiveNumerator?: number;
  interactiveDenominator?: number;
  interactiveDivisor?: number;
  interactiveModelMode?: InteractiveModelMode;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawHatchPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeColor = "rgba(15, 23, 42, 0.14)",
  spacing = 12
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  for (let i = -h; i < w + h; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFractionText(
  ctx: CanvasRenderingContext2D,
  num: string,
  den: string,
  cx: number,
  cy: number,
  color = "#0F172A",
  size = 24
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${size}px "IBM Plex Mono", monospace`;
  ctx.fillText(num, cx, cy - size * 0.56);
  const barW =
    Math.max(ctx.measureText(num).width, ctx.measureText(den).width) + 10;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.beginPath();
  ctx.moveTo(cx - barW / 2, cy);
  ctx.lineTo(cx + barW / 2, cy);
  ctx.stroke();
  ctx.fillText(den, cx, cy + size * 0.62);
  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = "left"
): number {
  ctx.save();
  ctx.textAlign = align;
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + " ";
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
  ctx.restore();
  return currentY + lineHeight;
}

function getFoodMediaKey(food: FoodObjectType): {
  key: MediaKey;
  cropFraction: number;
  labelName: string;
  accentColor: string;
  fallbackColor: string;
} {
  switch (food) {
    case "pizza":
      return {
        key: "pizza",
        cropFraction: 0.78,
        labelName: "Pizza",
        accentColor: "#B45309",
        fallbackColor: "#FCD34D",
      };
    case "watermelon":
      return {
        key: "watermelon",
        cropFraction: 0.72,
        labelName: "Semangka",
        accentColor: "#15803D",
        fallbackColor: "#FB7185",
      };
    case "kue_tart":
      return {
        key: "kueTart",
        cropFraction: 0.78,
        labelName: "Kue Tart",
        accentColor: "#BE123C",
        fallbackColor: "#FDE68A",
      };
  }
}

function drawFoodImageClipped(
  ctx: CanvasRenderingContext2D,
  food: FoodObjectType,
  cx: number,
  cy: number,
  radius: number
) {
  const meta = getFoodMediaKey(food);
  const img = getLoadedImage(meta.key);
  if (img) {
    const srcSize = Math.min(img.naturalWidth, img.naturalHeight) * meta.cropFraction;
    const sx = (img.naturalWidth - srcSize) / 2;
    const sy = (img.naturalHeight - srcSize) / 2;
    ctx.drawImage(
      img,
      sx,
      sy,
      srcSize,
      srcSize,
      cx - radius,
      cy - radius,
      radius * 2,
      radius * 2
    );
  } else {
    // Rich procedural fallback while loading
    ctx.fillStyle = meta.fallbackColor;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFoodFractionWheel(
  ctx: CanvasRenderingContext2D,
  food: FoodObjectType,
  cx: number,
  cy: number,
  r: number,
  parts: number,
  shadedCount: number,
  options?: {
    showSplitLines?: boolean;
    splitFactor?: number;
    showSubLabels?: boolean;
    emptyText?: string;
  }
) {
  const meta = getFoodMediaKey(food);
  const splitFactor = options?.splitFactor ?? 1;
  const showSplit = Boolean(options?.showSplitLines) && splitFactor > 1;
  const angleStep = (Math.PI * 2) / parts;

  ctx.save();

  // Subtle wooden plate shadow under the real food object
  ctx.fillStyle = "rgba(120, 53, 15, 0.10)";
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 8, r + 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FEF3C7";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let q = 0; q < parts; q++) {
    const startAng = -Math.PI / 2 + q * angleStep;
    const endAng = startAng + angleStep;
    const isAvailable = q < shadedCount;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAng, endAng);
    ctx.closePath();

    if (isAvailable) {
      ctx.save();
      ctx.clip();
      drawFoodImageClipped(ctx, food, cx, cy, r);
      ctx.restore();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = meta.accentColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Optional dashed sub-division cut lines
      if (showSplit) {
        const subStep = angleStep / splitFactor;
        for (let s = 1; s < splitFactor; s++) {
          const cutAng = startAng + s * subStep;
          ctx.save();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = "#0F172A";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(cutAng) * r, cy + Math.sin(cutAng) * r);
          ctx.stroke();
          ctx.restore();
        }
      }

      // High-contrast readable fraction label on top of the real food slice
      if (showSplit && options?.showSubLabels && parts * splitFactor <= 12) {
        const subStep = angleStep / splitFactor;
        for (let s = 0; s < splitFactor; s++) {
          const mid = startAng + (s + 0.5) * subStep;
          const dist = parts * splitFactor >= 8 ? r * 0.64 : r * 0.56;
          const lx = cx + Math.cos(mid) * dist;
          const ly = cy + Math.sin(mid) * dist;
          drawSliceNumberBadge(ctx, `1/${parts * splitFactor}`, lx, ly, 13);
        }
      } else {
        const mid = (startAng + endAng) / 2;
        const lx = cx + Math.cos(mid) * (r * 0.56);
        const ly = cy + Math.sin(mid) * (r * 0.56);
        drawSliceNumberBadge(ctx, `1/${parts}`, lx, ly, 15);
      }
    } else {
      ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (options?.emptyText) {
        const mid = (startAng + endAng) / 2;
        ctx.fillStyle = "#64748B";
        ctx.font = `600 13px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          options.emptyText,
          cx + Math.cos(mid) * (r * 0.54),
          cy + Math.sin(mid) * (r * 0.54)
        );
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawSliceNumberBadge(
  ctx: CanvasRenderingContext2D,
  label: string,
  cx: number,
  cy: number,
  fontSize = 15
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px "IBM Plex Mono", monospace`;
  const w = Math.max(36, ctx.measureText(label).width + 14);
  const h = fontSize + 10;
  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}

function drawSingleFoodWedge(
  ctx: CanvasRenderingContext2D,
  food: FoodObjectType,
  cx: number,
  cy: number,
  r: number,
  label: string,
  sweepAngle = Math.PI / 4
) {
  const startAng = -Math.PI / 2 - sweepAngle / 2;
  const endAng = -Math.PI / 2 + sweepAngle / 2;
  const meta = getFoodMediaKey(food);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.42);
  ctx.arc(cx, cy + r * 0.42, r, startAng, endAng);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  drawFoodImageClipped(ctx, food, cx, cy + r * 0.42, r);
  ctx.restore();

  ctx.strokeStyle = meta.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawSliceNumberBadge(ctx, label, cx, cy - r * 0.08, 13);
  ctx.restore();
}

function drawFractionBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  parts: number,
  shadedCount: number,
  labelText: string,
  fillColor: string,
  hatchColor: string,
  showSplitLines = false,
  splitFactor = 1,
  subLabelText?: string
) {
  const partW = w / parts;
  ctx.save();
  for (let i = 0; i < parts; i++) {
    const px = x + i * partW;
    const isShaded = i < shadedCount;
    ctx.fillStyle = isShaded ? fillColor : "#F1F5F9";
    ctx.fillRect(px, y, partW, h);
    if (isShaded) {
      drawHatchPattern(ctx, px, y, partW, h, hatchColor, 13);
    }
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.strokeRect(px, y, partW, h);

    if (showSplitLines && splitFactor > 1 && isShaded) {
      const subW = partW / splitFactor;
      for (let s = 1; s < splitFactor; s++) {
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px + s * subW, y);
        ctx.lineTo(px + s * subW, y + h);
        ctx.stroke();
        ctx.restore();
      }
      if (subLabelText) {
        for (let s = 0; s < splitFactor; s++) {
          ctx.fillStyle = "#0F172A";
          ctx.font = `700 14px "IBM Plex Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(subLabelText, px + s * subW + subW / 2, y + h / 2);
        }
      }
    } else {
      ctx.fillStyle = isShaded ? "#0F172A" : "#64748B";
      ctx.font = `700 17px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, px + partW / 2, y + h / 2);
    }
  }
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawStudentAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  label: string,
  accent: string
) {
  ctx.save();
  // Shoulders (SD uniform white shirt + accent vest/collar)
  ctx.fillStyle = accent;
  roundRect(ctx, cx - 28, cy + 16, 56, 26, 12);
  ctx.fill();
  // Head
  ctx.fillStyle = "#FDE68A";
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hair cap
  ctx.fillStyle = "#1E293B";
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 18, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  // Eyes
  ctx.fillStyle = "#0F172A";
  ctx.beginPath();
  ctx.arc(cx - 6, cy - 1, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Smile
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Label
  ctx.fillStyle = "#0F172A";
  ctx.font = `700 15px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(label, cx, cy + 60);
  ctx.restore();
}

function drawSceneFrameBase(
  ctx: CanvasRenderingContext2D,
  scene: StoryboardScene,
  progress: number
) {
  const bg = getLoadedImage("classroomBg");
  if (bg) {
    // Draw authentic elementary classroom background full-bleed
    ctx.drawImage(bg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // Warm sunlit depth scrim so presentation board stands out cleanly
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    // Warm fallback classroom gradient
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, "#FEF3C7");
    grad.addColorStop(1, "#FDE68A");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // Cheerful wooden-trimmed classroom presentation board
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#B45309";
  roundRect(ctx, 34, 24, CANVAS_WIDTH - 68, CANVAS_HEIGHT - 48, 20);
  ctx.fill();
  ctx.restore();

  // Inner crisp cream/ivory whiteboard surface
  ctx.save();
  ctx.fillStyle = "rgba(255, 253, 249, 0.96)";
  roundRect(ctx, 44, 34, CANVAS_WIDTH - 88, CANVAS_HEIGHT - 68, 14);
  ctx.fill();
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Subtle decorative classroom corner bunting dots inside top margin
  const buntingColors = ["#0284C7", "#059669", "#D97706", "#E11D48"];
  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = buntingColors[i];
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH - 190 + i * 26, 34);
    ctx.lineTo(CANVAS_WIDTH - 170 + i * 26, 34);
    ctx.lineTo(CANVAS_WIDTH - 180 + i * 26, 50);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Top Header Strip inside board
  ctx.save();
  ctx.fillStyle = "#0284C7";
  ctx.font = `700 15px "IBM Plex Mono", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`${scene.code}  ·  ${scene.section}`, 76, 68);

  ctx.fillStyle = "#0F172A";
  ctx.font = `700 28px "Outfit", sans-serif`;
  ctx.fillText(scene.title, 76, 102);

  // Top-right school metadata
  ctx.fillStyle = "#64748B";
  ctx.font = `600 13px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(
    "Matematika Kelas VI SD  ·  SDN Candibinangun 1",
    CANVAS_WIDTH - 205,
    68
  );

  // Hairline header divider + progress bar
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(76, 128, CANVAS_WIDTH - 152, 4);
  ctx.fillStyle = "#0284C7";
  ctx.fillRect(76, 128, (CANVAS_WIDTH - 152) * clamp01(progress), 4);
  ctx.restore();
}

function drawCaptionsOverlay(
  ctx: CanvasRenderingContext2D,
  scene: StoryboardScene,
  progress: number
) {
  const cue =
    scene.captions.find(
      (c) => progress >= c.startRatio && progress <= c.endRatio
    ) ?? scene.captions[scene.captions.length - 1];

  if (!cue) return;

  ctx.save();
  ctx.font = `600 19px "Plus Jakarta Sans", sans-serif`;
  const maxW = 940;
  const textW = Math.min(maxW, ctx.measureText(cue.text).width + 48);
  const boxW = Math.max(460, textW);
  const boxH = 50;
  const bx = (CANVAS_WIDTH - boxW) / 2;
  const by = CANVAS_HEIGHT - 96;

  ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
  roundRect(ctx, bx, by, boxW, boxH, 10);
  ctx.fill();

  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cue.text, CANVAS_WIDTH / 2, by + boxH / 2, maxW - 24);
  ctx.restore();
}

export function renderStoryboardFrame(
  ctx: CanvasRenderingContext2D,
  scene: StoryboardScene,
  progress: number,
  options: RenderOptions
) {
  const p = clamp01(progress);
  drawSceneFrameBase(ctx, scene, p);

  switch (scene.visualType) {
    case "cover": {
      const enter = easeOutCubic(p / 0.25);
      const splitAnim = easeInOutCubic((p - 0.35) / 0.45);

      ctx.save();
      ctx.globalAlpha = enter;
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 36px "Outfit", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        "Membagi Pecahan dengan Bilangan Asli",
        CANVAS_WIDTH / 2,
        178
      );

      ctx.fillStyle = "#475569";
      ctx.font = `500 18px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        "Oleh: Misbahul Khoir, S.Pd.  ·  SDN Candibinangun 1",
        CANVAS_WIDTH / 2,
        212
      );

      // Left visual: Real 3/4 Pizza
      drawFoodFractionWheel(ctx, "pizza", 320, 396, 136, 4, 3, {
        showSplitLines: splitAnim > 0.2,
        splitFactor: 2,
        showSubLabels: splitAnim > 0.45,
        emptyText: "1/4 kosong",
      });
      ctx.fillStyle = "#B45309";
      ctx.font = `700 18px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("Pizza tersedia: 3/4", 320, 560);

      // Right visual: Ribbon 3/4 + 2 Students
      const barW = 540;
      const barX = 560;
      const barY = 278;
      ctx.fillStyle = "#0284C7";
      ctx.font = `700 18px "IBM Plex Mono", monospace`;
      ctx.textAlign = "left";
      ctx.fillText("Model Pita = 3/4 bagian", barX, barY - 16);

      drawFractionBar(
        ctx,
        barX,
        barY,
        barW,
        66,
        4,
        3,
        "1/4",
        "#BAE6FD",
        "rgba(2, 132, 199, 0.25)",
        splitAnim > 0.2,
        2,
        splitAnim > 0.45 ? "1/8" : undefined
      );

      const arrowAlpha = easeOutCubic((p - 0.35) / 0.3);
      ctx.globalAlpha = arrowAlpha;
      const leftX = barX + 140;
      const rightX = barX + 400;

      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(barX + 220, barY + 78);
      ctx.lineTo(leftX, barY + 124);
      ctx.moveTo(barX + 320, barY + 78);
      ctx.lineTo(rightX, barY + 124);
      ctx.stroke();

      drawStudentAvatar(ctx, leftX, barY + 150, "Anak 1 (?)", "#0284C7");
      drawStudentAvatar(ctx, rightX, barY + 150, "Anak 2 (?)", "#059669");

      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        "“Berapa bagian yang diterima setiap anak?”",
        barX + barW / 2,
        560
      );
      ctx.restore();
      break;
    }

    case "menu": {
      const items = [
        { code: "H03", label: "Panduan", desc: "Cara mengikuti alur belajar" },
        { code: "H04", label: "Tujuan", desc: "Target kompetensi & bukti belajar" },
        {
          code: "H05–H10",
          label: "Materi Inti",
          desc: "Kue tart, pizza, semangka, pita & sirup",
        },
        {
          code: "H11–H13",
          label: "Kuis",
          desc: "3 soal benda nyata & umpan balik",
        },
        { code: "H14", label: "Refleksi", desc: "Cek pemahaman & tantangan" },
        { code: "H15", label: "Referensi", desc: "Sumber buku & perangkat ajar" },
      ];

      ctx.save();
      ctx.fillStyle = "#334155";
      ctx.font = `500 20px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(
        "Alur belajar terstruktur dengan contoh benda nyata di sekitar kita:",
        76,
        174
      );

      const cols = 3;
      const cardW = 348;
      const cardH = 160;
      const gapX = 36;
      const gapY = 26;
      const startX = 76;
      const startY = 210;

      items.forEach((item, idx) => {
        const appear = easeOutCubic((p - idx * 0.1) / 0.25);
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = startX + col * (cardW + gapX);
        const y = startY + row * (cardH + gapY) + (1 - appear) * 14;
        const highlight = Math.floor(p * 6) === idx;

        ctx.save();
        ctx.globalAlpha = appear;
        ctx.fillStyle = highlight ? "#FEF3C7" : "#FFFFFF";
        roundRect(ctx, x, y, cardW, cardH, 12);
        ctx.fill();
        ctx.strokeStyle = highlight ? "#D97706" : "#CBD5E1";
        ctx.lineWidth = highlight ? 2.5 : 1.5;
        ctx.stroke();

        ctx.fillStyle = "#0284C7";
        ctx.font = `700 15px "IBM Plex Mono", monospace`;
        ctx.fillText(item.code, x + 24, y + 36);

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 24px "Outfit", sans-serif`;
        ctx.fillText(item.label, x + 24, y + 74);

        ctx.fillStyle = "#475569";
        ctx.font = `400 16px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(ctx, item.desc, x + 24, y + 108, cardW - 48, 22);
        ctx.restore();
      });
      ctx.restore();
      break;
    }

    case "guide": {
      const steps = [
        {
          num: "01",
          title: "Amati Cerita & Benda Nyata",
          body: "Perhatikan kue tart, pizza, semangka, sirup, dan pita pecahan yang dibagi sama banyak.",
        },
        {
          num: "02",
          title: "Ikuti Langkah Penyelesaian",
          body: "Hubungkan potongan benda nyata dengan aturan hitung: pembilang tetap, penyebut dikalikan pembagi.",
        },
        {
          num: "03",
          title: "Kerjakan Kuis & Coba Lagi",
          body: "Uji pemahamanmu pada 3 soal kuis. Jika belum tepat, pelajari contoh dan pilih Coba Lagi.",
        },
      ];

      ctx.save();
      steps.forEach((s, idx) => {
        const appear = easeOutCubic((p - idx * 0.22) / 0.25);
        const x = 76 + idx * 388;
        const y = 186 + (1 - appear) * 18;
        const w = 352;
        const h = 366;

        ctx.save();
        ctx.globalAlpha = appear;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, x, y, w, h, 14);
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#D97706";
        ctx.font = `700 42px "IBM Plex Mono", monospace`;
        ctx.fillText(s.num, x + 28, y + 66);

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 22px "Outfit", sans-serif`;
        drawWrappedText(ctx, s.title, x + 28, y + 118, w - 56, 30);

        ctx.fillStyle = "#475569";
        ctx.font = `400 17px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(ctx, s.body, x + 28, y + 198, w - 56, 27);
        ctx.restore();
      });
      ctx.restore();
      break;
    }

    case "objective": {
      const a1 = easeOutCubic(p / 0.3);
      const a2 = easeOutCubic((p - 0.3) / 0.35);

      ctx.save();
      ctx.globalAlpha = a1;
      ctx.fillStyle = "#F0F9FF";
      roundRect(ctx, 76, 170, CANVAS_WIDTH - 152, 134, 14);
      ctx.fill();
      ctx.strokeStyle = "#BAE6FD";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#0369A1";
      ctx.font = `700 15px "IBM Plex Mono", monospace`;
      ctx.fillText("TUJUAN UTAMA", 108, 204);

      ctx.fillStyle = "#0F172A";
      ctx.font = `600 23px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Setelah belajar, kamu dapat menjelaskan arti pembagian pecahan dengan bilangan asli, menyelesaikan soal, dan memeriksa hasilnya.",
        108,
        242,
        CANVAS_WIDTH - 216,
        34
      );

      ctx.globalAlpha = a2;
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 20px "Outfit", sans-serif`;
      ctx.fillText("Tiga Bukti Belajar yang Ditunjukkan:", 76, 348);

      const proofs = [
        {
          k: "01. Model / Gambar",
          v: "Menggambar potongan pizza, semangka, kue tart, atau pita pecahan.",
        },
        {
          k: "02. Langkah Hitung",
          v: "Menuliskan a/b ÷ n = a/(b × n) secara runtut dan tepat.",
        },
        {
          k: "03. Periksa Hasil",
          v: "Menguji jawaban menggunakan operasi kebalikan berupa perkalian.",
        },
      ];

      proofs.forEach((pr, idx) => {
        const px = 76 + idx * 388;
        const py = 376;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, px, py, 352, 190, 12);
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#059669";
        ctx.font = `700 20px "Outfit", sans-serif`;
        ctx.fillText(pr.k, px + 24, py + 44);

        ctx.fillStyle = "#475569";
        ctx.font = `400 17px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(ctx, pr.v, px + 24, py + 84, 304, 26);
      });
      ctx.restore();
      break;
    }

    case "spark_cake": {
      const split = easeInOutCubic((p - 0.32) / 0.45);
      const cx = 330;
      const cy = 385;
      const r = 152;

      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "“Tiga perempat bagian kue tart akan dibagikan sama banyak kepada dua anak. Berapa bagian kue yang diterima setiap anak?”",
        76,
        166,
        CANVAS_WIDTH - 152,
        29
      );

      // Realistic Kue Tart 3/4 Wheel
      drawFoodFractionWheel(ctx, "kue_tart", cx, cy, r, 4, 3, {
        showSplitLines: split > 0.15,
        splitFactor: 2,
        showSubLabels: split > 0.48,
        emptyText: "1/4 kosong",
      });

      ctx.fillStyle = "#BE123C";
      ctx.font = `700 19px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("Kue tart tersedia: 3/4 bagian", cx, cy + r + 32);

      // Right side: Two children plates receiving real kue tart 1/8 wedges!
      const plateX = 630;
      const p1Y = 296;
      const p2Y = 468;

      [
        { y: p1Y, name: "Anak 1", color: "#0284C7" },
        { y: p2Y, name: "Anak 2", color: "#059669" },
      ].forEach((child, ci) => {
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, plateX, child.y - 56, 550, 126, 14);
        ctx.fill();
        ctx.strokeStyle = split > 0.6 ? child.color : "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.stroke();

        drawStudentAvatar(ctx, plateX + 54, child.y - 4, child.name, child.color);

        if (split > 0.25) {
          const sliceAlpha = easeOutCubic((split - 0.25) / 0.5);
          ctx.globalAlpha = sliceAlpha;
          for (let s = 0; s < 3; s++) {
            const sx = plateX + 158 + s * 86;
            drawSingleFoodWedge(ctx, "kue_tart", sx, child.y + 8, 56, "1/8");
          }
          ctx.fillStyle = child.color;
          ctx.font = `700 22px "IBM Plex Mono", monospace`;
          ctx.textAlign = "left";
          ctx.fillText(split > 0.72 ? "= 3/8 kue" : "= ?", plateX + 412, child.y + 6);
        } else {
          ctx.fillStyle = "#64748B";
          ctx.font = `500 17px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = "left";
          ctx.fillText(
            ci === 0
              ? "Menunggu bagian sama banyak..."
              : "Sama banyak dengan Anak 1...",
            plateX + 132,
            child.y
          );
        }
        ctx.restore();
      });

      ctx.restore();
      break;
    }

    case "ribbon_concept": {
      const n = options.interactiveNumerator ?? 3;
      const d = options.interactiveDenominator ?? 4;
      const div = options.interactiveDivisor ?? 2;
      const modelMode = options.interactiveModelMode ?? "ribbon";
      const cutProgress = easeInOutCubic((p - 0.22) / 0.35);
      const groupProgress = easeInOutCubic((p - 0.58) / 0.32);

      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        `${n}/${d} ÷ ${div} artinya ${n}/${d} dibagikan menjadi ${div} bagian sama besar.`,
        76,
        170
      );

      if (modelMode === "ribbon") {
        const barX = 120;
        const barW = 1040;

        // 1 Whole reference bar
        ctx.fillStyle = "#64748B";
        ctx.font = `600 14px "IBM Plex Mono", monospace`;
        ctx.fillText("1 Keseluruhan (Satuan Acuan)", barX, 206);
        ctx.fillStyle = "#F1F5F9";
        ctx.fillRect(barX, 216, barW, 36);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, 216, barW, 36);
        ctx.fillStyle = "#334155";
        ctx.font = `700 16px "IBM Plex Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("1 utuh", barX + barW / 2, 234);

        ctx.textAlign = "left";
        ctx.fillStyle = "#0284C7";
        ctx.font = `700 15px "IBM Plex Mono", monospace`;
        ctx.fillText(
          cutProgress > 0.3
            ? `Setiap 1/${d} dibagi ${div} → menjadi 1/${d * div}`
            : `Model Pita ${n}/${d}`,
          barX,
          282
        );

        drawFractionBar(
          ctx,
          barX,
          294,
          barW,
          72,
          d,
          n,
          `1/${d}`,
          "#BAE6FD",
          "rgba(2, 132, 199, 0.24)",
          cutProgress > 0.15,
          div,
          cutProgress > 0.35 ? `1/${d * div}` : undefined
        );
      } else {
        // Real Food Object Wheel on left, separated group wedges on right!
        const foodMeta = getFoodMediaKey(modelMode);
        drawFoodFractionWheel(ctx, modelMode, 300, 392, 150, d, n, {
          showSplitLines: cutProgress > 0.15,
          splitFactor: div,
          showSubLabels: cutProgress > 0.35,
          emptyText: "kosong",
        });
        ctx.fillStyle = foodMeta.accentColor;
        ctx.font = `700 18px "IBM Plex Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText(
          `${foodMeta.labelName}: ${n}/${d} ÷ ${div}`,
          300,
          572
        );
      }

      // Separated group boxes
      if (groupProgress > 0.05) {
        ctx.save();
        ctx.globalAlpha = groupProgress;
        if (modelMode === "ribbon") {
          const barW = 1040;
          const gap = 24;
          const boxW = Math.min(480, (barW - gap * (div - 1)) / div);
          const totalBoxW = boxW * div + gap * (div - 1);
          const startGX = (CANVAS_WIDTH - totalBoxW) / 2;
          const gy = 412;

          for (let g = 0; g < div; g++) {
            const gx = startGX + g * (boxW + gap);
            ctx.fillStyle = "#F0FDF4";
            roundRect(ctx, gx, gy, boxW, 134, 12);
            ctx.fill();
            ctx.strokeStyle = "#059669";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = "#065F46";
            ctx.font = `700 16px "Outfit", sans-serif`;
            ctx.textAlign = "left";
            ctx.fillText(`Kelompok ${g + 1}`, gx + 18, gy + 28);

            const miniW = Math.min(76, (boxW - 140) / n);
            for (let k = 0; k < n; k++) {
              const mx = gx + 18 + k * (miniW + 6);
              const my = gy + 48;
              ctx.fillStyle = "#A7F3D0";
              ctx.fillRect(mx, my, miniW, 56);
              drawHatchPattern(
                ctx,
                mx,
                my,
                miniW,
                56,
                "rgba(5, 150, 105, 0.25)",
                10
              );
              ctx.strokeStyle = "#059669";
              ctx.lineWidth = 1.8;
              ctx.strokeRect(mx, my, miniW, 56);
              ctx.fillStyle = "#064E3B";
              ctx.font = `700 13px "IBM Plex Mono", monospace`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(`1/${d * div}`, mx + miniW / 2, my + 28);
            }

            ctx.fillStyle = "#059669";
            ctx.font = `700 20px "IBM Plex Mono", monospace`;
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillText(`= ${n}/${d * div}`, gx + boxW - 18, gy + 76);
          }
        } else {
          // Food wedges in right-side group cards
          const startX = 520;
          const cardW = 680;
          const cardH = Math.min(116, Math.floor(360 / div) - 10);
          for (let g = 0; g < div; g++) {
            const gy = 212 + g * (cardH + 12);
            ctx.fillStyle = "#F0FDF4";
            roundRect(ctx, startX, gy, cardW, cardH, 12);
            ctx.fill();
            ctx.strokeStyle = "#059669";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = "#065F46";
            ctx.font = `700 16px "Outfit", sans-serif`;
            ctx.textAlign = "left";
            ctx.fillText(`Kelompok ${g + 1}`, startX + 20, gy + 28);

            const maxToDraw = Math.min(n, 6);
            const spacing = Math.min(68, Math.floor(380 / maxToDraw));
            for (let k = 0; k < maxToDraw; k++) {
              drawSingleFoodWedge(
                ctx,
                modelMode,
                startX + 64 + k * spacing,
                gy + cardH * 0.56,
                40,
                `1/${d * div}`
              );
            }

            ctx.fillStyle = "#059669";
            ctx.font = `700 22px "IBM Plex Mono", monospace`;
            ctx.textAlign = "right";
            ctx.fillText(
              `= ${n}/${d * div}`,
              startX + cardW - 24,
              gy + cardH / 2 + 6
            );
          }
        }
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case "calculation_steps": {
      const s1 = easeOutCubic((p - 0.08) / 0.22);
      const s2 = easeOutCubic((p - 0.35) / 0.25);
      const s3 = easeOutCubic((p - 0.65) / 0.25);

      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Untuk membagi pecahan dengan bilangan asli, pembilang tetap dan penyebut dikalikan dengan bilangan pembagi.",
        76,
        168,
        CANVAS_WIDTH - 152,
        29
      );

      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, 120, 234, 1040, 160, 16);
      ctx.fill();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.globalAlpha = Math.max(0.4, s1);
      drawFractionText(ctx, "3", "4", 240, 314, "#0F172A", 38);
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 40px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("÷  2", 350, 314);

      ctx.globalAlpha = s2;
      ctx.fillStyle = "#64748B";
      ctx.fillText("=", 470, 314);
      drawFractionText(ctx, "3", "4 × 2", 630, 314, "#0284C7", 38);

      ctx.globalAlpha = s3;
      ctx.fillStyle = "#64748B";
      ctx.fillText("=", 790, 314);
      drawFractionText(ctx, "3", "8", 920, 314, "#059669", 42);

      const cards = [
        {
          alpha: s1,
          tag: "Langkah 1",
          title: "Pembilang Tetap (3)",
          desc: "Jangan membagi pembilang dengan 2.",
          color: "#0F172A",
        },
        {
          alpha: s2,
          tag: "Langkah 2",
          title: "Penyebut × Pembagi",
          desc: "Kalikan penyebut 4 × 2 = 8.",
          color: "#0284C7",
        },
        {
          alpha: s3,
          tag: "Langkah 3",
          title: "Hasil Akhir: 3/8",
          desc: "Setiap anak menerima 3/8 bagian.",
          color: "#059669",
        },
      ];

      cards.forEach((c, idx) => {
        ctx.save();
        ctx.globalAlpha = c.alpha;
        const cx = 120 + idx * 356;
        const cy = 422;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, cx, cy, 328, 150, 12);
        ctx.fill();
        ctx.strokeStyle = c.alpha > 0.8 ? c.color : "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = c.color;
        ctx.font = `700 15px "IBM Plex Mono", monospace`;
        ctx.textAlign = "left";
        ctx.fillText(c.tag, cx + 22, cy + 32);

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 22px "Outfit", sans-serif`;
        ctx.fillText(c.title, cx + 22, cy + 70);

        ctx.fillStyle = "#475569";
        ctx.font = `400 17px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(ctx, c.desc, cx + 22, cy + 106, 284, 24);
        ctx.restore();
      });
      ctx.restore();
      break;
    }

    case "common_mistake": {
      const reveal = easeOutCubic((p - 0.45) / 0.3);
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        "Bandingkan dua penyelesaian untuk 3/4 pizza dibagi 2 anak:",
        76,
        170
      );

      // Card A (Correct)
      ctx.fillStyle = reveal > 0.3 ? "#F0FDF4" : "#FFFFFF";
      roundRect(ctx, 76, 204, 540, 356, 14);
      ctx.fill();
      ctx.strokeStyle = reveal > 0.3 ? "#059669" : "#CBD5E1";
      ctx.lineWidth = reveal > 0.3 ? 3 : 1.5;
      ctx.stroke();

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 26px "IBM Plex Mono", monospace`;
      ctx.fillText("A.  3/4 ÷ 2 = 3/8", 108, 250);

      drawFoodFractionWheel(ctx, "pizza", 206, 368, 86, 8, 3);
      drawFractionBar(
        ctx,
        320,
        336,
        264,
        56,
        8,
        3,
        "1/8",
        "#A7F3D0",
        "rgba(5, 150, 105, 0.25)"
      );
      ctx.fillStyle = "#475569";
      ctx.font = `500 15px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Setiap anak mendapat setengah dari 3/4 pizza = 3/8.",
        320,
        418,
        264,
        22
      );
      if (reveal > 0.2) {
        ctx.save();
        ctx.globalAlpha = reveal;
        ctx.fillStyle = "#059669";
        ctx.font = `700 19px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText("✓ Tepat — Sesuai model pizza & pita", 108, 520);
        ctx.restore();
      }

      // Card B (Incorrect)
      ctx.fillStyle = reveal > 0.3 ? "#FEF2F2" : "#FFFFFF";
      roundRect(ctx, 664, 204, 540, 356, 14);
      ctx.fill();
      ctx.strokeStyle = reveal > 0.3 ? "#DC2626" : "#CBD5E1";
      ctx.lineWidth = reveal > 0.3 ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 26px "IBM Plex Mono", monospace`;
      ctx.fillText("B.  3/4 ÷ 2 = 1/4", 696, 250);

      drawFoodFractionWheel(ctx, "pizza", 794, 368, 86, 4, 1);
      drawFractionBar(
        ctx,
        908,
        336,
        264,
        56,
        4,
        1,
        "1/4",
        "#FECACA",
        "rgba(220, 38, 38, 0.22)"
      );
      ctx.fillStyle = "#475569";
      ctx.font = `500 15px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Jika tiap anak mendapat 1/4, totalnya hanya 2/4 (1/2), bukan 3/4.",
        908,
        418,
        264,
        22
      );
      if (reveal > 0.2) {
        ctx.save();
        ctx.globalAlpha = reveal;
        ctx.fillStyle = "#DC2626";
        ctx.font = `700 19px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText("✕ Keliru — Jumlah pizza berkurang", 696, 520);
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case "syrup_application": {
      const pour = easeInOutCubic((p - 0.28) / 0.45);
      const ans = easeOutCubic((p - 0.72) / 0.25);

      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Ibu memiliki 5/6 liter sirup. Sirup dituangkan sama banyak ke dalam 2 botol. Berapa liter sirup dalam setiap botol?",
        76,
        166,
        CANVAS_WIDTH - 152,
        28
      );

      // Left: Real Syrup photo thumbnail card + graduated pitcher
      const syrupImg = getLoadedImage("syrup");
      if (syrupImg) {
        ctx.save();
        roundRect(ctx, 76, 240, 210, 210, 14);
        ctx.clip();
        ctx.drawImage(syrupImg, 76, 240, 210, 210);
        ctx.restore();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 2;
        roundRect(ctx, 76, 240, 210, 210, 14);
        ctx.stroke();

        ctx.fillStyle = "#475569";
        ctx.font = `600 14px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("Ilustrasi Sirup Ibu", 181, 472);
      }

      // Graduated pitcher (5/6 liter)
      const px = 344;
      const py = 240;
      const pw = 114;
      const ph = 248;
      const liquidLevel = (5 / 6) * (1 - pour * 0.85);
      const liquidH = ph * liquidLevel;

      ctx.fillStyle = "#F1F5F9";
      roundRect(ctx, px, py, pw, ph, 12);
      ctx.fill();

      ctx.save();
      roundRect(ctx, px, py, pw, ph, 12);
      ctx.clip();
      ctx.fillStyle = "#FB7185";
      ctx.fillRect(px, py + ph - liquidH, pw, liquidH);
      drawHatchPattern(
        ctx,
        px,
        py + ph - liquidH,
        pw,
        liquidH,
        "rgba(159, 18, 57, 0.22)",
        12
      );
      ctx.restore();

      for (let t = 1; t <= 6; t++) {
        const ty = py + ph - (t / 6) * ph;
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, ty);
        ctx.lineTo(px + 20, ty);
        ctx.stroke();
        ctx.fillStyle = "#0F172A";
        ctx.font = `600 13px "IBM Plex Mono", monospace`;
        ctx.textAlign = "right";
        ctx.fillText(`${t}/6`, px - 8, ty + 4);
      }

      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2.5;
      roundRect(ctx, px, py, pw, ph, 12);
      ctx.stroke();

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 17px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("5/6 liter", px + pw / 2, py + ph + 30);

      // Two target bottles (scale 12 parts, filled to 5/12)
      [0, 1].forEach((b) => {
        const bx = 524 + b * 172;
        const by = 258;
        const bw = 112;
        const bh = 230;
        const fillRatio = (5 / 12) * pour;
        const fh = bh * fillRatio;

        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.fill();

        ctx.save();
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.clip();
        ctx.fillStyle = "#FB7185";
        ctx.fillRect(bx, by + bh - fh, bw, fh);
        drawHatchPattern(
          ctx,
          bx,
          by + bh - fh,
          bw,
          fh,
          "rgba(159, 18, 57, 0.22)",
          10
        );
        ctx.restore();

        for (let t = 1; t <= 12; t++) {
          const ty = by + bh - (t / 12) * bh;
          ctx.strokeStyle = t === 5 ? "#BE123C" : "#94A3B8";
          ctx.lineWidth = t === 5 ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(bx, ty);
          ctx.lineTo(bx + (t % 2 === 0 || t === 5 ? 18 : 9), ty);
          ctx.stroke();
        }

        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 2.5;
        roundRect(ctx, bx, by, bw, bh, 12);
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 16px "Outfit", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`Botol ${b + 1}`, bx + bw / 2, by - 14);
        ctx.fillStyle = "#BE123C";
        ctx.font = `700 17px "IBM Plex Mono", monospace`;
        ctx.fillText(pour > 0.65 ? "5/12 L" : "...", bx + bw / 2, by + bh + 30);
      });

      // Right calculation card
      ctx.save();
      ctx.globalAlpha = Math.max(0.35, ans);
      ctx.fillStyle = "#F0F9FF";
      roundRect(ctx, 882, 246, 322, 260, 14);
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#0369A1";
      ctx.font = `700 16px "IBM Plex Mono", monospace`;
      ctx.textAlign = "left";
      ctx.fillText("LANGKAH HITUNG", 910, 286);

      drawFractionText(ctx, "5", "6", 936, 354, "#0F172A", 28);
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 28px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("÷ 2 =", 1010, 354);
      drawFractionText(ctx, "5", "6 × 2", 1106, 354, "#0284C7", 28);

      ctx.fillStyle = "#059669";
      ctx.font = `700 32px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("= 5/12 liter", 1043, 454);
      ctx.restore();
      ctx.restore();
      break;
    }

    case "summary_check": {
      const checkAnim = easeOutCubic((p - 0.45) / 0.35);
      ctx.save();
      ctx.fillStyle = "#F0F9FF";
      roundRect(ctx, 76, 170, 540, 384, 14);
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#0369A1";
      ctx.font = `700 16px "IBM Plex Mono", monospace`;
      ctx.fillText("PROSEDUR PEMBAGIAN PECAHAN", 108, 212);

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 34px "IBM Plex Mono", monospace`;
      ctx.fillText("a/b ÷ n = a / (b × n)", 108, 276);

      ctx.fillStyle = "#475569";
      ctx.font = `500 17px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Untuk n bilangan asli bukan nol: pembilang tetap (a), penyebut dikalikan bilangan pembagi (b × n).",
        108,
        322,
        476,
        26
      );

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 24px "IBM Plex Mono", monospace`;
      ctx.fillText("Contoh: 3/4 ÷ 2 = 3/8", 108, 434);
      drawFractionBar(
        ctx,
        108,
        462,
        440,
        46,
        8,
        3,
        "1/8",
        "#BAE6FD",
        "rgba(2, 132, 199, 0.22)"
      );

      ctx.globalAlpha = Math.max(0.35, checkAnim);
      ctx.fillStyle = "#F0FDF4";
      roundRect(ctx, 664, 170, 540, 384, 14);
      ctx.fill();
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#065F46";
      ctx.font = `700 16px "IBM Plex Mono", monospace`;
      ctx.fillText("PEMERIKSAAN DENGAN PERKALIAN", 696, 212);

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 32px "IBM Plex Mono", monospace`;
      ctx.fillText("3/8 × 2 = 6/8 = 3/4", 696, 276);

      ctx.fillStyle = "#475569";
      ctx.font = `500 17px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Jika 2 kelompok masing-masing 3/8 kue digabungkan kembali, hasilnya tepat 6/8 atau 3/4 kue semula!",
        696,
        322,
        476,
        26
      );

      drawFoodFractionWheel(ctx, "kue_tart", 772, 470, 62, 8, 6);
      drawFractionBar(
        ctx,
        860,
        442,
        312,
        48,
        8,
        6,
        "1/8",
        "#A7F3D0",
        "rgba(5, 150, 105, 0.25)"
      );
      ctx.fillStyle = "#059669";
      ctx.font = `700 17px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText("✓ Terbukti: 6/8 = 3/4", 860, 520);
      ctx.restore();
      break;
    }

    case "quiz_1": {
      const showAns = options.revealQuizAnswer || p > 0.55;
      const cut = easeInOutCubic((p - 0.2) / 0.35);
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 26px "Outfit", sans-serif`;
      ctx.fillText(
        "Soal 1 (Pilihan Tunggal): Hasil dari 2/3 pizza dibagi 2 adalah ...",
        76,
        178
      );

      // Real Pizza 2/3 wheel on left
      drawFoodFractionWheel(ctx, "pizza", 240, 376, 134, 3, 2, {
        showSplitLines: cut > 0.2,
        splitFactor: 2,
        showSubLabels: cut > 0.4,
        emptyText: "1/3 kosong",
      });

      const opts = [
        { id: "A", text: "A. 2/5" },
        { id: "B", text: "B. 1/3  (Paling sederhana)" },
        { id: "C", text: "C. 2/6  (Setara 1/3)" },
      ];

      opts.forEach((o, i) => {
        const oy = 240 + i * 74;
        const selected = options.selectedQuizOption === o.id;
        const highlightCorrect = showAns && o.id === "B";
        ctx.fillStyle = highlightCorrect
          ? "#F0FDF4"
          : selected
          ? "#F0F9FF"
          : "#FFFFFF";
        roundRect(ctx, 430, oy, 410, 58, 10);
        ctx.fill();
        ctx.strokeStyle = highlightCorrect
          ? "#059669"
          : selected
          ? "#0284C7"
          : "#CBD5E1";
        ctx.lineWidth = highlightCorrect || selected ? 2.5 : 1.5;
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 20px "IBM Plex Mono", monospace`;
        ctx.fillText(o.text, 454, oy + 36);
      });

      if (showAns) {
        ctx.fillStyle = "#F0FDF4";
        roundRect(ctx, 868, 240, 336, 206, 14);
        ctx.fill();
        ctx.strokeStyle = "#059669";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#065F46";
        ctx.font = `700 19px "Outfit", sans-serif`;
        ctx.fillText("Pembahasan:", 892, 276);
        ctx.fillStyle = "#0F172A";
        ctx.font = `700 20px "IBM Plex Mono", monospace`;
        ctx.fillText("2/3 ÷ 2 = 2/6 = 1/3", 892, 316);
        ctx.fillStyle = "#475569";
        ctx.font = `400 16px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(
          ctx,
          "2/3 pizza dibagi dua menjadi 1/3 pizza untuk setiap bagian.",
          892,
          354,
          288,
          24
        );
      }
      ctx.restore();
      break;
    }

    case "quiz_2": {
      const showAns = options.revealQuizAnswer || p > 0.55;
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 22px "Outfit", sans-serif`;
      drawWrappedText(
        ctx,
        "Soal 2 (Benar atau Salah): Untuk menghitung 3/5 semangka dibagi 3, pembilang 3 dibagi 3 dan penyebut tetap 5 sehingga hasilnya 1/5.",
        76,
        168,
        CANVAS_WIDTH - 152,
        30
      );

      // Real Watermelon 3/5 wheel on left
      drawFoodFractionWheel(ctx, "watermelon", 240, 396, 134, 5, 3, {
        emptyText: "habis",
      });

      // 3 equal groups receiving 1/5 watermelon wedge each
      [0, 1, 2].forEach((g) => {
        const gx = 424 + g * 150;
        const gy = 276;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, gx, gy, 136, 196, 12);
        ctx.fill();
        ctx.strokeStyle = showAns ? "#059669" : "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 15px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`Anak ${g + 1}`, gx + 68, gy + 28);

        drawSingleFoodWedge(
          ctx,
          "watermelon",
          gx + 68,
          gy + 106,
          64,
          "1/5",
          (Math.PI * 2) / 5
        );
      });

      if (showAns) {
        ctx.fillStyle = "#F0FDF4";
        roundRect(ctx, 888, 276, 316, 196, 14);
        ctx.fill();
        ctx.strokeStyle = "#059669";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#059669";
        ctx.font = `700 30px "Outfit", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText("✓ Benar", 914, 326);
        ctx.fillStyle = "#334155";
        ctx.font = `400 16px "Plus Jakarta Sans", sans-serif`;
        drawWrappedText(
          ctx,
          "3 potongan semangka 1/5 dibagikan ke 3 anak, tiap anak menerima 1/5 bagian.",
          914,
          364,
          264,
          24
        );
      }
      ctx.restore();
      break;
    }

    case "quiz_3": {
      const showAns = options.revealQuizAnswer || p > 0.55;
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 28px "Outfit", sans-serif`;
      ctx.fillText(
        "Soal 3 (Isian Singkat): Lengkapi  4/7 kue tart ÷ 2 = ...",
        76,
        178
      );

      // Real Kue Tart 4/7 wheel on left
      drawFoodFractionWheel(ctx, "kue_tart", 250, 392, 134, 7, 4, {
        emptyText: "kosong",
      });

      // 2 groups receiving 2/7 kue tart wedges each
      [0, 1].forEach((g) => {
        const gx = 440 + g * 380;
        const gy = 280;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, gx, gy, 356, 182, 12);
        ctx.fill();
        ctx.strokeStyle = showAns ? "#059669" : "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = `700 17px "Outfit", sans-serif`;
        ctx.fillText(`Kelompok ${g + 1}`, gx + 22, gy + 32);

        for (let b = 0; b < 2; b++) {
          drawSingleFoodWedge(
            ctx,
            "kue_tart",
            gx + 74 + b * 96,
            gy + 102,
            60,
            "1/7",
            (Math.PI * 2) / 7
          );
        }

        ctx.fillStyle = showAns ? "#059669" : "#64748B";
        ctx.font = `700 28px "IBM Plex Mono", monospace`;
        ctx.fillText(showAns ? "= 2/7" : "= ?", gx + 242, gy + 104);
      });

      if (showAns) {
        ctx.fillStyle = "#059669";
        ctx.font = `700 21px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          "✓ Kunci Jawaban: 4/7 ÷ 2 = 2/7  (atau 4/(7 × 2) = 4/14 = 2/7)",
          440,
          514
        );
      }
      ctx.restore();
      break;
    }

    case "reflection": {
      const checkAnim = easeOutCubic((p - 0.35) / 0.35);
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `600 21px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "“Apa yang kamu pahami tentang membagi pecahan dengan bilangan asli? Bagian mana yang masih membingungkan?”",
        76,
        168,
        CANVAS_WIDTH - 152,
        29
      );

      const bullets = [
        "1. Memahami makna membagi sama banyak pada kue, pizza, & pita",
        "2. Mengingat langkah hitung a/b ÷ n = a/(b × n)",
        "3. Menyederhanakan hasil dan memeriksa dengan perkalian",
      ];
      bullets.forEach((b, idx) => {
        const by = 246 + idx * 54;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, 76, by, 580, 44, 8);
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#334155";
        ctx.font = `500 17px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(b, 96, by + 28);
      });

      // Worked example: 3/5 watermelon ÷ 2 = 3/10
      ctx.globalAlpha = Math.max(0.4, checkAnim);
      ctx.fillStyle = "#F0F9FF";
      roundRect(ctx, 690, 232, 514, 304, 14);
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#0369A1";
      ctx.font = `700 15px "IBM Plex Mono", monospace`;
      ctx.fillText("CONTOH LATIHAN REFLEKSI (SEMANGKA)", 718, 266);

      ctx.fillStyle = "#0F172A";
      ctx.font = `700 26px "IBM Plex Mono", monospace`;
      ctx.fillText("3/5 ÷ 2 = 3/(5 × 2) = 3/10", 718, 308);

      drawFoodFractionWheel(ctx, "watermelon", 812, 424, 78, 5, 3, {
        showSplitLines: true,
        splitFactor: 2,
        showSubLabels: true,
      });

      ctx.fillStyle = "#059669";
      ctx.font = `600 17px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Setiap kelompok mendapat 3 potong semangka 1/10 = 3/10.",
        920,
        398,
        260,
        24
      );
      ctx.restore();
      break;
    }

    case "references": {
      const refs = [
        {
          title: "Buku Matematika Kelas VI Sekolah Dasar",
          detail:
            "Kurikulum Merdeka — Topik Perkalian dan Pembagian Pecahan dengan Bilangan Asli.",
        },
        {
          title: "Modul Ajar & Storyboard Pembelajaran Kelas VI",
          detail: "Pengembang: Misbahul Khoir, S.Pd. · SDN Candibinangun 1.",
        },
        {
          title: "Media Peraga & Aset Benda Konkret",
          detail:
            "Model pizza, semangka, kue tart, botol sirup, dan pita pecahan dengan label angka.",
        },
      ];
      ctx.save();
      refs.forEach((r, idx) => {
        const appear = easeOutCubic((p - idx * 0.18) / 0.25);
        ctx.save();
        ctx.globalAlpha = appear;
        const ry = 180 + idx * 124;
        ctx.fillStyle = "#FFFFFF";
        roundRect(ctx, 76, ry, CANVAS_WIDTH - 152, 102, 12);
        ctx.fill();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#0284C7";
        ctx.font = `700 21px "Outfit", sans-serif`;
        ctx.fillText(`0${idx + 1}. ${r.title}`, 104, ry + 38);

        ctx.fillStyle = "#475569";
        ctx.font = `400 17px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(r.detail, 104, ry + 72);
        ctx.restore();
      });
      ctx.restore();
      break;
    }

    case "complete": {
      const enter = easeOutCubic(p / 0.35);
      ctx.save();
      ctx.globalAlpha = enter;
      ctx.fillStyle = "#F0FDF4";
      roundRect(ctx, 110, 174, 1060, 370, 18);
      ctx.fill();
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#059669";
      ctx.font = `700 40px "Outfit", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Hebat! Kamu Telah Selesai Belajar", CANVAS_WIDTH / 2, 238);

      ctx.fillStyle = "#0F172A";
      ctx.font = `500 20px "Plus Jakarta Sans", sans-serif`;
      drawWrappedText(
        ctx,
        "Dengan memahami makna membagi sama banyak dan mengingat langkah hitung a/b ÷ n = a/(b × n), kamu akan lebih mudah menyelesaikan soal perkalian dan pembagian pecahan. Terus berlatih!",
        CANVAS_WIDTH / 2,
        294,
        880,
        30,
        "center"
      );

      // Show Pizza, Watermelon, and Kue Tart mini wheels together!
      drawFoodFractionWheel(ctx, "pizza", 410, 446, 56, 4, 3);
      drawFoodFractionWheel(ctx, "watermelon", 640, 446, 56, 5, 3);
      drawFoodFractionWheel(ctx, "kue_tart", 870, 446, 56, 8, 3);

      ctx.fillStyle = "#065F46";
      ctx.font = `700 17px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText(
        "Pizza 3/4   ·   Semangka 3/5   ·   Kue Tart 3/8",
        CANVAS_WIDTH / 2,
        526
      );
      ctx.restore();
      break;
    }
  }

  if (options.showCaptions) {
    drawCaptionsOverlay(ctx, scene, p);
  }
}
