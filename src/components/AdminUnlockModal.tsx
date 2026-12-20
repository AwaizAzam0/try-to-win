import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Grid,
  Lock,
  LogOut,
  Play,
  Save,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { AdminLoginLimiter, verifyAdminCredentials } from '../game/adminAuth';
import { LEVELS } from '../game/levels';
import { STAGES_PER_LEVEL } from '../game/stages';
import type { HudSnapshot } from '../game/types';

interface AdminUnlockModalProps {
  snap: HudSnapshot;
  onUnlockSuccess: () => void;
  onLaunchStage: (levelIdx: number, stageIdx: number) => void;
  onBrowseAllLevels: () => void;
  onSaveUnlockToDevice: () => void;
  onExitAdmin: () => void;
  onBackToGame: () => void;
}

export function AdminUnlockModal({
  snap,
  onUnlockSuccess,
  onLaunchStage,
  onBrowseAllLevels,
  onSaveUnlockToDevice,
  onExitAdmin,
  onBackToGame,
}: AdminUnlockModalProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const cardBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : pal.tileDark;
  const borderCol = isDark ? '#F2C94C' : pal.tileDark;
  const shadowCol = isDark ? '#000000' : pal.tileDark;

  const limiterRef = useRef(new AdminLoginLimiter(5, 10_000));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [lockSeconds, setLockSeconds] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const [selectedLevel, setSelectedLevel] = useState(snap.levelIndex + 1);
  const [selectedStage, setSelectedStage] = useState(snap.stageIndex);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const next = limiterRef.current.getRemainingLockSeconds();
      setLockSeconds(next);
      if (next <= 0) setError('');
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;

    const remaining = limiterRef.current.getRemainingLockSeconds();
    if (remaining > 0) {
      setLockSeconds(remaining);
      setError(`Too many tries. Please wait ${remaining}s.`);
      return;
    }

    setChecking(true);
    setError('');
    try {
      const ok = await verifyAdminCredentials(username, password);
      if (ok) {
        limiterRef.current.recordSuccess();
        setUsername('');
        setPassword('');
        onUnlockSuccess();
      } else {
        limiterRef.current.recordFailure();
        const lock = limiterRef.current.getRemainingLockSeconds();
        if (lock > 0) {
          setLockSeconds(lock);
          setError(`Invalid credentials. Locked for ${lock}s.`);
        } else {
          setError('Invalid username or password.');
        }
      }
    } catch {
      setError('Could not verify credentials in this browser.');
    } finally {
      setChecking(false);
    }
  };

  const clampedLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, selectedLevel - 1));
  const previewLevel = LEVELS[clampedLevelIdx];
  const deviceAlreadyUnlocked = snap.highestUnlocked >= LEVELS.length - 1 && !snap.adminUnlocked;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-6"
      style={{ backgroundColor: 'rgba(12, 10, 10, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label={snap.adminUnlocked ? 'Admin studio' : 'Admin unlock'}
    >
      <div
        className="w-full max-w-md p-5 sm:p-7"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${shadowCol}`,
        }}
      >
        {!snap.adminUnlocked ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center"
                  style={{
                    backgroundColor: isDark ? '#F2C94C' : pal.tile,
                    color: isDark ? '#121418' : '#FFFFFF',
                    border: `2.5px solid ${borderCol}`,
                  }}
                >
                  <Lock className="h-4.5 w-4.5" strokeWidth={2.6} />
                </span>
                <div>
                  <h1 className="font-pixel text-lg font-bold uppercase tracking-wide sm:text-xl" style={{ color: ink }}>
                    Admin Access
                  </h1>
                  <p className="text-[11px] opacity-75" style={{ color: ink }}>
                    Creator level unlock portal
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" autoComplete="off">
              <div>
                <label
                  htmlFor="admin-username"
                  className="font-pixel block text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: ink }}
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  name="admin-username"
                  type="text"
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="mt-1.5 w-full px-3 py-2.5 text-sm font-medium outline-none"
                  style={{
                    backgroundColor: subSurface,
                    color: ink,
                    border: `2.5px solid ${borderCol}`,
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="font-pixel block text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: ink }}
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    name="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    spellCheck={false}
                    autoCapitalize="none"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full px-3 py-2.5 pr-11 text-sm font-medium outline-none"
                    style={{
                      backgroundColor: subSurface,
                      color: ink,
                      border: `2.5px solid ${borderCol}`,
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center opacity-75 hover:opacity-100"
                    style={{ color: ink }}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: '#FEE2E2',
                    color: '#991B1B',
                    border: '2px solid #991B1B',
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={checking || lockSeconds > 0}
                className="font-pixel mt-1 flex w-full cursor-pointer items-center justify-center gap-2 py-3 text-sm font-bold uppercase tracking-wider transition-transform active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: isDark ? '#F2C94C' : pal.tile,
                  color: isDark ? '#121418' : '#FFFFFF',
                  border: `3px solid ${borderCol}`,
                  boxShadow: `3px 3px 0px ${shadowCol}`,
                }}
              >
                <Unlock className="h-4 w-4" strokeWidth={2.5} />
                {checking ? 'Verifying...' : lockSeconds > 0 ? `Locked (${lockSeconds}s)` : 'Unlock All Levels'}
              </button>

              <button
                type="button"
                onClick={onBackToGame}
                className="font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: subSurface,
                  color: ink,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
                Back to Game
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center"
                  style={{
                    backgroundColor: '#16A34A',
                    color: '#FFFFFF',
                    border: `2.5px solid ${borderCol}`,
                  }}
                >
                  <ShieldCheck className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h1 className="font-pixel text-lg font-bold uppercase tracking-wide sm:text-xl" style={{ color: ink }}>
                    Admin Unlocked
                  </h1>
                  <p className="text-[11px] font-medium opacity-80" style={{ color: ink }}>
                    All 100 levels · 300 stages ready for tutorials
                  </p>
                </div>
              </div>
            </div>

            <div
              className="mt-4 p-3.5"
              style={{
                backgroundColor: subSurface,
                border: `2.5px solid ${borderCol}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-level-num"
                  className="font-pixel text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: ink }}
                >
                  Jump to Level
                </label>
                <input
                  id="admin-level-num"
                  type="number"
                  min={1}
                  max={LEVELS.length}
                  value={selectedLevel}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      setSelectedLevel(Math.max(1, Math.min(LEVELS.length, n)));
                    }
                  }}
                  className="font-pixel w-20 px-2 py-1 text-center text-sm font-bold tabular-nums outline-none"
                  style={{
                    backgroundColor: cardBg,
                    color: ink,
                    border: `2px solid ${borderCol}`,
                  }}
                />
              </div>

              <input
                type="range"
                aria-label="Level slider"
                min={1}
                max={LEVELS.length}
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(Number(e.target.value))}
                className="mt-2.5 w-full cursor-pointer accent-[#C95439]"
              />

              <p className="mt-1.5 text-xs font-semibold" style={{ color: ink }}>
                L{previewLevel.index + 1}: {previewLevel.name}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {Array.from({ length: STAGES_PER_LEVEL }, (_, sIdx) => {
                  const active = selectedStage === sIdx;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedStage(sIdx)}
                      className="font-pixel cursor-pointer py-1.5 text-xs font-bold uppercase"
                      style={{
                        backgroundColor: active ? (isDark ? '#F2C94C' : pal.tile) : cardBg,
                        color: active ? (isDark ? '#121418' : '#FFFFFF') : ink,
                        border: `2px solid ${borderCol}`,
                      }}
                    >
                      Stage {sIdx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onLaunchStage(clampedLevelIdx, selectedStage)}
                className="font-pixel mt-3 flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: isDark ? '#F2C94C' : pal.tile,
                  color: isDark ? '#121418' : '#FFFFFF',
                  border: `2.5px solid ${borderCol}`,
                  boxShadow: `3px 3px 0px ${shadowCol}`,
                }}
              >
                <Play className="h-4 w-4 fill-current" />
                Play L{clampedLevelIdx + 1} · S{selectedStage + 1}
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={onBrowseAllLevels}
                className="font-pixel flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: subSurface,
                  color: ink,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <Grid className="h-4 w-4" strokeWidth={2.4} />
                Open All 100 Levels
              </button>

              <button
                type="button"
                onClick={() => {
                  onSaveUnlockToDevice();
                  setSavedNotice(true);
                }}
                className="font-pixel flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-[11px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: savedNotice || deviceAlreadyUnlocked ? '#DCFCE7' : subSurface,
                  color: savedNotice || deviceAlreadyUnlocked ? '#166534' : ink,
                  border: `2.5px solid ${savedNotice || deviceAlreadyUnlocked ? '#166534' : borderCol}`,
                }}
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    Saved to This Browser
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" strokeWidth={2.4} />
                    Save Unlock to This Browser
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onExitAdmin}
                className="font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase tracking-wider opacity-85 hover:opacity-100"
                style={{
                  backgroundColor: 'transparent',
                  color: ink,
                  border: `2px solid ${borderCol}`,
                }}
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={2.4} />
                Lock &amp; Return to Game
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
