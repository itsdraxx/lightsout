import { useEffect, useMemo, useState, useCallback } from 'react';
import { Header } from './components/Header';
import { ReactionStage } from './components/ReactionStage';
import { Leaderboard } from './components/Leaderboard';
import { HostToolsModal } from './components/HostToolsModal';
import type { DriverResult } from './types';
import {
  exportResultsCSV,
  loadCustomLogo,
  loadResultsSync,
  loadSoundPreference,
  recoverResultsFromIDB,
  saveCustomLogo,
  saveResultsSync,
  saveSoundPreference,
  sortLeaderboard,
} from './utils/storage';
import { soundEngine } from './utils/sound';

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function App() {
  const [results, setResults] = useState<DriverResult[]>(() => loadResultsSync());
  const [latestResultId, setLatestResultId] = useState<string | null>(null);
  const [customLogo, setCustomLogo] = useState<string | null>(() => loadCustomLogo());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const pref = loadSoundPreference();
    soundEngine.setEnabled(pref);
    return pref;
  });
  const [hostToolsOpen, setHostToolsOpen] = useState(false);

  // Recover from IndexedDB if localStorage was wiped externally
  useEffect(() => {
    if (results.length === 0) {
      void recoverResultsFromIDB().then((recovered) => {
        if (recovered && recovered.length > 0) {
          setResults(recovered);
        }
      });
    }
  }, []); // run once on mount

  // Sync across tabs if needed
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'communize_f1_results_v1') {
        setResults(loadResultsSync());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const sortedLeaderboard = useMemo(() => sortLeaderboard(results), [results]);

  const handleRecordResult = useCallback((newResult: DriverResult) => {
    setResults((prev) => {
      const next = [...prev, newResult];
      saveResultsSync(next);
      return next;
    });
    setLatestResultId(newResult.id);
  }, []);

  const handleDeleteEntry = useCallback((id: string) => {
    setResults((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveResultsSync(next);
      return next;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    setResults([]);
    setLatestResultId(null);
    saveResultsSync([]);
  }, []);

  const handleImportJSON = useCallback((imported: DriverResult[]) => {
    const validItems = imported.filter(
      (item): item is DriverResult =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (typeof item.reactionMs === 'number' || item.reactionMs === null)
    );
    setResults(validItems);
    saveResultsSync(validItems);
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    saveSoundPreference(next);
    if (next) {
      soundEngine.unlock();
      soundEngine.playUiTick();
    }
  };

  const handleUploadLogo = (dataUrl: string | null) => {
    setCustomLogo(dataUrl);
    saveCustomLogo(dataUrl);
  };

  const handleExportCSV = () => {
    const csv = exportResultsCSV(results);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`communize-f1-reaction-rankings-${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleExportJSON = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      `communize-f1-backup-${stamp}.json`,
      JSON.stringify(results, null, 2),
      'application/json'
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        customLogo={customLogo}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenHostTools={() => setHostToolsOpen(true)}
        totalDrivers={results.length}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-5 sm:px-6 sm:py-7 space-y-6 sm:space-y-8">
        <ReactionStage
          existingResults={results}
          sortedLeaderboard={sortedLeaderboard}
          onRecordResult={handleRecordResult}
        />

        <Leaderboard
          sortedResults={sortedLeaderboard}
          latestResultId={latestResultId}
          onDeleteEntry={handleDeleteEntry}
          onExportCSV={handleExportCSV}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs font-semibold text-slate-500">
        <div className="mx-auto max-w-5xl px-4 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[#15151E]">COMMUNIZE</strong>{' '}
            <span className="text-[#E10600] font-bold">F1 REACTION TEST</span> · PARTY EDITION
          </span>
          <span>100% Frontend · Dual Local Cache (LocalStorage + IndexedDB)</span>
        </div>
      </footer>

      <HostToolsModal
        isOpen={hostToolsOpen}
        onClose={() => setHostToolsOpen(false)}
        customLogo={customLogo}
        onUploadLogo={handleUploadLogo}
        results={results}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onClearAll={handleClearAll}
      />
    </div>
  );
}

export default App;
