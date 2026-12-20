/**
 * 浏览器端 AI 引擎（按需懒加载，全部在本机运行）
 *
 *  - 文字识别：@paddleocr/paddleocr-js（PaddleOCR 官方 SDK，Apache-2.0）
 *              模型来自飞桨官方 BOS，首次使用下载，之后由浏览器缓存
 *  - 公式识别：pix2text-mfr-web + Pix2Text MFR 1.5 模型（MIT）
 *              模型托管在 Hugging Face，国内网络可切换到 hf-mirror.com
 *
 * 两个库都基于 ONNX Runtime Web，WASM 运行时统一从 jsDelivr 加载同一版本。
 */
declare const __ORT_VERSION__: string;

export const ORT_WASM_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${__ORT_VERSION__}/dist/`;

/* ============================== 文字识别 ============================== */

export type OcrLang = 'ch' | 'en' | 'chinese_cht' | 'japan';
export type OcrModel = 'PP-OCRv5' | 'PP-OCRv6';

export const OCR_LANGS: { id: OcrLang; label: string }[] = [
  { id: 'ch', label: '简体中文 + 英文' },
  { id: 'chinese_cht', label: '繁体中文' },
  { id: 'en', label: '英文' },
  { id: 'japan', label: '日文' }
];

export const OCR_MODELS: { id: OcrModel; label: string; hint: string }[] = [
  { id: 'PP-OCRv5', label: 'PP-OCRv5 mobile', hint: '速度快，模型小' },
  { id: 'PP-OCRv6', label: 'PP-OCRv6 small', hint: '更准，模型稍大' }
];

export interface OcrLine {
  text: string;
  score: number;
  poly: { x: number; y: number }[];
}

export interface OcrOutput {
  width: number;
  height: number;
  lines: OcrLine[];
  ms: number;
  backend: string;
}

type OcrEngine = { predict: (src: Blob) => Promise<unknown[]> };
const ocrCache = new Map<string, Promise<OcrEngine>>();

export function loadOcr(lang: OcrLang, version: OcrModel): Promise<OcrEngine> {
  const key = `${lang}::${version}`;
  let p = ocrCache.get(key);
  if (!p) {
    p = import('@paddleocr/paddleocr-js').then(
      ({ PaddleOCR }) =>
        PaddleOCR.create({
          lang,
          ocrVersion: version,
          ortOptions: { backend: 'auto', wasmPaths: ORT_WASM_BASE }
        }) as unknown as Promise<OcrEngine>
    );
    p.catch(() => ocrCache.delete(key));
    ocrCache.set(key, p);
  }
  return p;
}

export async function runOcr(engine: OcrEngine, image: Blob): Promise<OcrOutput> {
  const t0 = performance.now();
  const [res] = (await engine.predict(image)) as {
    image: { width: number; height: number };
    items: { text: string; score: number; poly: unknown[] }[];
    runtime?: { detProvider?: string };
  }[];
  const toPt = (p: unknown) => {
    if (Array.isArray(p)) return { x: Number(p[0]), y: Number(p[1]) };
    const o = p as { x: number; y: number };
    return { x: Number(o.x), y: Number(o.y) };
  };
  return {
    width: res.image.width,
    height: res.image.height,
    lines: res.items.map((it) => ({ text: it.text, score: it.score, poly: it.poly.map(toPt) })),
    ms: Math.round(performance.now() - t0),
    backend: res.runtime?.detProvider ?? 'wasm'
  };
}

/* ============================== 公式识别 ============================== */

export type MfrSource = 'hf' | 'mirror';

export const MFR_SOURCES: { id: MfrSource; label: string; base: string }[] = [
  { id: 'hf', label: 'Hugging Face', base: 'https://huggingface.co/breezedeus/pix2text-mfr-1.5/resolve/main' },
  { id: 'mirror', label: 'hf-mirror（国内加速）', base: 'https://hf-mirror.com/breezedeus/pix2text-mfr-1.5/resolve/main' }
];

/** 编码器约 87.5 MB + 解码器约 32 MB */
export const MFR_SIZE_MB = 120;

type MfrEngine = { recognize: (img: Blob, o?: { maxNewTokens?: number }) => Promise<{ text: string }> };
const mfrCache = new Map<MfrSource, Promise<MfrEngine>>();

export function loadMfr(source: MfrSource): Promise<MfrEngine> {
  let p = mfrCache.get(source);
  if (!p) {
    const base = MFR_SOURCES.find((s) => s.id === source)!.base;
    p = import('pix2text-mfr-web').then(({ MfrRecognizer }) =>
      MfrRecognizer.load({
        modelBaseUrl: base,
        cacheName: 'bozhou-pix2text-mfr-1.5',
        wasmPaths: { mjs: `${ORT_WASM_BASE}ort-wasm-simd-threaded.jsep.mjs`, wasm: `${ORT_WASM_BASE}ort-wasm-simd-threaded.jsep.wasm` }
      })
    );
    p.catch(() => mfrCache.delete(source));
    mfrCache.set(source, p);
  }
  return p;
}

/** 模型输出是 UniMER 风格（记号间有空格），整理成常见写法 */
export function tidyLatex(s: string) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}^_])\s*/g, '$1')
    .replace(/\\([a-zA-Z]+)\s+(?=[^a-zA-Z])/g, '\\$1')
    .replace(/\s*([=+<>])\s*/g, ' $1 ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s{2,}/g, ' ')
    .replace(/ , /g, ', ')
    .trim();
}
