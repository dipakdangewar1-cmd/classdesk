import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'subtle' | 'solid';
  className?: string;
}

export function PWAInstallButton({ variant = 'subtle', className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const baseStyles =
    variant === 'solid'
      ? 'bg-slate-900 text-white hover:bg-slate-800 border border-slate-900'
      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${baseStyles} ${className}`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="animate-panel w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-guide-title" className="text-lg font-bold text-slate-900">
                  Install ClassDesk App
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Launch the dashboard, kiosk, or Student Pass directly from your home screen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close install instructions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">01</span>
                  <span>
                    Tap the <Share className="inline h-4 w-4 text-slate-900" /> <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">02</span>
                  <span>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">03</span>
                  <span>
                    Tap <strong>Add</strong> to pin ClassDesk as a standalone app.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">01</span>
                  <span>Open browser menu (three dots) in Chrome, Edge, or Android browser.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">02</span>
                  <span>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700">03</span>
                  <span>Confirm to run ClassDesk full-screen on desktop or reception tablet.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
