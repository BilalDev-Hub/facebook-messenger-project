import { Download, X } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';

export function ImageLightbox() {
  const { lightboxUrl, setLightboxUrl } = useUiStore();
  if (!lightboxUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={() => setLightboxUrl(null)}
    >
      <div className="absolute top-4 right-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
        <a
          href={lightboxUrl}
          download
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          title="Download image"
        >
          <Download className="h-5 w-5" />
        </a>
        <button
          type="button"
          onClick={() => setLightboxUrl(null)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          title="Close preview"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <img
        src={lightboxUrl}
        alt="Preview"
        className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
