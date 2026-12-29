import React from 'react';
import { Brain, Cpu, Shield, Wallet } from 'lucide-react';
import { MetricDelta, MetricKey } from '../types/game';

interface MetricMetersProps {
  metrics: Record<MetricKey, number>;
  previewEffects: MetricDelta | null;
  lastDeltas: Partial<Record<MetricKey, number>> | null;
  feedbackId: number;
}

const METRIC_META: Array<{
  key: MetricKey;
  label: string;
  color: string;
  Icon: React.FC<{ size?: number; style?: React.CSSProperties }>;
}> = [
  { key: 'cash', label: '现金流', color: '#F18A59', Icon: Wallet },
  { key: 'trust', label: '渠道信誉', color: '#6AABF1', Icon: Shield },
  { key: 'san', label: 'SAN 值', color: '#A89AF0', Icon: Brain },
  { key: 'infra', label: '产线健康', color: '#2BC6A5', Icon: Cpu },
];

export const MetricMeters: React.FC<MetricMetersProps> = ({
  metrics,
  previewEffects,
  lastDeltas,
  feedbackId,
}) => {
  return (
    <section className="meters-grid" aria-label="核心生存指标">
      {METRIC_META.map(({ key, label, color, Icon }) => {
        const value = metrics[key];
        const isDanger = value <= 24;
        const previewVal = previewEffects?.[key] ?? 0;
        const hasPreview = previewVal !== 0;
        const isLargePreview = Math.abs(previewVal) >= 10;
        const delta = lastDeltas?.[key] ?? 0;

        return (
          <div key={key} className={`meter-card${isDanger ? ' danger' : ''}`}>
            <div className="meter-head">
              <div className="meter-title">
                <Icon size={15} style={{ color: isDanger ? 'var(--error)' : color }} />
                <span>{label}</span>
              </div>
              <div className="meter-right">
                {hasPreview && (
                  <span
                    className={`preview-dot${isLargePreview ? ' large' : ''}`}
                    title="此选项将影响该指标"
                  />
                )}
                {delta !== 0 && (
                  <span
                    key={`${key}-${feedbackId}`}
                    className={`meter-delta ${delta > 0 ? 'pos' : 'neg'}`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
                <span className="meter-value">{value}</span>
              </div>
            </div>
            <div className="meter-track">
              <div
                className="meter-fill"
                style={{
                  width: `${value}%`,
                  backgroundColor: isDanger ? 'var(--error-strong)' : color,
                }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
};
