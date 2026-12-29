import { CurrencyMode } from '../types/game';

export const CURRENCY_RATES: Record<CurrencyMode, { symbol: string; rate: number; label: string; joke: string }> = {
  USD: { symbol: '$', rate: 1, label: 'USD 美元', joke: '清醒模式' },
  JPY: { symbol: '¥', rate: 158.5, label: 'JPY 日元', joke: '暴富幻觉模式' },
  CNY: { symbol: '¥', rate: 7.25, label: 'CNY 人民币', joke: '交房租模式' },
};

export function formatMoney(usd: number, mode: CurrencyMode, showSign = false): string {
  const cfg = CURRENCY_RATES[mode];
  const converted = Math.round(usd * cfg.rate);
  const absFormatted = Math.abs(converted).toLocaleString('en-US');
  const sign = converted < 0 ? '-' : showSign && converted > 0 ? '+' : '';
  return `${sign}${cfg.symbol}${absFormatted}`;
}

export function nextCurrency(mode: CurrencyMode): CurrencyMode {
  if (mode === 'USD') return 'JPY';
  if (mode === 'JPY') return 'CNY';
  return 'USD';
}
