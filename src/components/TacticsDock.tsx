import React from 'react';
import { Zap } from 'lucide-react';
import { TacticCard } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface TacticsDockProps {
  tactics: TacticCard[];
  disabled: boolean;
  onPlayTactic: (index: number) => void;
}

export const TacticsDock: React.FC<TacticsDockProps> = ({ tactics, disabled, onPlayTactic }) => {
  return (
    <section className="tactics-dock" aria-label="战术底牌">
      <div className="tactics-head">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--fg-muted)' }}>
          <Zap size={13} style={{ color: 'var(--primary-bright)' }} />
          <strong>战术底牌（关键时刻改命，每 7 天补给 1 张）</strong>
        </span>
        <span>剩余 {tactics.length} 张</span>
      </div>

      {tactics.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--fg-dim)', padding: '6px 2px' }}>
          底牌已打光，撑到下一个 7 天周期自动补给新战术牌。
        </div>
      ) : (
        <div className="tactics-grid">
          {tactics.map((tactic, idx) => (
            <button
              key={`${tactic.id}-${idx}`}
              type="button"
              className="tactic-card"
              disabled={disabled}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => onPlayTactic(idx)}
              title={tactic.tagline}
            >
              <div className="tactic-name">
                <span>{tactic.name}</span>
                <span style={{ fontSize: 10, color: 'var(--primary-bright)', fontFamily: 'var(--font-mono)' }}>
                  打出
                </span>
              </div>
              <div className="tactic-effect">{tactic.effectText}</div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
