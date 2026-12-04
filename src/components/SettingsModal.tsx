import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Copy,
  Download,
  Gauge,
  Music,
  RotateCcw,
  Smartphone,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { DifficultyId, PerformanceMode, SaveProgress, TouchSize } from '../types/game';
import {
  DIFFICULTIES,
  encodeSaveBase64,
  exportSavePayload,
  importSaveData,
} from '../utils/storage';
import { usePWAInstall } from '../utils/usePWAInstall';
import { MivraEmblem } from './MivraEmblem';

interface SettingsModalProps {
  open: boolean;
  progress: SaveProgress;
  onClose: () => void;
  onUpdateProgress: (next: SaveProgress) => void;
  onWatchStory: () => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  progress,
  onClose,
  onUpdateProgress,
  onWatchStory,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [backupInput, setBackupInput] = useState('');
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  const difficulties: Array<{ id: DifficultyId; desc: string }> = [
    { id: 'easy', desc: '5 قلوب · أعداء أبطأ · 8ث قدرة' },
    { id: 'normal', desc: '3 قلوب · سرعة متوازنة · 12ث قدرة' },
    { id: 'hard', desc: 'قلبان · أعداء أسرع · 18ث · شارة ذهبية' },
  ];

  const touchSizes: Array<{ id: TouchSize; labelAr: string }> = [
    { id: 'small', labelAr: 'صغير' },
    { id: 'medium', labelAr: 'متوسط' },
    { id: 'large', labelAr: 'كبير' },
  ];

  const toggleField = (field: 'sfxEnabled' | 'musicEnabled' | 'hapticsEnabled') => {
    const next: SaveProgress = {
      ...progress,
      [field]: !progress[field],
    };
    soundEngine.unlock();
    soundEngine.configure(next.sfxEnabled, next.musicEnabled, next.hapticsEnabled);
    onUpdateProgress(next);
  };

  const handleDownloadJson = () => {
    const json = exportSavePayload(progress);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mivra-quest-save.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBackupStatus({ ok: true, msg: 'تم تصدير ملف التقدم (mivra-quest-save.json).' });
  };

  const handleCopyBase64 = async () => {
    const code = encodeSaveBase64(progress);
    setBackupInput(code);
    try {
      await navigator.clipboard?.writeText(code);
      setBackupStatus({ ok: true, msg: 'تم نسخ رمز الحفظ إلى الحافظة!' });
    } catch {
      setBackupStatus({ ok: true, msg: 'تم توليد رمز الحفظ في الحقل أدناه لنسخه.' });
    }
  };

  const handleImportText = (raw: string) => {
    const res = importSaveData(raw);
    if (!res.ok) {
      setBackupStatus({ ok: false, msg: res.errorAr });
      return;
    }
    soundEngine.configure(res.progress.sfxEnabled, res.progress.musicEnabled, res.progress.hapticsEnabled);
    onUpdateProgress(res.progress);
    setBackupInput('');
    setBackupStatus({ ok: true, msg: 'تمت استعادة التقدم بنجاح!' });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const currentTouchSize = progress.touchSize ?? 'medium';
  const currentTouchOpacity = progress.touchOpacity ?? 85;
  const currentPerfMode: PerformanceMode = progress.performanceMode ?? 'high';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="الإعدادات"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#121216] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-xl font-black text-white">الإعدادات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5" style={{ touchAction: 'pan-y' }}>
          {/* Difficulty Selection */}
          <div>
            <p className="mb-2.5 text-sm font-bold text-zinc-300">مستوى الصعوبة</p>
            <div className="grid grid-cols-3 gap-2.5">
              {difficulties.map((d) => {
                const cfg = DIFFICULTIES[d.id];
                const selected = progress.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onUpdateProgress({ ...progress, difficulty: d.id })}
                    className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-right transition-colors ${
                      selected
                        ? 'border-[#00B87C] bg-[#00B87C]/15 text-white'
                        : 'border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-base font-black">{cfg.labelAr}</span>
                    <span className="mt-1 text-[11px] leading-snug text-zinc-400">{d.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio & Haptic Toggles */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => toggleField('sfxEnabled')}
              className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold ${
                progress.sfxEnabled
                  ? 'border-[#00B87C]/60 bg-[#00B87C]/15 text-white'
                  : 'border-white/10 bg-zinc-900 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#00B87C]" />
                المؤثرات الصوتية
              </span>
              <span className="text-xs font-black">{progress.sfxEnabled ? 'مفعّل' : 'مغلق'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleField('musicEnabled')}
              className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold ${
                progress.musicEnabled
                  ? 'border-[#00B87C]/60 bg-[#00B87C]/15 text-white'
                  : 'border-white/10 bg-zinc-900 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Music className="h-4 w-4 text-[#00B87C]" />
                الموسيقى
              </span>
              <span className="text-xs font-black">{progress.musicEnabled ? 'مفعّل' : 'مغلق'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleField('hapticsEnabled')}
              className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold ${
                progress.hapticsEnabled
                  ? 'border-[#00B87C]/60 bg-[#00B87C]/15 text-white'
                  : 'border-white/10 bg-zinc-900 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#00B87C]" />
                الاهتزاز
              </span>
              <span className="text-xs font-black">{progress.hapticsEnabled ? 'مفعّل' : 'مغلق'}</span>
            </button>
          </div>

          {/* Touch Customization & Performance Mode */}
          <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#09090B]/65 p-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold text-zinc-300">حجم أزرار اللمس</p>
              <div className="grid grid-cols-3 gap-2">
                {touchSizes.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onUpdateProgress({ ...progress, touchSize: sz.id })}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-extrabold transition ${
                      currentTouchSize === sz.id
                        ? 'border-[#00B87C] bg-[#00B87C]/20 text-white'
                        : 'border-white/10 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    {sz.labelAr}
                  </button>
                ))}
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                  <span>شفافية الأزرار</span>
                  <span className="font-mono-num text-[#00B87C]">{currentTouchOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={currentTouchOpacity}
                  aria-label="شفافية أزرار اللمس"
                  onChange={(e) =>
                    onUpdateProgress({ ...progress, touchOpacity: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full accent-[#00B87C]"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-zinc-300">
                <Gauge className="h-3.5 w-3.5 text-[#00B87C]" />
                <span>جودة المؤثرات البصرية</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateProgress({ ...progress, performanceMode: 'high' })}
                  className={`cursor-pointer rounded-xl border p-2.5 text-right transition ${
                    currentPerfMode === 'high'
                      ? 'border-[#00B87C] bg-[#00B87C]/20 text-white'
                      : 'border-white/10 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  <div className="text-xs font-black">عالية</div>
                  <div className="mt-0.5 text-[10px] text-zinc-400">كامل الجزيئات والأضواء</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProgress({ ...progress, performanceMode: 'balanced' })}
                  className={`cursor-pointer rounded-xl border p-2.5 text-right transition ${
                    currentPerfMode === 'balanced'
                      ? 'border-[#FFB800] bg-[#FFB800]/15 text-white'
                      : 'border-white/10 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  <div className="text-xs font-black">متوازنة</div>
                  <div className="mt-0.5 text-[10px] text-zinc-400">سلاسة 60fps للأجهزة الخفيفة</div>
                </button>
              </div>
              <p className="mt-2.5 text-[11px] text-zinc-400">
                ذراع التحكم (Gamepad): يُدعم تلقائياً عند التوصيل مع تعتيم أزرار اللمس.
              </p>
            </div>
          </div>

          {/* Save Backup Export & Import */}
          <div className="rounded-2xl border border-white/10 bg-[#09090B]/65 p-4">
            <p className="mb-2.5 text-xs font-bold text-zinc-300">حفظ واستعادة التقدم (Backup)</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-bold text-white hover:bg-zinc-700"
              >
                <Download className="h-3.5 w-3.5 text-[#00B87C]" />
                <span>تصدير ملف JSON</span>
              </button>

              <button
                type="button"
                onClick={handleCopyBase64}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-bold text-white hover:bg-zinc-700"
              >
                <Copy className="h-3.5 w-3.5 text-[#FFB800]" />
                <span>نسخ رمز الحفظ</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
              >
                <Upload className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>استيراد ملف JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={backupInput}
                onChange={(e) => setBackupInput(e.target.value)}
                placeholder="الصق رمز الحفظ (Base64) أو JSON هنا..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-[#00B87C] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleImportText(backupInput)}
                className="cursor-pointer rounded-xl bg-[#00B87C] px-4 py-2 text-xs font-black text-[#09090B] hover:opacity-95"
              >
                استعادة
              </button>
            </div>

            {backupStatus && (
              <p
                className={`mt-2 text-xs font-bold ${
                  backupStatus.ok ? 'text-[#00B87C]' : 'text-[#FF1E42]'
                }`}
              >
                {backupStatus.msg}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onWatchStory}
              className="flex cursor-pointer items-center gap-2 rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-700"
            >
              <BookOpen className="h-4 w-4 text-[#00B87C]" />
              <span>مشاهدة القصة</span>
            </button>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#00B87C] px-4 py-2.5 text-sm font-black text-[#09090B] hover:opacity-95"
              >
                <Download className="h-4 w-4" />
                <span>تثبيت اللعبة</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSHint((v) => !v)}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white"
              >
                <Download className="h-4 w-4 text-[#00B87C]" />
                <span>تثبيت على iOS</span>
              </button>
            )}

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#FF1E42]/40 bg-[#FF1E42]/10 px-4 py-2.5 text-sm font-bold text-[#FF1E42] hover:bg-[#FF1E42]/20"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة ضبط التقدم</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#FF1E42]/50 bg-[#FF1E42]/15 px-3 py-1.5">
                <span className="text-xs font-bold text-white">تأكيد الحذف؟</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="cursor-pointer rounded-lg bg-[#FF1E42] px-3 py-1 text-xs font-black text-white"
                >
                  نعم، احذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="cursor-pointer rounded-lg bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-200"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>

          {showIOSHint && (
            <p className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-2.5 text-xs text-zinc-300">
              اضغط على زر المشاركة في Safari ثم اختر «إضافة إلى الشاشة الرئيسية».
            </p>
          )}

          {/* MIVRA Developer Footer Card */}
          <div className="rounded-2xl border border-white/10 bg-[#09090B] p-4">
            <div className="flex items-center gap-4">
              <img
                src="/icon.svg"
                alt="MIVRA Quest"
                className="h-14 w-14 shrink-0 rounded-2xl"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-base font-black text-white">MIVRA Quest</span>
                  <span className="font-mono-num text-xs font-extrabold text-[#00B87C]">V1.0</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  من تطوير MIVRA (ميرفا) — لعبة مغامرات ومنصّات محلية بالكامل.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center border-t border-white/10 pt-3">
              <MivraEmblem className="h-9 w-9" />
              <span className="font-display mt-1 text-xs font-black tracking-[0.2em] text-white">
                MIVRA
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
