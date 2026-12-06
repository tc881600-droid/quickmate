import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { BrutalButton } from './BrutalButton';

export function PWAInstallButton({ className = '' }: { className?: string }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
        Installed on this device
      </span>
    );
  }

  if (isInstallable) {
    return (
      <BrutalButton
        variant="primary"
        size="sm"
        icon={<Download className="w-4 h-4" />}
        onClick={install}
        className={className}
      >
        Install Offline App
      </BrutalButton>
    );
  }

  return (
    <>
      <BrutalButton
        variant="secondary"
        size="sm"
        icon={<Smartphone className="w-4 h-4" />}
        onClick={() => setShowGuide(true)}
        className={className}
      >
        {isIOS ? 'Install on iOS' : 'How to Install Offline'}
      </BrutalButton>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install app instructions"
        >
          <div className="w-full max-w-sm rounded-[10px] border-[1.5px] border-[#0A0A0A] dark:border-[#3E3E47] bg-white dark:bg-[#141416] p-5 brutal-shadow space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base">Install for Offline Use</h3>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-[6px] cursor-pointer text-[#52524E] dark:text-[#A1A19A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-xs leading-relaxed text-[#52524E] dark:text-[#A1A19A]">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Launch QuickMate anytime — even offline.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#52524E] dark:text-[#A1A19A]">
                Open your browser menu (or address-bar install icon) and select <strong>Install App</strong> or <strong>Add to Home Screen</strong> to run all tools offline.
              </p>
            )}
            <BrutalButton size="sm" variant="primary" className="w-full" onClick={() => setShowGuide(false)}>
              Got it
            </BrutalButton>
          </div>
        </div>
      )}
    </>
  );
}
