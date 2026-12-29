import { ENDINGS } from '../data/endings';
import { CORE_EVENTS } from '../data/events';
import opusPackRaw from '../data/opusPack.json';
import { CORE_RELICS } from '../data/relics';
import { createStarterTactics, TACTIC_POOL } from '../data/tactics';
import {
  EndingDef,
  EventChoice,
  GameEventCard,
  GameState,
  LogEntry,
  MetricKey,
  RelicCard,
  TacticCard,
} from '../types/game';

const OPUS_EVENTS = (opusPackRaw.events as GameEventCard[]) ?? [];
const OPUS_RELICS = (opusPackRaw.relics as RelicCard[]) ?? [];

export const BUILTIN_EVENTS: GameEventCard[] = [...CORE_EVENTS, ...OPUS_EVENTS];
export const BUILTIN_RELICS: RelicCard[] = [...CORE_RELICS, ...OPUS_RELICS];

export const MAX_DAYS = 30;
export const MAX_RELICS = 6;
export const MAX_TACTICS = 4;

const METRIC_KEYS: MetricKey[] = ['cash', 'trust', 'san', 'infra'];

function clampMetric(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function makeLog(
  day: number,
  kind: LogEntry['kind'],
  sender: string,
  text: string,
  deltaText?: string,
  deltaUsd?: number
): LogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    day,
    kind,
    sender,
    text,
    deltaText,
    deltaUsd,
  };
}

export function pickNextEvent(
  allEvents: GameEventCard[],
  day: number,
  seenEventIds: string[],
  excludeId?: string
): GameEventCard {
  const seenSet = new Set(seenEventIds);
  const recentIds = new Set(seenEventIds.slice(-6));

  let candidates = allEvents.filter((ev) => {
    if (excludeId && ev.id === excludeId) return false;
    if (ev.minDay && day < ev.minDay) return false;
    if (ev.maxDay && day > ev.maxDay) return false;
    if (ev.unique && seenSet.has(ev.id)) return false;
    if (recentIds.has(ev.id)) return false;
    return true;
  });

  if (candidates.length === 0) {
    candidates = allEvents.filter((ev) => ev.id !== excludeId);
  }
  if (candidates.length === 0) {
    candidates = allEvents;
  }

  // 尚未见过的新卡权重翻倍，确保一局内体验丰富，优先体验导入的 Opus 扩展卡
  const weighted = candidates.map((ev) => {
    const base = ev.weight ?? 10;
    const isCustom = ev.id.startsWith('custom-');
    const unseenBoost = seenSet.has(ev.id) ? 0.5 : isCustom ? 2.4 : 1.6;
    return { ev, w: Math.max(1, base * unseenBoost) };
  });

  const totalWeight = weighted.reduce((acc, item) => acc + item.w, 0);
  let r = Math.random() * totalWeight;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.ev;
  }
  return weighted[weighted.length - 1].ev;
}

export function rollRelicDraft(allRelics: RelicCard[], owned: RelicCard[]): RelicCard[] {
  const ownedIds = new Set(owned.map((r) => r.id));
  const pool = allRelics.filter((r) => !ownedIds.has(r.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

export function createInitialGameState(
  customEvents: GameEventCard[] = [],
  customRelics: RelicCard[] = [],
  customPackNames: string[] = []
): GameState {
  const allEvents = getAllEvents(customEvents);
  const firstEvent = pickNextEvent(allEvents, 1, []);

  return {
    phase: 'title',
    day: 1,
    maxDays: MAX_DAYS,
    metrics: {
      cash: 55,
      trust: 62,
      san: 72,
      infra: 66,
    },
    totalRevenueUsd: 120,
    lastDayIncomeUsd: 0,
    activeApps: 1,
    peakApps: 1,
    revenueMult: 1.0,
    shieldMitigation: false,
    currentEvent: firstEvent,
    seenEventIds: [firstEvent.id],
    relics: [],
    draftOptions: [],
    tactics: createStarterTactics(),
    logs: [
      makeLog(
        1,
        'system',
        '产线控制台',
        `第 1 天启动：1 个母包已上线，当前牌库 ${allEvents.length} 张事件 / ${getAllRelics(customRelics).length} 件遗物（已内置 Opus 5.5 毒舌扩展包）。`
      ),
    ],
    ending: null,
    lastFeedback: null,
    streakSafe: 0,
    streakBold: 0,
    cardsResolved: 0,
    customPackNames,
    customEventCount: customEvents.length,
    customRelicCount: customRelics.length,
  };
}

export function startNewRun(
  customEvents: GameEventCard[],
  customRelics: RelicCard[],
  customPackNames: string[]
): GameState {
  const state = createInitialGameState(customEvents, customRelics, customPackNames);
  return {
    ...state,
    phase: 'playing',
  };
}

function evaluateFailureEnding(metrics: Record<MetricKey, number>): EndingDef | null {
  if (metrics.cash <= 0) return ENDINGS.cash_zero;
  if (metrics.trust <= 0) return ENDINGS.trust_zero;
  if (metrics.san <= 0) return ENDINGS.san_zero;
  if (metrics.infra <= 0) return ENDINGS.infra_zero;
  return null;
}

function evaluateVictoryEnding(state: GameState): EndingDef {
  const { metrics, totalRevenueUsd } = state;
  const minMetric = Math.min(metrics.cash, metrics.trust, metrics.san, metrics.infra);
  if (totalRevenueUsd >= 9000 && minMetric >= 55) return ENDINGS.survived_legend;
  if (totalRevenueUsd >= 6500) return ENDINGS.survived_rich;
  if (minMetric <= 25) return ENDINGS.survived_burnt;
  return ENDINGS.survived_basic;
}

export function resolveEventChoice(
  state: GameState,
  side: 'left' | 'right',
  allEvents: GameEventCard[],
  allRelics: RelicCard[]
): GameState {
  if (state.phase !== 'playing' || !state.currentEvent) return state;

  const event = state.currentEvent;
  const choice: EventChoice = side === 'left' ? event.left : event.right;
  const nextMetrics: Record<MetricKey, number> = { ...state.metrics };
  const triggeredRelicIds: string[] = [];
  const newLogs: LogEntry[] = [];

  // 计算各类伤害减免
  let sanReduction = 0;
  let infraReduction = 0;
  let trustReduction = 0;
  let monetizeMult = 1;

  state.relics.forEach((r) => {
    if (r.passive?.sanLossReduction) sanReduction += r.passive.sanLossReduction;
    if (r.passive?.infraLossReduction) infraReduction += r.passive.infraLossReduction;
    if (r.passive?.trustLossReduction) trustReduction += r.passive.trustLossReduction;
    if (r.passive?.monetizeRevenueMult) monetizeMult *= r.passive.monetizeRevenueMult;
  });

  sanReduction = Math.min(0.75, sanReduction);
  infraReduction = Math.min(0.75, infraReduction);
  trustReduction = Math.min(0.75, trustReduction);

  const metricDeltas: Partial<Record<MetricKey, number>> = {};

  METRIC_KEYS.forEach((key) => {
    let delta = choice.effects[key] ?? 0;
    if (delta < 0) {
      if (state.shieldMitigation) {
        delta = Math.round(delta * 0.5);
      }
      if (key === 'san' && sanReduction > 0) {
        delta = Math.round(delta * (1 - sanReduction));
        state.relics.forEach((r) => {
          if (r.passive?.sanLossReduction) triggeredRelicIds.push(r.id);
        });
      }
      if (key === 'infra' && infraReduction > 0) {
        delta = Math.round(delta * (1 - infraReduction));
        state.relics.forEach((r) => {
          if (r.passive?.infraLossReduction) triggeredRelicIds.push(r.id);
        });
      }
      if (key === 'trust' && trustReduction > 0) {
        delta = Math.round(delta * (1 - trustReduction));
        state.relics.forEach((r) => {
          if (r.passive?.trustLossReduction) triggeredRelicIds.push(r.id);
        });
      }
    }
    if (delta !== 0) {
      nextMetrics[key] = clampMetric(nextMetrics[key] + delta);
      metricDeltas[key] = delta;
    }
  });

  // 事件即时收益、倍率、在架包数变化
  let eventRevUsd = choice.effects.revenueUsd ?? 0;
  if (eventRevUsd > 0 && (event.category === 'monetize' || event.category === 'surge') && monetizeMult > 1) {
    eventRevUsd = Math.round(eventRevUsd * monetizeMult);
    state.relics.forEach((r) => {
      if (r.passive?.monetizeRevenueMult) triggeredRelicIds.push(r.id);
    });
  }

  let nextMult = Math.max(0.5, Number((state.revenueMult + (choice.effects.multDelta ?? 0)).toFixed(2)));
  let nextApps = Math.max(1, state.activeApps + (choice.effects.appsDelta ?? 0));

  // 遗物：按 stance 触发加成
  state.relics.forEach((r) => {
    if (choice.stance === 'safe' && r.passive?.safeChoiceMultBonus) {
      nextMult = Number((nextMult + r.passive.safeChoiceMultBonus).toFixed(2));
      triggeredRelicIds.push(r.id);
    }
    if (choice.stance === 'bold' && r.passive?.boldChoiceRevenueBonus) {
      eventRevUsd += r.passive.boldChoiceRevenueBonus;
      nextMetrics.cash = clampMetric(nextMetrics.cash + 3);
      metricDeltas.cash = (metricDeltas.cash ?? 0) + 3;
      triggeredRelicIds.push(r.id);
    }
  });

  // 写入决策日志
  newLogs.push(makeLog(state.day, 'event', event.sender, `${choice.outcomeLog}`));

  // 每日被动遗物钩子 & 每日自动产钱结算
  let dailyFlat = 0;
  state.relics.forEach((r) => {
    if (r.passive?.dailyRevenueFlat) {
      dailyFlat += r.passive.dailyRevenueFlat;
      triggeredRelicIds.push(r.id);
    }
    if (r.passive?.dailyMultAdd) {
      nextMult = Number((nextMult + r.passive.dailyMultAdd).toFixed(2));
      triggeredRelicIds.push(r.id);
    }
    if (r.passive?.dailyMetric) {
      METRIC_KEYS.forEach((k) => {
        const d = r.passive?.dailyMetric?.[k] ?? 0;
        if (d !== 0) {
          nextMetrics[k] = clampMetric(nextMetrics[k] + d);
          metricDeltas[k] = (metricDeltas[k] ?? 0) + d;
          triggeredRelicIds.push(r.id);
        }
      });
    }
    if (r.passive?.autoAppEveryNDays && state.day % r.passive.autoAppEveryNDays === 0) {
      nextApps += 1;
      eventRevUsd += 180;
      const tCost = r.passive.autoAppTrustCost ?? 0;
      if (tCost > 0) {
        nextMetrics.trust = clampMetric(nextMetrics.trust - tCost);
        metricDeltas.trust = (metricDeltas.trust ?? 0) - tCost;
      }
      triggeredRelicIds.push(r.id);
      newLogs.push(
        makeLog(state.day, 'relic', r.name, `自动换包产线产出 1 个新马甲包（在架 ${nextApps} 个）并入账 $180！`)
      );
    }
    if (r.passive?.day25BillShock && state.day === 25) {
      nextMetrics.cash = clampMetric(nextMetrics.cash - 12);
      metricDeltas.cash = (metricDeltas.cash ?? 0) - 12;
      triggeredRelicIds.push(r.id);
      newLogs.push(
        makeLog(
          state.day,
          'alert',
          '云账单惊魂',
          '第 25 天日元迎新赠金到期，一条忘记关的测试机扣了信用卡真钱！现金流 -12。'
        )
      );
    }
  });

  // 产线健康度影响当日在架包真实收益系数
  const infraFactor = nextMetrics.infra >= 60 ? 1.0 : nextMetrics.infra >= 30 ? 0.8 : 0.55;
  const trustFactor = nextMetrics.trust >= 50 ? 1.0 : 0.78;
  const basePerApp = 55;
  const dailyPassiveIncome = Math.round((nextApps * basePerApp * nextMult + dailyFlat) * infraFactor * trustFactor);
  const totalTurnRevenue = dailyPassiveIncome + eventRevUsd;

  // 收入高时会轻微回血现金流，低收益+高包维护费会扣少量现金流
  const maintenanceDrain = Math.max(1, Math.floor(nextApps * 0.7));
  const cashFlowBonus = totalTurnRevenue >= 320 ? 3 : totalTurnRevenue >= 180 ? 1 : -maintenanceDrain;
  nextMetrics.cash = clampMetric(nextMetrics.cash + cashFlowBonus);
  metricDeltas.cash = (metricDeltas.cash ?? 0) + cashFlowBonus;

  newLogs.push(
    makeLog(
      state.day,
      'income',
      '日终结算',
      `${nextApps} 个在架包 × ${nextMult.toFixed(2)}x 倍率日产结算${
        eventRevUsd !== 0 ? `（含事件净额 ${eventRevUsd > 0 ? '+' : ''}$${eventRevUsd}）` : ''
      }`,
      undefined,
      totalTurnRevenue
    )
  );

  // 每 7 天自动补充一张战术卡（上限 4 张）
  let nextTactics = [...state.tactics];
  if (state.day % 7 === 0 && nextTactics.length < MAX_TACTICS) {
    const ownedTacticIds = new Set(nextTactics.map((t) => t.id));
    const candidates = TACTIC_POOL.filter((t) => !ownedTacticIds.has(t.id));
    const pick =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : TACTIC_POOL[Math.floor(Math.random() * TACTIC_POOL.length)];
    nextTactics.push(pick);
    newLogs.push(makeLog(state.day, 'tactic', '战术补给', `获得新战术底牌「${pick.name}」！`));
  }

  const nextTotalRevenue = Math.max(0, state.totalRevenueUsd + totalTurnRevenue);
  const nextPeakApps = Math.max(state.peakApps, nextApps);
  const nextDay = state.day + 1;

  const feedback = {
    id: Date.now(),
    label: choice.label,
    revenueDeltaUsd: totalTurnRevenue,
    metricDeltas,
    triggeredRelicIds: Array.from(new Set(triggeredRelicIds)),
    outcomeText: choice.outcomeLog,
  };

  // 先检查是否爆毙
  const failEnding = evaluateFailureEnding(nextMetrics);
  if (failEnding) {
    return {
      ...state,
      phase: 'ended',
      metrics: nextMetrics,
      totalRevenueUsd: nextTotalRevenue,
      lastDayIncomeUsd: totalTurnRevenue,
      activeApps: nextApps,
      peakApps: nextPeakApps,
      revenueMult: nextMult,
      shieldMitigation: false,
      tactics: nextTactics,
      logs: [...newLogs.reverse(), ...state.logs].slice(0, 60),
      ending: failEnding,
      lastFeedback: feedback,
      cardsResolved: state.cardsResolved + 1,
    };
  }

  // 检查是否撑满 30 天通关
  if (state.day >= state.maxDays) {
    const tempState: GameState = {
      ...state,
      metrics: nextMetrics,
      totalRevenueUsd: nextTotalRevenue,
      activeApps: nextApps,
      peakApps: nextPeakApps,
      revenueMult: nextMult,
    };
    return {
      ...tempState,
      phase: 'ended',
      lastDayIncomeUsd: totalTurnRevenue,
      shieldMitigation: false,
      tactics: nextTactics,
      logs: [...newLogs.reverse(), ...state.logs].slice(0, 60),
      ending: evaluateVictoryEnding(tempState),
      lastFeedback: feedback,
      cardsResolved: state.cardsResolved + 1,
    };
  }

  // 每满 5 天（第 5、10、15、20、25 天结束时）触发「黑市遗物三选一」
  const shouldDraftRelic = state.day % 5 === 0 && state.relics.length < MAX_RELICS;
  const draftOptions = shouldDraftRelic ? rollRelicDraft(allRelics, state.relics) : [];

  const nextEvent = pickNextEvent(allEvents, nextDay, state.seenEventIds, event.id);

  return {
    ...state,
    phase: shouldDraftRelic && draftOptions.length > 0 ? 'relic_draft' : 'playing',
    day: nextDay,
    metrics: nextMetrics,
    totalRevenueUsd: nextTotalRevenue,
    lastDayIncomeUsd: totalTurnRevenue,
    activeApps: nextApps,
    peakApps: nextPeakApps,
    revenueMult: nextMult,
    shieldMitigation: false,
    currentEvent: nextEvent,
    seenEventIds: [...state.seenEventIds, nextEvent.id],
    draftOptions,
    tactics: nextTactics,
    logs: [...newLogs.reverse(), ...state.logs].slice(0, 60),
    lastFeedback: feedback,
    streakSafe: choice.stance === 'safe' ? state.streakSafe + 1 : 0,
    streakBold: choice.stance === 'bold' ? state.streakBold + 1 : 0,
    cardsResolved: state.cardsResolved + 1,
  };
}

export function selectDraftRelic(state: GameState, relic: RelicCard): GameState {
  if (state.phase !== 'relic_draft') return state;

  const nextMetrics = { ...state.metrics };
  let nextRev = state.totalRevenueUsd;
  let nextApps = state.activeApps;
  let nextMult = state.revenueMult;

  const onAcq = relic.passive?.onAcquire;
  if (onAcq) {
    METRIC_KEYS.forEach((k) => {
      if (onAcq[k]) {
        nextMetrics[k] = clampMetric(nextMetrics[k] + (onAcq[k] ?? 0));
      }
    });
    if (onAcq.revenueUsd) nextRev = Math.max(0, nextRev + onAcq.revenueUsd);
    if (onAcq.appsDelta) nextApps = Math.max(1, nextApps + onAcq.appsDelta);
    if (onAcq.multDelta) nextMult = Number((nextMult + onAcq.multDelta).toFixed(2));
  }

  const nextRelics = [...state.relics, relic].slice(0, MAX_RELICS);
  const log = makeLog(state.day, 'relic', '装备库', `装配遗物「${relic.name}」：${relic.effectSummary}`);

  return {
    ...state,
    phase: 'playing',
    metrics: nextMetrics,
    totalRevenueUsd: nextRev,
    activeApps: nextApps,
    peakApps: Math.max(state.peakApps, nextApps),
    revenueMult: nextMult,
    relics: nextRelics,
    draftOptions: [],
    logs: [log, ...state.logs].slice(0, 60),
  };
}

export function skipDraftRelic(state: GameState): GameState {
  if (state.phase !== 'relic_draft') return state;
  const log = makeLog(state.day, 'system', '装备库', '跳过了本次遗物选择，换取 $120 现金补贴与 SAN +5。');
  return {
    ...state,
    phase: 'playing',
    totalRevenueUsd: state.totalRevenueUsd + 120,
    metrics: {
      ...state.metrics,
      san: clampMetric(state.metrics.san + 5),
    },
    draftOptions: [],
    logs: [log, ...state.logs].slice(0, 60),
  };
}

export function playTacticCard(
  state: GameState,
  tacticIndex: number,
  allEvents: GameEventCard[],
  allRelics: RelicCard[]
): GameState {
  if (state.phase !== 'playing') return state;
  const tactic: TacticCard | undefined = state.tactics[tacticIndex];
  if (!tactic) return state;

  const remainingTactics = state.tactics.filter((_, idx) => idx !== tacticIndex);
  const nextMetrics = { ...state.metrics };
  let nextApps = state.activeApps;
  let nextRev = state.totalRevenueUsd;
  let nextShield = state.shieldMitigation;
  let nextEvent = state.currentEvent;
  let nextSeen = state.seenEventIds;
  let nextPhase: GameState['phase'] = 'playing';
  let nextDraft = state.draftOptions;
  let logText = '';

  switch (tactic.kind) {
    case 'mitigate': {
      nextShield = true;
      nextMetrics.infra = clampMetric(nextMetrics.infra + 8);
      logText = '打出「上午低峰灰度」：本回合所有负面指标扣减减半，产线健康 +8！';
      break;
    }
    case 'reroll': {
      nextMetrics.san = clampMetric(nextMetrics.san + 6);
      const replaced = pickNextEvent(allEvents, state.day, state.seenEventIds, state.currentEvent?.id);
      nextEvent = replaced;
      nextSeen = [...state.seenEventIds, replaced.id];
      logText = `打出「AI 替写万字申诉信」：成功避开棘手事件，SAN +6，已重抽新事件！`;
      break;
    }
    case 'repair': {
      nextMetrics.infra = clampMetric(nextMetrics.infra + 22);
      nextMetrics.san = clampMetric(nextMetrics.san + 4);
      logText = '打出「SSH 强启构建机」：构建队列瞬间通畅，产线健康 +22、SAN +4！';
      break;
    }
    case 'reskin': {
      nextApps += 1;
      nextRev += 180;
      nextMetrics.trust = clampMetric(nextMetrics.trust - 7);
      logText = `打出「紧急换皮抢跑」：在架包 +1（当前 ${nextApps} 个）、入账 $180，渠道信誉 -7。`;
      break;
    }
    case 'relic_draft': {
      const rolled = rollRelicDraft(allRelics, state.relics);
      if (rolled.length > 0 && state.relics.length < MAX_RELICS) {
        nextPhase = 'relic_draft';
        nextDraft = rolled;
        logText = '打出「双号配额超频」：额外触发一次装备库遗物三选一！';
      } else {
        nextRev += 260;
        logText = '装备槽已满，「双号配额超频」自动折现为 $260！';
      }
      break;
    }
    case 'surge_cash': {
      nextRev += 360;
      nextMetrics.cash = clampMetric(nextMetrics.cash + 16);
      nextMetrics.trust = clampMetric(nextMetrics.trust - 8);
      nextMetrics.san = clampMetric(nextMetrics.san - 5);
      logText = '打出「插屏广告临时拉满」：入账 $360、现金流 +16，渠道信誉 -8、SAN -5。';
      break;
    }
  }

  const failEnding = evaluateFailureEnding(nextMetrics);
  const log = makeLog(state.day, 'tactic', '战术底牌', logText);

  return {
    ...state,
    phase: failEnding ? 'ended' : nextPhase,
    ending: failEnding ?? state.ending,
    metrics: nextMetrics,
    activeApps: nextApps,
    peakApps: Math.max(state.peakApps, nextApps),
    totalRevenueUsd: nextRev,
    shieldMitigation: nextShield,
    currentEvent: nextEvent,
    seenEventIds: nextSeen,
    draftOptions: nextDraft,
    tactics: remainingTactics,
    logs: [log, ...state.logs].slice(0, 60),
  };
}

export function getAllEvents(customEvents: GameEventCard[]): GameEventCard[] {
  const seenTitles = new Set(BUILTIN_EVENTS.map((e) => e.title));
  const extra = customEvents.filter((e) => !seenTitles.has(e.title));
  return [...BUILTIN_EVENTS, ...extra];
}

export function getAllRelics(customRelics: RelicCard[]): RelicCard[] {
  const seenNames = new Set(BUILTIN_RELICS.map((r) => r.name));
  const extra = customRelics.filter((r) => !seenNames.has(r.name));
  return [...BUILTIN_RELICS, ...extra];
}
