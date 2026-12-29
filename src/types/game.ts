export type MetricKey = 'cash' | 'trust' | 'san' | 'infra';

export type CurrencyMode = 'USD' | 'JPY' | 'CNY';

export type EventCategory =
  | 'review'     // 审核邮件
  | 'risk'       // 渠道风控
  | 'infra'      // 构建产线
  | 'monetize'   // 广告变现
  | 'surge'      // 突发爆量
  | 'wildcard';  // 神秘奇遇

export type RelicRarity = 'common' | 'rare' | 'epic' | 'mythic';

export interface MetricDelta {
  cash?: number;
  trust?: number;
  san?: number;
  infra?: number;
  revenueUsd?: number; // 立即获得的额外现金收益（美元）
  appsDelta?: number;  // 在架 App 数量变化
  multDelta?: number;  // 永久收益倍率变化
}

export interface EventChoice {
  label: string;       // 按钮主文案（简洁有力）
  sublabel?: string;   // 黑色幽默副注
  stance: 'bold' | 'safe' | 'chaos';
  effects: MetricDelta;
  outcomeLog: string;  // 选择后写入收件箱/日志的吐槽
  grantTacticId?: string;
  grantRelicId?: string;
}

export interface GameEventCard {
  id: string;
  category: EventCategory;
  sender: string;      // 如 "应用商店审核组" / "win-builder" / "凌晨3点的你自己"
  title: string;
  body: string;
  tag?: string;        // 小角标，如 "加急" / "风控红牌" / "玄学"
  minDay?: number;
  maxDay?: number;
  unique?: boolean;    // 一局最多出现一次
  weight?: number;     // 抽卡权重，默认 10
  left: EventChoice;
  right: EventChoice;
}

export interface RelicCard {
  id: string;
  name: string;
  rarity: RelicRarity;
  icon: string;        // lucide 图标名或短码
  tagline: string;     // 黑色幽默一句话介绍
  effectSummary: string; // 机制说明
  // 静态/钩子效果参数
  passive?: {
    dailyRevenueFlat?: number;
    dailyMultAdd?: number;
    dailyMetric?: Partial<Record<MetricKey, number>>;
    sanLossReduction?: number;      // 0..0.8
    infraLossReduction?: number;    // 0..0.8
    trustLossReduction?: number;    // 0..0.8
    safeChoiceMultBonus?: number;   // 选 safe 选项增加倍率
    boldChoiceRevenueBonus?: number;// 选 bold 选项额外美元收益
    monetizeRevenueMult?: number;   // 变现/爆量事件收益系数
    autoAppEveryNDays?: number;     // 每 N 天自动新上架 1 个马甲包
    autoAppTrustCost?: number;      // 自动换包时的信誉消耗
    onAcquire?: MetricDelta;        // 获得时立刻触发
    day25BillShock?: boolean;       // 彩蛋：日元云赠金第 25 天账单惊魂
  };
}

export interface TacticCard {
  id: string;
  name: string;
  costLabel: string;
  tagline: string;
  effectText: string;
  kind: 'mitigate' | 'reroll' | 'repair' | 'reskin' | 'relic_draft' | 'surge_cash';
}

export interface LogEntry {
  id: string;
  day: number;
  kind: 'event' | 'income' | 'relic' | 'tactic' | 'alert' | 'system';
  sender: string;
  text: string;
  deltaText?: string;
  deltaUsd?: number;
}

export interface EndingDef {
  id: string;
  title: string;
  rank: string;
  subtitle: string;
  epilogue: string;
  tone: 'victory' | 'legend' | 'fail';
  trigger:
    | 'cash_zero'
    | 'trust_zero'
    | 'san_zero'
    | 'infra_zero'
    | 'survived_basic'
    | 'survived_rich'
    | 'survived_legend'
    | 'survived_burnt';
}

export interface CustomPackPayload {
  packName?: string;
  author?: string;
  events?: GameEventCard[];
  relics?: RelicCard[];
}

export interface TurnFeedback {
  id: number;
  label: string;
  revenueDeltaUsd: number;
  metricDeltas: Partial<Record<MetricKey, number>>;
  triggeredRelicIds: string[];
  outcomeText: string;
}

export interface GameState {
  phase: 'title' | 'playing' | 'relic_draft' | 'ended';
  day: number;
  maxDays: number;
  metrics: Record<MetricKey, number>;
  totalRevenueUsd: number;
  lastDayIncomeUsd: number;
  activeApps: number;
  peakApps: number;
  revenueMult: number;
  shieldMitigation: boolean; // 本回合负面惩罚减半（战术卡效果）
  currentEvent: GameEventCard | null;
  seenEventIds: string[];
  relics: RelicCard[];
  draftOptions: RelicCard[];
  tactics: TacticCard[];
  logs: LogEntry[];
  ending: EndingDef | null;
  lastFeedback: TurnFeedback | null;
  streakSafe: number;
  streakBold: number;
  cardsResolved: number;
  customPackNames: string[];
  customEventCount: number;
  customRelicCount: number;
}
