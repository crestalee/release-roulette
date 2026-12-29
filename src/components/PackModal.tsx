import React, { useState } from 'react';
import { Check, Copy, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { OPUS_EXPANSION_PROMPT, parseCustomPackJson } from '../data/packImporter';
import { GameEventCard, RelicCard } from '../types/game';

interface PackModalProps {
  packNames: string[];
  customEventCount: number;
  customRelicCount: number;
  onImport: (packName: string, events: GameEventCard[], relics: RelicCard[]) => void;
  onClearCustom: () => void;
  onClose: () => void;
}

export const PackModal: React.FC<PackModalProps> = ({
  packNames,
  customEventCount,
  customRelicCount,
  onImport,
  onClearCustom,
  onClose,
}) => {
  const [tab, setTab] = useState<'prompt' | 'import'>('prompt');
  const [rawJson, setRawJson] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(OPUS_EXPANSION_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleApplyJson = () => {
    const res = parseCustomPackJson(rawJson);
    if (!res.ok) {
      setStatusMsg({ kind: 'err', text: res.error ?? '导入失败' });
      return;
    }
    onImport(res.packName, res.events, res.relics);
    const warnNote = res.warnings.length > 0 ? `（跳过 ${res.warnings.length} 条格式不完整项）` : '';
    setStatusMsg({
      kind: 'ok',
      text: `成功热加载「${res.packName}」：+${res.events.length} 张事件卡、+${res.relics.length} 张遗物卡！${warnNote}`,
    });
    setRawJson('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJson(reader.result);
        setTab('import');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Opus 5.5 扩展卡包工坊">
      <div className="modal-card" style={{ maxWidth: 760 }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <Sparkles size={20} style={{ color: 'var(--primary-bright)' }} />
              Claude Opus 5.5 扩展卡包热加载器
            </h2>
            <p className="modal-sub">
              把下面 Prompt 扔给旁边满血的 Claude Opus 5.5 窗口，吐出来的 JSON 粘回来秒扩充牌库。
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={tab === 'prompt' ? 'primary-btn' : 'secondary-btn'}
              style={{ padding: '8px 14px', fontSize: 13 }}
              onClick={() => setTab('prompt')}
            >
              1. 复制给 Opus 5.5 的 Prompt
            </button>
            <button
              type="button"
              className={tab === 'import' ? 'primary-btn' : 'secondary-btn'}
              style={{ padding: '8px 14px', fontSize: 13 }}
              onClick={() => setTab('import')}
            >
              2. 粘贴 / 上传扩展 JSON
            </button>
          </div>

          <div style={{ fontSize: 12, color: 'var(--fg-dim)', fontFamily: 'var(--font-mono)' }}>
            已挂载扩展：{customEventCount} 事件 / {customRelicCount} 遗物
          </div>
        </div>

        {tab === 'prompt' ? (
          <div>
            <textarea className="pack-textarea" value={OPUS_EXPANSION_PROMPT} readOnly />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <span style={{ fontSize: 12.5, color: 'var(--fg-dim)' }}>
                新开一个 Claude Opus 5.5 对话粘贴即可，生成后切到 Tab 2 粘回来。
              </span>
              <button type="button" className="primary-btn" onClick={handleCopyPrompt}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? '已复制 Prompt！' : '一键复制 Opus Prompt'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <textarea
              className="pack-textarea"
              placeholder='直接把 Claude Opus 5.5 回复的整段 ```json ... ``` 粘贴到这里即可，会自动提取 JSON 并校验...'
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
            />

            {statusMsg && (
              <div
                style={{
                  marginTop: 10,
                  padding: '9px 12px',
                  borderRadius: 10,
                  fontSize: 12.5,
                  background:
                    statusMsg.kind === 'ok' ? 'rgba(83, 197, 86, 0.14)' : 'rgba(244, 144, 144, 0.14)',
                  color: statusMsg.kind === 'ok' ? 'var(--success)' : 'var(--error)',
                  border: `1px solid ${statusMsg.kind === 'ok' ? 'rgba(83,197,86,0.35)' : 'rgba(244,144,144,0.35)'}`,
                }}
              >
                {statusMsg.text}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 12,
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <label className="secondary-btn" style={{ padding: '9px 14px', fontSize: 13, cursor: 'pointer' }}>
                  <Upload size={14} />
                  <span>上传 .json 文件</span>
                  <input type="file" accept=".json,application/json" hidden onChange={handleFileUpload} />
                </label>
                {customEventCount + customRelicCount > 0 && (
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ padding: '9px 14px', fontSize: 13, color: 'var(--error)' }}
                    onClick={() => {
                      onClearCustom();
                      setStatusMsg({ kind: 'ok', text: '已清空所有外部扩展卡包，恢复核心卡池。' });
                    }}
                  >
                    <Trash2 size={14} />
                    <span>清空扩展</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                className="primary-btn"
                style={{ padding: '10px 20px', fontSize: 14 }}
                onClick={handleApplyJson}
                disabled={!rawJson.trim()}
              >
                热加载进当前牌库
              </button>
            </div>

            {packNames.length > 0 && (
              <div style={{ marginTop: 12, fontSize: 12, color: 'var(--fg-dim)' }}>
                当前已载入卡包：{packNames.join(' · ')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
