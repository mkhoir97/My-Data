export type FoodObjectType = "pizza" | "watermelon" | "kue_tart";

export const MEDIA_PATHS = {
  classroomBg: "/src/assets/images/bg_classroom_stage_1796193287958.jpg",
  kueTart: "/src/assets/images/obj_kue_tart_1796193289171.jpg",
  pizza: "/src/assets/images/obj_pizza_whole_1796193288682.jpg",
  watermelon: "/src/assets/images/obj_watermelon_whole_1796193288258.jpg",
  syrup: "/src/assets/images/obj_syrup_bottle_1796193289341.jpg",
} as const;

export type MediaKey = keyof typeof MEDIA_PATHS;

const imageCache = new Map<MediaKey, HTMLImageElement>();
const loadPromises = new Map<MediaKey, Promise<HTMLImageElement | null>>();
const listeners = new Set<() => void>();

export function subscribeMediaLoaded(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getLoadedImage(key: MediaKey): HTMLImageElement | null {
  const img = imageCache.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  if (!loadPromises.has(key) && typeof window !== "undefined") {
    void loadImage(key);
  }
  return null;
}

export function loadImage(key: MediaKey): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(key);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const pending = loadPromises.get(key);
  if (pending) return pending;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(key, img);
      loadPromises.delete(key);
      listeners.forEach((cb) => cb());
      resolve(img);
    };
    img.onerror = () => {
      loadPromises.delete(key);
      resolve(null);
    };
    img.src = MEDIA_PATHS[key];
  });

  loadPromises.set(key, p);
  return p;
}

export async function preloadAllMediaAssets(): Promise<void> {
  const keys = Object.keys(MEDIA_PATHS) as MediaKey[];
  await Promise.all(keys.map((k) => loadImage(k)));
}
