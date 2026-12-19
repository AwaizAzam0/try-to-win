import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Copy, ExternalLink, Heart, MessageCircle, Search, Send, X } from 'lucide-react';
import { convertFromPkr, CURRENCIES, type CurrencyInfo } from '../game/currencies';
import { AUTHOR_HANDLE, AUTHOR_USERNAME } from '../game/shareCard';
import type { Palette, ThemeId } from '../game/types';

interface GiveNowModalProps {
  palette: Palette;
  theme: ThemeId;
  onClose: () => void;
}

type PresetPkr = 1000 | 3000 | 6000;
type AmountOption = PresetPkr | 'custom';

const PRESET_PKR: { pkr: PresetPkr; pkrLabel: string }[] = [
  { pkr: 1000, pkrLabel: '1,000 PKR' },
  { pkr: 3000, pkrLabel: '3,000 PKR' },
  { pkr: 6000, pkrLabel: '6,000 PKR' },
];

export function buildGiveMessage(amountText: string): string {
  return `Hi, I wanna to help you for (try to win) ${amountText} money. So give me a method how to i help you.`;
}

export function GiveNowModal({ palette, theme, onClose }: GiveNowModalProps) {
  const isDark = theme === 'black';
  const cardBg = isDark ? '#181C24' : theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : palette.tileDark;
  const borderCol = isDark ? '#F2C94C' : palette.tileDark;
  const shadowCol = isDark ? '#000000' : palette.tileDark;
  const accentBg = isDark ? '#F2C94C' : palette.tile;
  const accentInk = isDark ? '#121418' : '#FFFFFF';

  const [step, setStep] = useState<'amount' | 'platform'>('amount');
  const [currency, setCurrency] = useState<CurrencyInfo>(CURRENCIES[0]); // PKR - Pakistan default
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);
  const [currencyQuery, setCurrencyQuery] = useState('');
  const [selectedOption, setSelectedOption] = useState<AmountOption>(1000);
  const [customAmount, setCustomAmount] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (currencyPickerOpen) {
        setCurrencyPickerOpen(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [currencyPickerOpen, onClose]);

  const filteredCurrencies = useMemo(() => {
    const q = currencyQuery.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        `${c.code}-${c.country}`.toLowerCase().includes(q) ||
        `${c.code} - ${c.country}`.toLowerCase().includes(q)
    );
  }, [currencyQuery]);

  const normalizedCustom = customAmount.trim();
  const formattedCustom = normalizedCustom
    ? new RegExp(`\\b${currency.code}\\b`, 'i').test(normalizedCustom)
      ? normalizedCustom
      : `${normalizedCustom} ${currency.code}`
    : '';

  const effectiveAmount =
    selectedOption === 'custom'
      ? formattedCustom
      : convertFromPkr(selectedOption, currency);

  const canContinue = selectedOption !== 'custom' || normalizedCustom.length > 0;
  const message = buildGiveMessage(effectiveAmount || convertFromPkr(1000, currency));

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  const messengerUrl = `https://m.me/${AUTHOR_HANDLE}?text=${encodeURIComponent(message)}`;
  const discordUrl = 'https://discord.com/app';

  const copyMessage = async (note?: string) => {
    try {
      await navigator.clipboard.writeText(message);
      setCopiedMsg(true);
      if (note) setStatusNote(note);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedMsg(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      if (note) setStatusNote(note);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-3 py-5 sm:px-4"
      style={{ backgroundColor: 'rgba(12, 10, 10, 0.62)' }}
      role="dialog"
      aria-modal="true"
      aria-label={step === 'amount' ? 'Give Now' : 'Choose messaging app'}
    >
      <div
        className="flex max-h-full w-full max-w-md flex-col overflow-y-auto p-5 sm:p-6"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${shadowCol}`,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step === 'platform' && (
              <button
                type="button"
                aria-label="Back to amount selection"
                onClick={() => {
                  setStatusNote(null);
                  setStep('amount');
                }}
                className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: subSurface,
                  color: ink,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
              </button>
            )}
            <Heart
              className="h-5 w-5 shrink-0"
              style={{ color: isDark ? '#F2C94C' : palette.saw, fill: isDark ? '#F2C94C' : palette.saw }}
            />
            <h2 className="font-pixel text-lg font-bold uppercase tracking-wide sm:text-xl" style={{ color: ink }}>
              {step === 'amount' ? 'Give Now' : 'Choose App'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close Give Now"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>

        {step === 'amount' ? (
          <div className="mt-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold sm:text-sm" style={{ color: ink }}>
                Want to support <span className="font-pixel">try to win</span>?
              </p>

              {/* Small Currency Switcher Button */}
              <button
                type="button"
                aria-expanded={currencyPickerOpen}
                onClick={() => setCurrencyPickerOpen((v) => !v)}
                className="font-pixel flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: subSurface,
                  color: ink,
                  border: `2px solid ${borderCol}`,
                  boxShadow: `2px 2px 0px ${shadowCol}`,
                }}
              >
                <span>{currency.code}</span>
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Searchable Currency Picker */}
            {currencyPickerOpen && (
              <div
                className="flex flex-col gap-2 p-2.5"
                style={{
                  backgroundColor: subSurface,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 opacity-70"
                    style={{ color: ink }}
                  />
                  <input
                    type="text"
                    value={currencyQuery}
                    onChange={(e) => setCurrencyQuery(e.target.value)}
                    placeholder="Search e.g. PKR-Pakistan, USD-USA, EUR..."
                    autoFocus
                    className="w-full py-1.5 pl-8 pr-2 text-xs font-medium outline-none"
                    style={{
                      backgroundColor: cardBg,
                      color: ink,
                      border: `2px solid ${borderCol}`,
                    }}
                  />
                </div>

                {/* Quick popular chips */}
                {!currencyQuery.trim() && (
                  <div className="flex flex-wrap gap-1">
                    {CURRENCIES.slice(0, 6).map((c) => {
                      const active = c.code === currency.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setCurrency(c);
                            setCurrencyPickerOpen(false);
                            setCurrencyQuery('');
                          }}
                          className="font-pixel cursor-pointer px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: active ? accentBg : cardBg,
                            color: active ? accentInk : ink,
                            border: `1.5px solid ${borderCol}`,
                          }}
                        >
                          {c.code}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex max-h-40 flex-col gap-1 overflow-y-auto pr-1">
                  {filteredCurrencies.length > 0 ? (
                    filteredCurrencies.map((c) => {
                      const active = c.code === currency.code;
                      return (
                        <button
                          key={`${c.code}-${c.country}`}
                          type="button"
                          onClick={() => {
                            setCurrency(c);
                            setCurrencyPickerOpen(false);
                            setCurrencyQuery('');
                          }}
                          className="flex cursor-pointer items-center justify-between px-2.5 py-1.5 text-left text-xs font-semibold"
                          style={{
                            backgroundColor: active ? accentBg : 'transparent',
                            color: active ? accentInk : ink,
                            border: active ? `1.5px solid ${borderCol}` : '1.5px solid transparent',
                          }}
                        >
                          <span>
                            {c.code} - {c.country}
                          </span>
                          <span className="font-pixel text-[10px] opacity-85">{c.symbol}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="py-2 text-center text-xs opacity-75" style={{ color: ink }}>
                      No matching currency found.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Preset + Custom Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {PRESET_PKR.map((opt) => {
                const active = selectedOption === opt.pkr;
                const displayVal = convertFromPkr(opt.pkr, currency);
                return (
                  <button
                    key={opt.pkr}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedOption(opt.pkr)}
                    className="flex cursor-pointer flex-col items-center justify-center px-3 py-3 text-center transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                    style={{
                      backgroundColor: active ? accentBg : subSurface,
                      color: active ? accentInk : ink,
                      border: `3px solid ${borderCol}`,
                      boxShadow: active ? `3px 3px 0px ${shadowCol}` : 'none',
                    }}
                  >
                    <span className="font-pixel text-base font-bold">{displayVal}</span>
                    <span className="mt-0.5 text-[11px] font-medium opacity-80">
                      {currency.code === 'PKR' ? opt.pkrLabel : `≈ ${opt.pkrLabel}`}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={selectedOption === 'custom'}
                onClick={() => setSelectedOption('custom')}
                className="flex cursor-pointer flex-col items-center justify-center px-3 py-3 text-center transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                style={{
                  backgroundColor: selectedOption === 'custom' ? accentBg : subSurface,
                  color: selectedOption === 'custom' ? accentInk : ink,
                  border: `3px solid ${borderCol}`,
                  boxShadow: selectedOption === 'custom' ? `3px 3px 0px ${shadowCol}` : 'none',
                }}
              >
                <span className="font-pixel text-base font-bold">Custom</span>
                <span className="mt-0.5 text-[11px] font-medium opacity-80">Any {currency.code}</span>
              </button>
            </div>

            {selectedOption === 'custom' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="custom-give-amount" className="font-pixel text-xs font-bold uppercase" style={{ color: ink }}>
                  Enter Custom Amount ({currency.code})
                </label>
                <input
                  id="custom-give-amount"
                  type="text"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder={`e.g. 50 ${currency.code}`}
                  autoFocus
                  className="w-full px-3 py-2.5 text-sm font-semibold outline-none"
                  style={{
                    backgroundColor: subSurface,
                    color: ink,
                    border: `2.5px solid ${borderCol}`,
                  }}
                />
              </div>
            )}

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => {
                if (!canContinue) return;
                setStatusNote(null);
                setStep('platform');
              }}
              className="font-pixel w-full cursor-pointer py-3 text-sm font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: accentBg,
                color: accentInk,
                border: `3px solid ${borderCol}`,
                boxShadow: `4px 4px 0px ${shadowCol}`,
              }}
            >
              Continue ({effectiveAmount || 'Enter amount'})
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3.5">
            <div
              className="flex items-center justify-between px-3 py-2"
              style={{ backgroundColor: subSurface, border: `2px solid ${borderCol}` }}
            >
              <span className="text-xs font-semibold" style={{ color: ink }}>
                To: <span className="font-pixel font-bold">{AUTHOR_USERNAME}</span>
              </span>
              <span
                className="font-pixel px-2 py-0.5 text-xs font-bold"
                style={{ backgroundColor: accentBg, color: accentInk }}
              >
                {effectiveAmount}
              </span>
            </div>

            {/* Template Preview */}
            <div
              className="p-3"
              style={{ backgroundColor: subSurface, border: `2px solid ${borderCol}` }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] font-bold uppercase tracking-wider opacity-80" style={{ color: ink }}>
                  Message Template
                </span>
                <button
                  type="button"
                  onClick={() => copyMessage('Template copied to clipboard!')}
                  className="font-pixel flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase"
                  style={{
                    backgroundColor: cardBg,
                    color: ink,
                    border: `2px solid ${borderCol}`,
                  }}
                >
                  {copiedMsg ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedMsg ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre
                className="mt-2 whitespace-pre-wrap font-sans text-xs font-medium leading-relaxed"
                style={{ color: ink }}
              >
                {message}
              </pre>
            </div>

            <p className="text-xs font-semibold" style={{ color: ink }}>
              Select an app to message <span className="font-pixel">{AUTHOR_USERNAME}</span>:
            </p>

            {/* Platform Chooser Popup Actions */}
            <div className="flex flex-col gap-2.5">
              {/* Messenger */}
              <a
                href={messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copyMessage(
                    `Opened Messenger for ${AUTHOR_USERNAME} with your message pre-filled & copied!`
                  );
                }}
                className="font-pixel flex items-center justify-between px-4 py-3 text-sm font-bold uppercase text-white transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                style={{
                  backgroundColor: '#0084FF',
                  border: `3px solid ${borderCol}`,
                  boxShadow: `3px 3px 0px ${shadowCol}`,
                }}
              >
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" strokeWidth={2.5} />
                  Messenger ({AUTHOR_USERNAME})
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>

              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copyMessage('Opened WhatsApp with your message template pre-filled!');
                }}
                className="font-pixel flex items-center justify-between px-4 py-3 text-sm font-bold uppercase text-white transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                style={{
                  backgroundColor: '#16A34A',
                  border: `3px solid ${borderCol}`,
                  boxShadow: `3px 3px 0px ${shadowCol}`,
                }}
              >
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
                  WhatsApp
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>

              {/* Discord */}
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copyMessage(
                    `Template copied! Paste & send it to ${AUTHOR_USERNAME} on Discord.`
                  );
                }}
                className="font-pixel flex items-center justify-between px-4 py-3 text-sm font-bold uppercase text-white transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                style={{
                  backgroundColor: '#5865F2',
                  border: `3px solid ${borderCol}`,
                  boxShadow: `3px 3px 0px ${shadowCol}`,
                }}
              >
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
                  Discord ({AUTHOR_USERNAME})
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            {statusNote && (
              <p
                className="px-3 py-2 text-center text-xs font-semibold"
                style={{
                  backgroundColor: subSurface,
                  color: isDark ? '#F2C94C' : palette.tile,
                  border: `2px solid ${borderCol}`,
                }}
              >
                {statusNote}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
