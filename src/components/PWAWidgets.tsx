import { Download, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function PWAInstallButton({
  variant = 'primary',
  className = '',
}: {
  variant?: 'primary' | 'subtle';
  className?: string;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
      : 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#0B132B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={`${baseClass} ${className}`}>
        <Download className="h-4 w-4" aria-hidden="true" />
        Installer l’app
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`${baseClass} ${className}`}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Installer sur Android
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B132B]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Installer AI Marketing Pro"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-slate-200">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-bold text-[#0B132B]">
                {isIOS ? 'Installer sur iPhone / iPad' : 'Installer sur Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600 leading-relaxed">
              {isIOS ? (
                <>
                  <p>1. Ouvrez ce lien dans Safari.</p>
                  <p>2. Appuyez sur le bouton Partager en bas de l’écran.</p>
                  <p>3. Choisissez « Sur l’écran d’accueil » puis valider.</p>
                </>
              ) : (
                <>
                  <p>1. Ouvrez cette application dans Chrome sur votre téléphone Android.</p>
                  <p>2. Appuyez sur le menu (trois points en haut à droite).</p>
                  <p>
                    3. Sélectionnez « Installer l’application » ou « Ajouter à l’écran d’accueil »
                    pour un accès rapide plein écran.
                  </p>
                </>
              )}
              <p className="pt-2 text-xs text-slate-500 border-t border-slate-100">
                Pour générer un fichier APK natif installable, consultez le guide inclus dans
                Paramètres → Export Android APK.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0B132B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#142042] transition-colors"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md flex items-center justify-center gap-2 rounded-xl bg-[#0B132B] px-4 py-2.5 text-xs font-medium text-white border border-violet-500/40"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
      <span>Mode hors ligne — reconnectez-vous pour générer du contenu IA.</span>
    </div>
  );
}
