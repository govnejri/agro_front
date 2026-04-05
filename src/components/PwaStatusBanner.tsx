import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function PwaStatusBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div className="fixed top-3 left-3 right-3 md:left-auto md:right-4 md:w-[360px] z-[9999]">
      <div className="rounded-2xl border border-slate-700/60 bg-slate-950/95 px-4 py-3 text-slate-100 shadow-2xl backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-amber-500/15 p-2 text-amber-300">
            <WifiOff className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Offline mode</p>
            <p className="text-xs text-slate-300">
              The app shell and cached assets remain available. Live API calls will retry when the connection returns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
