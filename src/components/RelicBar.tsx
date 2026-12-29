import React from 'react';
import {
  Coffee,
  Coins,
  Cpu,
  Flame,
  Globe,
  Image,
  Layers,
  Lock,
  MailCheck,
  Network,
  Palette,
  ShieldCheck,
  Smartphone,
  Smile,
  Sparkles,
  Sunrise,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { MAX_RELICS } from '../engine/gameEngine';
import { RelicCard } from '../types/game';

interface RelicBarProps {
  relics: RelicCard[];
  triggeredIds: string[];
}

export function renderRelicIcon(name: string, size = 14) {
  switch (name) {
    case 'palette': return <Palette size={size} />;
    case 'sunrise': return <Sunrise size={size} />;
    case 'terminal': return <Terminal size={size} />;
    case 'coins': return <Coins size={size} />;
    case 'layers': return <Layers size={size} />;
    case 'smartphone': return <Smartphone size={size} />;
    case 'trending-up': return <TrendingUp size={size} />;
    case 'shield-check': return <ShieldCheck size={size} />;
    case 'mail-check': return <MailCheck size={size} />;
    case 'flame': return <Flame size={size} />;
    case 'lock': return <Lock size={size} />;
    case 'coffee': return <Coffee size={size} />;
    case 'cpu': return <Cpu size={size} />;
    case 'image': return <Image size={size} />;
    case 'network': return <Network size={size} />;
    case 'globe': return <Globe size={size} />;
    case 'smile': return <Smile size={size} />;
    default: return <Sparkles size={size} />;
  }
}

export const RelicBar: React.FC<RelicBarProps> = ({ relics, triggeredIds }) => {
  const triggerSet = new Set(triggeredIds);
  const emptyCount = Math.max(0, MAX_RELICS - relics.length);

  return (
    <div className="relic-bar" aria-label="已装备遗物槽">
      <span className="relic-bar-label">遗物 {relics.length}/{MAX_RELICS}</span>
      {relics.map((relic) => (
        <div
          key={relic.id}
          className={`relic-slot rarity-${relic.rarity}${triggerSet.has(relic.id) ? ' triggered' : ''}`}
          title={`${relic.name}\n${relic.tagline}\n效果：${relic.effectSummary}`}
        >
          <span style={{ color: 'var(--primary-bright)', display: 'inline-flex' }}>
            {renderRelicIcon(relic.icon, 14)}
          </span>
          <span>{relic.name}</span>
        </div>
      ))}
      {Array.from({ length: emptyCount }).map((_, idx) => (
        <div key={`empty-${idx}`} className="relic-empty" title="每存活 5 天解锁一件新遗物">
          ·
        </div>
      ))}
    </div>
  );
};
