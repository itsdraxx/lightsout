import React, { useRef, useState } from 'react';
import { X, Upload, Trash2, Download, FileUp, ShieldAlert, Image as ImageIcon } from 'lucide-react';
import type { DriverResult } from '../types';

interface HostToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  customLogo: string | null;
  onUploadLogo: (dataUrl: string | null) => void;
  results: DriverResult[];
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (data: DriverResult[]) => void;
  onClearAll: () => void;
}

export const HostToolsModal: React.FC<HostToolsModalProps> = ({
  isOpen,
  onClose,
  customLogo,
  onUploadLogo,
  results,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onClearAll,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadLogo(reader.result);
        setStatusMsg('Logo saved to local cache!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportJSON(parsed);
          setStatusMsg(`Imported ${parsed.length} driver entries!`);
        } else {
          setStatusMsg('Invalid backup JSON format.');
        }
      } catch {
        setStatusMsg('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border-t-4 border-t-[#E10600] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-xl font-black italic text-[#15151E] uppercase">
              HOST PIT WALL TOOLS
            </h3>
            <p className="text-xs font-semibold text-slate-500">
              Logo customization, backup export &amp; leaderboard management
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-[#15151E] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Logo Slot Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {customLogo ? (
                    <img src={customLogo} alt="Logo preview" className="h-full w-full object-contain p-1" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#15151E]">Communize Brand Logo</p>
                  <p className="text-xs text-slate-500">
                    Upload PNG, SVG, or JPG anytime — cached in browser.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15151E] px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {customLogo ? 'Change' : 'Upload'}
                </button>
                {customLogo && (
                  <button
                    type="button"
                    onClick={() => {
                      onUploadLogo(null);
                      setStatusMsg('Logo cleared.');
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Data Backup & Restore */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-bold text-[#15151E]">
              Party Data Backup ({results.length} entries cached)
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Your rankings are automatically stored in dual browser caches (LocalStorage + IndexedDB). Download a backup file anytime.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportCSV}
                disabled={results.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#15151E] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#E10600]" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={onExportJSON}
                disabled={results.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#15151E] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#E10600]" />
                Backup JSON
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json"
                onChange={handleJsonFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#15151E] hover:bg-slate-100 cursor-pointer"
              >
                <FileUp className="h-3.5 w-3.5" />
                Restore JSON
              </button>
            </div>
          </div>

          {/* Danger Zone: Reset Leaderboard */}
          <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-[#E10600] shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#15151E]">Reset Party Leaderboard</p>
                  <p className="text-xs text-slate-600">
                    Protected 2-step reset so party scores are never lost by mistake.
                  </p>
                </div>
              </div>

              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      setStatusMsg('Leaderboard cleared.');
                    }}
                    className="rounded-lg bg-[#E10600] px-3 py-2 text-xs font-extrabold text-white cursor-pointer"
                  >
                    YES, CLEAR ALL
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg bg-white px-2.5 py-2 text-xs font-bold text-slate-600 border border-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={results.length === 0}
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-bold text-[#E10600] hover:bg-red-100 disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700 text-center">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
