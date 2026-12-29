import React, { useState } from 'react';
import { Check, Copy, RefreshCw, Trophy, Skull } from 'lucide-react';
import { CurrencyMode, GameState } from '../types/game';
import { formatMoney } from '../utils/format';

interface EndingModalProps {
  state: GameState;
  currency: CurrencyMode;
  onCycleCurrency: () => void;
  onRestart: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  state,
  currency,
  onCycleCurrency,
  onRestart,
}) => {
  const [copied, setCopied] = useState(false);
  const ending = state.ending;
  if (!ending) return null;

  const isFail = ending.tone === 'fail';

  const shareText = [
    `【审核地狱 · Release Roulette 战绩】`,
    `结局：${ending.title}（${ending.rank}）`,
    `存活天数：${state.day} / ${state.maxDays} 天`,
    `总收入：${formatMoney(state.totalRevenueUsd, 'USD')}（折合 ${formatMoney(state.totalRevenueUsd, 'JPY')} 日元）`,
    `峰值在架包：${state.peakApps} 个 · 最终倍率 ${state.revenueMult.toFixed(2)}x`,
    `遗物流派：${state.relics.length > 0 ? state.relics.map((r) => r.name).join(' / ') : '纯手搓白板通关'}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="局终结算报告">
      <div className="modal-card" style={{ maxWidth: 680 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span
            className="rarity-pill"
            style={{
              background: isFail ? 'rgba(244, 144, 144, 0.16)' : 'rgba(217, 119, 87, 0.2)',
              color: isFail ? 'var(--error)' : 'var(--primary-bright)',
              fontSize: 12,
              padding: '4px 10px',
            }}
          >
            {ending.rank}
          </span>
          <span style={{ color: isFail ? 'var(--error)' : 'var(--primary-bright)' }}>
            {isFail ? <Skull size={24} /> : <Trophy size={24} />}
          </span>
        </div>

        <h2 className="modal-title" style={{ fontSize: 30, marginBottom: 8 }}>
          {ending.title}
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: 15, color: 'var(--primary-bright)', fontWeight: 500 }}>
          {ending.subtitle}
        </p>
        <p
          style={{
            margin: 0,
            padding: '14px 16px',
            borderRadius: 12,
            background: 'rgba(25, 25, 25, 0.65)',
            border: '1px solid var(--border)',
            fontSize: 14,
            lineHeight: 1.75,
            color: '#dfdfdf',
          }}
        >
          {ending.epilogue}
        </p>

        <div className="ending-stats">
          <div className="ending-stat-box">
            <span>存活天数</span>
            <strong>
              {state.day}/{state.maxDays}
            </strong>
          </div>
          <div
            className="ending-stat-box"
            style={{ cursor: 'pointer' }}
            onClick={onCycleCurrency}
            title="点击切换 USD / JPY / CNY"
          >
            <span>总收入 ({currency} ▾)</span>
            <strong style={{ color: 'var(--number)' }}>{formatMoney(state.totalRevenueUsd, currency)}</strong>
          </div>
          <div className="ending-stat-box">
            <span>峰值在架包</span>
            <strong>{state.peakApps} 个</strong>
          </div>
          <div className="ending-stat-box">
            <span>最终倍率</span>
            <strong style={{ color: 'var(--primary-bright)' }}>{state.revenueMult.toFixed(2)}x</strong>
          </div>
        </div>

        {state.relics.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-dim)', marginBottom: 8 }}>本局构筑遗物</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {state.relics.map((r) => (
                <span key={r.id} className={`relic-slot rarity-${r.rarity}`}>
                  {r.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="secondary-btn" onClick={handleCopy}>
            {copied ? <Check size={15} style={{ color: 'var(--success)' }} /> : <Copy size={15} />}
            <span>{copied ? '已复制战绩文案' : '复制战绩去显摆'}</span>
          </button>
          <button type="button" className="primary-btn" onClick={onRestart}>
            <RefreshCw size={16} />
            <span>再来一把（不服继续冲）</span>
          </button>
        </div>
      </div>
    </div>
  );
};
