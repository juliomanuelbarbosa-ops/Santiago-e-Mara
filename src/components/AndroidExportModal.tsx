import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, X } from 'lucide-react';
import { useState } from 'react';
import { ANDROID_REPO_FILES } from '../android/androidProjectFiles';

interface AndroidExportModalProps {
  onClose: () => void;
}

export function AndroidExportModal({ onClose }: AndroidExportModalProps) {
  const [selectedPath, setSelectedPath] = useState(ANDROID_REPO_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedFile =
    ANDROID_REPO_FILES.find((f) => f.path === selectedPath) ?? ANDROID_REPO_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      for (const file of ANDROID_REPO_FILES) {
        zip.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AsAventurasDeSantiagoEMara-Android.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-export-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0914]/86 p-3 sm:p-6"
    >
      <div className="storybook-card flex h-[86vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-3xl text-[#FFFDF7]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 px-5 py-4">
          <div>
            <h2 id="android-export-title" className="font-display text-xl font-bold">
              Android Native Project &amp; GitHub APK Pipeline
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Push-ready Kotlin + Jetpack Compose + SceneView repository · Opus 3-stem audio ·
              Downloadable biome packs · Arcos de Valdevez OSM pipeline
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="storybook-pill-btn flex items-center gap-2 rounded-xl border border-[#FEF08A] bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#1F130B] hover:bg-[#FBBF24] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{downloading ? 'Packaging ZIP...' : 'Download Android ZIP'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Android Project Export"
              className="storybook-pill-btn flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#252038] text-[#E2E8F0] hover:bg-[#342D4D] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* File Tree + Code Viewer */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav
            aria-label="Android repository files"
            className="flex max-h-44 shrink-0 flex-row gap-1 overflow-x-auto border-b border-white/10 bg-[#141120] p-2.5 md:max-h-none md:w-72 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r"
          >
            {ANDROID_REPO_FILES.map((file) => {
              const active = file.path === selectedFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium whitespace-nowrap md:whitespace-normal md:break-all cursor-pointer ${
                    active
                      ? 'bg-[#2C2545] text-[#FDE047]'
                      : 'text-[#CBD5E1] hover:bg-[#1F1B31] hover:text-white'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                  <span>{file.path}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#0F0D1A]">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
              <span className="font-mono-num min-w-0 truncate text-xs font-semibold text-[#7DD3FC]">
                {selectedFile.path}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="storybook-pill-btn flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1F1B31] px-3 py-1.5 text-xs font-semibold text-[#E2E8F0] hover:bg-[#2D2745] whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy File</span>
                  </>
                )}
              </button>
            </div>

            <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-[#E2E8F0] select-text">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
