import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Flame, Sparkles } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { EndingModal } from './components/EndingModal';
import { EventCard } from './components/EventCard';
import { LogFeed } from './components/LogFeed';
import { MetricMeters } from './components/MetricMeters';
import { PackModal } from './components/PackModal';
import { RelicBar } from './components/RelicBar';
import { RelicModal } from './components/RelicModal';
import { TacticsDock } from './components/TacticsDock';
import { TopBar } from './components/TopBar';
import {
  BUILTIN_EVENTS,
  BUILTIN_RELICS,
  createInitialGameState,
  getAllEvents,
  getAllRelics,
  playTacticCard,
  resolveEventChoice,
  selectDraftRelic,
  skipDraftRelic,
  startNewRun,
} from './engine/gameEngine';
import { CurrencyMode, GameEventCard, MetricDelta, RelicCard } from './types/game';
import { formatMoney, nextCurrency } from './utils/format';

const CUSTOM_STORAGE_KEY = 'release_roulette_custom_pack_v1';

interface SavedCustomData {
  packNames: string[];
  events: GameEventCard[];
  relics: RelicCard[];
}

function loadSavedCustom(): SavedCustomData {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (!raw) return { packNames: [], events: [], relics: [] };
    const parsed = JSON.parse(raw);
    return {
      packNames: Array.isArray(parsed.packNames) ? parsed.packNames : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      relics: Array.isArray(parsed.relics) ? parsed.relics : [],
    };
  } catch {
    return { packNames: [], events: [], relics: [] };
  }
}

export default function App() {
  const [customData, setCustomData] = useState<SavedCustomData>(() => loadSavedCustom());
  const [state, setState] = useState(() =>
    createInitialGameState(customData.events, customData.relics, customData.packNames)
  );
  const [currency, setCurrency] = useState<CurrencyMode>('USD');
  const [soundOn, setSoundOn] = useState(true);
  const [previewEffects, setPreviewEffects] = useState<MetricDelta | null>(null);
  const [packModalOpen, setPackModalOpen] = useState(false);

  const allEvents = useMemo(() => getAllEvents(customData.events), [customData.events]);
  const allRelics = useMemo(() => getAllRelics(customData.relics), [customData.relics]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customData));
    } catch {
      // ignore storage quota errors
    }
  }, [customData]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playConfirm();
  };

  const handleCycleCurrency = () => {
    soundEngine.playHover();
    setCurrency((c) => nextCurrency(c));
  };

  const handleStart = () => {
    soundEngine.playConfirm();
    setState(startNewRun(customData.events, customData.relics, customData.packNames));
  };

  const handleRestart = () => {
    soundEngine.playConfirm();
    setPreviewEffects(null);
    setState(startNewRun(customData.events, customData.relics, customData.packNames));
  };

  const handleChoose = (side: 'left' | 'right') => {
    setState((prev) => {
      const next = resolveEventChoice(prev, side, allEvents, allRelics);
      if (next.phase === 'ended') {
        if (next.ending?.tone === 'fail') soundEngine.playGameOver();
        else soundEngine.playVictory();
      } else if (next.phase === 'relic_draft') {
        soundEngine.playRelic();
      } else if (
        next.metrics.cash <= 24 ||
        next.metrics.trust <= 24 ||
        next.metrics.san <= 24 ||
        next.metrics.infra <= 24
      ) {
        soundEngine.playDanger();
      } else if ((next.lastFeedback?.revenueDeltaUsd ?? 0) >= 220) {
        soundEngine.playCoins();
      } else {
        soundEngine.playConfirm();
      }
      return next;
    });
  };

  const handleSelectRelic = (relic: RelicCard) => {
    soundEngine.playRelic();
    setState((prev) => selectDraftRelic(prev, relic));
  };

  const handleSkipRelic = () => {
    soundEngine.playConfirm();
    setState((prev) => skipDraftRelic(prev));
  };

  const handlePlayTactic = (idx: number) => {
    soundEngine.playTactic();
    setState((prev) => playTacticCard(prev, idx, allEvents, allRelics));
  };

  const handleImportPack = (packName: string, events: GameEventCard[], relics: RelicCard[]) => {
    soundEngine.playRelic();
    setCustomData((prev) => {
      const existingEvIds = new Set(prev.events.map((e) => e.id));
      const existingRelIds = new Set(prev.relics.map((r) => r.id));
      const mergedEvents = [...prev.events, ...events.filter((e) => !existingEvIds.has(e.id))];
      const mergedRelics = [...prev.relics, ...relics.filter((r) => !existingRelIds.has(r.id))];
      const mergedNames = prev.packNames.includes(packName) ? prev.packNames : [...prev.packNames, packName];
      return {
        packNames: mergedNames,
        events: mergedEvents,
        relics: mergedRelics,
      };
    });
  };

  const handleClearCustom = () => {
    setCustomData({ packNames: [], events: [], relics: [] });
  };

  const customTotal = customData.events.length + customData.relics.length;

  return (
    <div className="app-shell">
      <TopBar
        phase={state.phase}
        totalRevenueUsd={state.totalRevenueUsd}
        activeApps={state.activeApps}
        revenueMult={state.revenueMult}
        currency={currency}
        soundOn={soundOn}
        customCount={customTotal}
        onCycleCurrency={handleCycleCurrency}
        onToggleSound={handleToggleSound}
        onOpenPackModal={() => setPackModalOpen(true)}
        onRestart={handleRestart}
      />

      {state.phase === 'title' ? (
        <main className="title-screen">
          <div className="title-panel">
            <div className="title-kicker">
              <Flame size={13} />
              CLAUDE DARK TERRACOTTA · 独立开发者上架生存肉鸽
            </div>
            <h1 className="title-h1">审核地狱 · Release Roulette</h1>
            <p className="title-desc">
              你是一名 1 人独立安卓发行人。手里只有 1 个母包、一台时不时想重启的 Windows 构建机，和一箱凌晨三点发来的拒审邮件。
              左右滑牌做抉择，每 5 天去黑市挑一件遗物构筑印钞流派——守住现金流、渠道信誉、SAN 值与产线健康，活过 30 天！
            </p>

            <div className="title-features">
              <div className="feature-box">
                <strong>3D 实体抽牌 × 预警直觉</strong>
                <span>悬停选项即可在仪表盘看到影响提示点，支持鼠标拖拽左右滑牌或 A/D 快捷键。</span>
              </div>
              <div className="feature-box">
                <strong>遗物构筑 × 战术改命</strong>
                <span>已内置 {BUILTIN_RELICS.length} 件流派遗物 + 战术底牌自由组合，顶部可随时切日元模式体验暴富幻觉。</span>
              </div>
              <div className="feature-box">
                <strong>双神合体 · 72 卡满血版</strong>
                <span>已原生合入 Gemini + Claude Opus 5.5 共 {BUILTIN_EVENTS.length} 张毒舌事件卡，还支持随时热插新卡包。</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="primary-btn" onClick={handleStart}>
                <span>开始 30 天上架生存</span>
                <ArrowRight size={17} />
              </button>
              <button type="button" className="secondary-btn" onClick={() => setPackModalOpen(true)}>
                <Sparkles size={15} style={{ color: 'var(--primary-bright)' }} />
                <span>获取 Opus 5.5 扩展卡包 Prompt</span>
              </button>
            </div>
          </div>
        </main>
      ) : (
        <>
          <MetricMeters
            metrics={state.metrics}
            previewEffects={previewEffects}
            lastDeltas={state.lastFeedback?.metricDeltas ?? null}
            feedbackId={state.lastFeedback?.id ?? 0}
          />

          <div className="arena-grid">
            <main className="stage-column">
              <RelicBar
                relics={state.relics}
                triggeredIds={state.lastFeedback?.triggeredRelicIds ?? []}
              />

              {state.currentEvent && (
                <EventCard
                  event={state.currentEvent}
                  day={state.day}
                  maxDays={state.maxDays}
                  shieldActive={state.shieldMitigation}
                  onChoose={handleChoose}
                  onPreview={setPreviewEffects}
                />
              )}

              {state.lastFeedback && (
                <div key={state.lastFeedback.id} className="feedback-strip">
                  <span>{state.lastFeedback.outcomeText}</span>
                  <span className="feedback-money">
                    上日净结 {formatMoney(state.lastFeedback.revenueDeltaUsd, currency, true)}
                  </span>
                </div>
              )}

              <TacticsDock
                tactics={state.tactics}
                disabled={state.phase !== 'playing'}
                onPlayTactic={handlePlayTactic}
              />
            </main>

            <LogFeed logs={state.logs} currency={currency} />
          </div>
        </>
      )}

      {state.phase === 'relic_draft' && (
        <RelicModal
          day={state.day}
          options={state.draftOptions}
          onSelect={handleSelectRelic}
          onSkip={handleSkipRelic}
        />
      )}

      {state.phase === 'ended' && (
        <EndingModal
          state={state}
          currency={currency}
          onCycleCurrency={handleCycleCurrency}
          onRestart={handleRestart}
        />
      )}

      {packModalOpen && (
        <PackModal
          packNames={customData.packNames}
          customEventCount={customData.events.length}
          customRelicCount={customData.relics.length}
          onImport={handleImportPack}
          onClearCustom={handleClearCustom}
          onClose={() => setPackModalOpen(false)}
        />
      )}
    </div>
  );
}
