import React from 'react';
import { Inbox } from 'lucide-react';
import { CurrencyMode, LogEntry } from '../types/game';
import { formatMoney } from '../utils/format';

interface LogFeedProps {
  logs: LogEntry[];
  currency: CurrencyMode;
}

export const LogFeed: React.FC<LogFeedProps> = ({ logs, currency }) => {
  return (
    <aside className="log-panel" aria-label="中台收件箱与流水日志">
      <div className="log-header">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Inbox size={15} style={{ color: 'var(--primary-bright)' }} />
          中台邮件与产线日志
        </span>
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--fg-dim)' }}>
          {logs.length} 条记录
        </span>
      </div>
      <div className="log-list">
        {logs.map((item) => {
          const rightBadge =
            typeof item.deltaUsd === 'number'
              ? formatMoney(item.deltaUsd, currency, true)
              : item.deltaText;
          return (
            <div key={item.id} className={`log-item kind-${item.kind}`}>
              <div className="log-meta">
                <span>
                  [D{String(item.day).padStart(2, '0')}] {item.sender}
                </span>
                {rightBadge && <span className="log-delta">{rightBadge}</span>}
              </div>
              <div style={{ color: '#e2e2e2' }}>{item.text}</div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
