import { useEffect, useRef, useState } from 'react';
import type { Palette } from '../game/types';

interface TouchControlsProps {
  palette: Palette;
  rotated?: boolean;
  compact?: boolean;
  onMoveChange: (left: boolean, right: boolean) => void;
  onJumpChange: (pressed: boolean) => void;
}

/**
 * Retro amber-outlined mobile touch controls inspired by classic troll platformers:
 * - Bottom-left rectangular Left & Right buttons supporting smooth thumb-sliding between them.
 * - Bottom-right pentagon/house-shaped Jump button.
 */
export function TouchControls({
  palette,
  rotated = false,
  compact = false,
  onMoveChange,
  onJumpChange,
}: TouchControlsProps) {
  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);
  const movePadRef = useRef<HTMLDivElement | null>(null);
  const movePointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);
  const activeMoveRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const activeJumpRef = useRef(false);
  const moveCbRef = useRef(onMoveChange);
  const jumpCbRef = useRef(onJumpChange);
  moveCbRef.current = onMoveChange;
  jumpCbRef.current = onJumpChange;

  useEffect(() => {
    return () => {
      if (activeMoveRef.current.left || activeMoveRef.current.right) {
        activeMoveRef.current = { left: false, right: false };
        moveCbRef.current(false, false);
      }
      if (activeJumpRef.current) {
        activeJumpRef.current = false;
        jumpCbRef.current(false);
      }
    };
  }, []);

  const updateMoveFromPointer = (clientX: number, clientY: number) => {
    const el = movePadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // When parent stage is rotated 90deg clockwise, visual Left -> Right runs along screen Y
    const isLeft = rotated ? clientY < rect.top + rect.height / 2 : clientX < rect.left + rect.width / 2;
    const isRight = !isLeft;
    if (activeMoveRef.current.left === isLeft && activeMoveRef.current.right === isRight) {
      return;
    }
    activeMoveRef.current = { left: isLeft, right: isRight };
    setLeftActive(isLeft);
    setRightActive(isRight);
    onMoveChange(isLeft, isRight);
  };

  const handleMovePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    movePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on unsupported synthetic events
    }
    updateMoveFromPointer(e.clientX, e.clientY);
  };

  const handleMovePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateMoveFromPointer(e.clientX, e.clientY);
  };

  const handleMovePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    movePointerId.current = null;
    if (activeMoveRef.current.left || activeMoveRef.current.right) {
      activeMoveRef.current = { left: false, right: false };
      setLeftActive(false);
      setRightActive(false);
      onMoveChange(false, false);
    }
  };

  const handleJumpPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    jumpPointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on unsupported synthetic events
    }
    if (!activeJumpRef.current) {
      activeJumpRef.current = true;
      setJumpActive(true);
      onJumpChange(true);
    }
  };

  const handleJumpPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (jumpPointerId.current !== e.pointerId) return;
    jumpPointerId.current = null;
    if (activeJumpRef.current) {
      activeJumpRef.current = false;
      setJumpActive(false);
      onJumpChange(false);
    }
  };

  const strokeColor = palette.buttonStroke;
  const fillActive = palette.buttonStroke;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex select-none items-end justify-between ${
        compact ? 'px-4 pb-3' : 'px-4 pb-4 sm:px-6 sm:pb-6'
      }`}
      style={{
        paddingBottom: rotated || compact ? '12px' : 'max(16px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left + Right thumb-slideable direction pad */}
      <div
        ref={movePadRef}
        onPointerDown={handleMovePointerDown}
        onPointerMove={handleMovePointerMove}
        onPointerUp={handleMovePointerUp}
        onPointerCancel={handleMovePointerUp}
        onLostPointerCapture={handleMovePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="touch-btn pointer-events-auto flex items-center gap-3"
        aria-label="Move controls"
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Move left"
          onClick={(e) => e.preventDefault()}
          onContextMenu={(e) => e.preventDefault()}
          className="touch-btn flex h-14 w-16 items-center justify-center transition-transform duration-75 sm:h-16 sm:w-20"
          style={{
            backgroundColor: leftActive ? fillActive : 'rgba(255, 255, 255, 0.25)',
            border: `3.5px solid ${strokeColor}`,
            borderRadius: '6px',
            transform: leftActive ? 'scale(0.95)' : 'scale(1)',
          }}
        >
          <svg viewBox="0 0 24 24" className="pointer-events-none h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true">
            <path
              d="M15 5L7 12L15 19"
              fill="none"
              stroke={leftActive ? '#FFFFFF' : strokeColor}
              strokeWidth="3.5"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Move right"
          onClick={(e) => e.preventDefault()}
          onContextMenu={(e) => e.preventDefault()}
          className="touch-btn flex h-14 w-16 items-center justify-center transition-transform duration-75 sm:h-16 sm:w-20"
          style={{
            backgroundColor: rightActive ? fillActive : 'rgba(255, 255, 255, 0.25)',
            border: `3.5px solid ${strokeColor}`,
            borderRadius: '6px',
            transform: rightActive ? 'scale(0.95)' : 'scale(1)',
          }}
        >
          <svg viewBox="0 0 24 24" className="pointer-events-none h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true">
            <path
              d="M9 5L17 12L9 19"
              fill="none"
              stroke={rightActive ? '#FFFFFF' : strokeColor}
              strokeWidth="3.5"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </button>
      </div>

      {/* Pentagon / house-shaped Jump button matching Video 3 */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Jump"
        onPointerDown={handleJumpPointerDown}
        onPointerUp={handleJumpPointerUp}
        onPointerCancel={handleJumpPointerUp}
        onLostPointerCapture={handleJumpPointerUp}
        onClick={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="touch-btn pointer-events-auto flex h-16 w-20 items-center justify-center transition-transform duration-75 sm:h-20 sm:w-24"
        style={{
          transform: jumpActive ? 'scale(0.94)' : 'scale(1)',
        }}
      >
        <svg viewBox="0 0 88 72" className="pointer-events-none h-full w-full" aria-hidden="true">
          <polygon
            points="6,66 6,28 44,6 82,28 82,66"
            fill={jumpActive ? fillActive : 'rgba(255, 255, 255, 0.25)'}
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinejoin="miter"
          />
          <path
            d="M31 46L44 31L57 46"
            fill="none"
            stroke={jumpActive ? '#FFFFFF' : strokeColor}
            strokeWidth="5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </button>
    </div>
  );
}
