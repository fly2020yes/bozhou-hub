import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * 图片输入：点击选择、拖拽或 Ctrl+V 粘贴截图。
 * 选中后显示预览，children 可叠加在预览之上（如识别框）。
 */
interface Props {
  file: Blob | null;
  onFile: (f: Blob | null) => void;
  hint?: ReactNode;
  minHeight?: number;
  overlay?: (size: { w: number; h: number }) => ReactNode;
}

export function ImageInput({ file, onFile, hint, minHeight = 260, overlay }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      setSize(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) {
        e.preventDefault();
        onFile(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onFile]);

  const pick = (list: FileList | null) => {
    const f = list && [...list].find((x) => x.type.startsWith('image/'));
    if (f) onFile(f);
  };

  return (
    <div
      className={`img-input${drag ? ' is-drag' : ''}${url ? ' has-img' : ''}`}
      style={{ minHeight }}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        pick(e.dataTransfer.files);
      }}
    >
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files)} />
      {url ? (
        <>
          <div className="img-input-stage">
            <div className="img-input-wrap">
              <img
                src={url}
                alt="输入图片"
                onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              />
              {size && overlay && <div className="img-input-overlay">{overlay(size)}</div>}
            </div>
          </div>
          <div className="img-input-bar">
            <span className="bz-num">{size ? `${size.w} × ${size.h}` : ''}</span>
            <button type="button" className="bz-btn bz-btn--sm" onClick={() => inputRef.current?.click()}>
              <Icon name="refresh" size={13} />
              换一张
            </button>
            <button type="button" className="bz-btn bz-btn--sm bz-btn--ghost" onClick={() => onFile(null)}>
              <Icon name="x" size={13} />
              清除
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="img-input-empty" onClick={() => inputRef.current?.click()}>
          <span className="img-input-ic">
            <Icon name="upload" size={20} />
          </span>
          <strong>点击选择、拖入图片，或直接 Ctrl + V 粘贴截图</strong>
          <span>{hint ?? '支持 PNG / JPG / WebP，图片只在本机处理'}</span>
        </button>
      )}
    </div>
  );
}
