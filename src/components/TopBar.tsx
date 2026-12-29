import React from 'react';
import {
  Flame,
  Package,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CurrencyMode } from '../types/game';
import { CURRENCY_RATES, formatMoney } from '../utils/format';

interface TopBarProps {
  phase: 'title' | 'playing' | 'relic_draft' | 'ended';
  totalRevenueUsd: number;
  activeApps: number;
  revenueMult: number;
  currency: CurrencyMode;
  soundOn: boolean;
  customCount: number;
  onCycleCurrency: () => void;
  onToggleSound: () => void;
  onOpenPackModal: () => void;
  onRestart: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  phase,
  totalRevenueUsd,
  activeApps,
  revenueMult,
  currency,
  soundOn,
  customCount,
  onCycleCurrency,
  onToggleSound,
  onOpenPackModal,
  onRestart,
}) => {
  const curInfo = CURRENCY_RATES[currency];

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Flame size={19} />
        </div>
        <div>
          <div className="brand-title">审核地狱 · Release Roulette</div>
          <div className="brand-sub">INDIE RELEASE ROGUELIKE · TERRACOTTA EDITION</div>
        </div>
      </div>

      {phase !== 'title' && (
        <div className="topbar-stats">
          <button
            type="button"
            className="stat-pill clickable"
            onClick={onCycleCurrency}
            title={`点击切换币种（当前：${curInfo.label} · ${curInfo.joke}）`}
          >
            <span className="label">累计收益</span>
            <span className="val money">{formatMoney(totalRevenueUsd, currency)}</span>
            <span className="currency-tag">{currency}</span>
          </button>

          <div className="stat-pill">
            <Package size={14} style={{ color: 'var(--rare)' }} />
            <span className="label">在架包</span>
            <span className="val">{activeApps}</span>
          </div>

          <div className="stat-pill">
            <span className="label">收益倍率</span>
            <span className="val mult">{revenueMult.toFixed(2)}x</span>
          </div>
        </div>
      )}

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn accent"
          onClick={onOpenPackModal}
          title="导入 Claude Opus 5.5 扩展卡包或复制生成 Prompt"
        >
          <Sparkles size={14} />
          <span>Opus 卡包{customCount > 0 ? ` (+${customCount})` : ''}</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSound}
          title={soundOn ? '关闭合成音效' : '开启合成音效'}
          aria-label="切换音效"
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        {phase !== 'title' && (
          <button
            type="button"
            className="icon-btn"
            onClick={onRestart}
            title="重开一局"
          >
            <RefreshCw size={14} />
            <span>重开</span>
          </button>
        )}
      </div>
    </header>
  );
};
