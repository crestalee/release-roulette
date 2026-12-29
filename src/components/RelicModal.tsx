import React from 'react';
import { Sparkles } from 'lucide-react';
import { RelicCard } from '../types/game';
import { renderRelicIcon } from './RelicBar';
import { soundEngine } from '../audio/soundEngine';

interface RelicModalProps {
  day: number;
  options: RelicCard[];
  onSelect: (relic: RelicCard) => void;
  onSkip: () => void;
}

const RARITY_CN: Record<RelicCard['rarity'], string> = {
  common: '常见装备',
  rare: '稀有构建',
  epic: '史诗流派',
  mythic: '传说神器',
};

export const RelicModal: React.FC<RelicModalProps> = ({ day, options, onSelect, onSkip }) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="黑市装备库三选一">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontFamily: 'var(--font-mono)',
                color: 'var(--primary-bright)',
                marginBottom: 6,
              }}
            >
              <Sparkles size={13} />
              DAY {day - 1} 里程碑 · 开发者黑市装备库
            </div>
            <h2 className="modal-title">挑选 1 件永久遗物构筑你的流派</h2>
            <p className="modal-sub">遗物被动效果可互相叠加，决定你后半程能不能跑出指数级印钞曲线。</p>
          </div>
        </div>

        <div className="draft-grid">
          {options.map((relic) => (
            <button
              key={relic.id}
              type="button"
              className={`draft-option rarity-${relic.rarity}`}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => onSelect(relic)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className={`rarity-pill ${relic.rarity}`}>{RARITY_CN[relic.rarity]}</span>
                <span style={{ color: 'var(--primary-bright)' }}>{renderRelicIcon(relic.icon, 18)}</span>
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: 'var(--fg)' }}>
                {relic.name}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--fg-dim)', fontStyle: 'italic', lineHeight: 1.5 }}>
                “{relic.tagline}”
              </div>
              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  fontSize: 12.5,
                  color: 'var(--fg-muted)',
                  lineHeight: 1.55,
                }}
              >
                {relic.effectSummary}
              </div>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="secondary-btn" onClick={onSkip}>
            跳过装备，直接折现 +$120 且 SAN +5
          </button>
        </div>
      </div>
    </div>
  );
};
