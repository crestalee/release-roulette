import { CustomPackPayload, GameEventCard, RelicCard } from '../types/game';

export interface PackImportResult {
  ok: boolean;
  packName: string;
  events: GameEventCard[];
  relics: RelicCard[];
  warnings: string[];
  error?: string;
}

const VALID_CATEGORIES = new Set(['review', 'risk', 'infra', 'monetize', 'surge', 'wildcard']);
const VALID_STANCES = new Set(['bold', 'safe', 'chaos']);
const VALID_RARITIES = new Set(['common', 'rare', 'epic', 'mythic']);

function clampNum(v: unknown, min: number, max: number): number | undefined {
  if (typeof v !== 'number' || Number.isNaN(v)) return undefined;
  return Math.max(min, Math.min(max, v));
}

function sanitizeChoice(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.label !== 'string' || !raw.label.trim()) return null;
  const eff = raw.effects && typeof raw.effects === 'object' ? raw.effects : {};
  return {
    label: raw.label.trim().slice(0, 48),
    sublabel: typeof raw.sublabel === 'string' ? raw.sublabel.trim().slice(0, 60) : undefined,
    stance: VALID_STANCES.has(raw.stance) ? raw.stance : ('safe' as const),
    effects: {
      cash: clampNum(eff.cash, -35, 35),
      trust: clampNum(eff.trust, -35, 35),
      san: clampNum(eff.san, -35, 35),
      infra: clampNum(eff.infra, -35, 35),
      revenueUsd: clampNum(eff.revenueUsd, -500, 1200),
      appsDelta: clampNum(eff.appsDelta, -2, 3),
      multDelta: clampNum(eff.multDelta, -0.3, 0.5),
    },
    outcomeLog:
      typeof raw.outcomeLog === 'string' && raw.outcomeLog.trim()
        ? raw.outcomeLog.trim().slice(0, 160)
        : '决策已执行，静待市场反馈。',
  };
}

export function parseCustomPackJson(rawText: string): PackImportResult {
  const warnings: string[] = [];
  let cleaned = rawText.trim();
  // 允许用户直接把 Opus 输出的 ```json ... ``` 代码块整段粘进来
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  let parsed: CustomPackPayload;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return {
      ok: false,
      packName: '',
      events: [],
      relics: [],
      warnings: [],
      error: `JSON 解析失败：${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      packName: '',
      events: [],
      relics: [],
      warnings: [],
      error: '顶层结构必须是 JSON 对象（包含 events 和/或 relics 数组）。',
    };
  }

  const packName =
    typeof parsed.packName === 'string' && parsed.packName.trim()
      ? parsed.packName.trim().slice(0, 40)
      : 'Opus 扩展卡包';

  const events: GameEventCard[] = [];
  if (Array.isArray(parsed.events)) {
    parsed.events.forEach((ev: any, idx: number) => {
      if (!ev || typeof ev !== 'object' || typeof ev.title !== 'string' || typeof ev.body !== 'string') {
        warnings.push(`跳过第 ${idx + 1} 张无效事件卡（缺少 title/body）`);
        return;
      }
      const left = sanitizeChoice(ev.left);
      const right = sanitizeChoice(ev.right);
      if (!left || !right) {
        warnings.push(`跳过事件「${ev.title}」（缺少有效的 left/right 选项）`);
        return;
      }
      events.push({
        id:
          typeof ev.id === 'string' && ev.id.trim()
            ? `custom-${ev.id.trim()}`
            : `custom-ev-${Date.now()}-${idx}`,
        category: VALID_CATEGORIES.has(ev.category) ? ev.category : 'wildcard',
        sender: typeof ev.sender === 'string' && ev.sender.trim() ? ev.sender.trim().slice(0, 32) : '外部扩展包',
        title: ev.title.trim().slice(0, 48),
        body: ev.body.trim().slice(0, 260),
        tag: typeof ev.tag === 'string' ? ev.tag.trim().slice(0, 18) : 'Opus 扩展',
        minDay: clampNum(ev.minDay, 1, 30),
        maxDay: clampNum(ev.maxDay, 1, 30),
        unique: Boolean(ev.unique),
        weight: clampNum(ev.weight, 1, 30) ?? 12,
        left,
        right,
      });
    });
  }

  const relics: RelicCard[] = [];
  if (Array.isArray(parsed.relics)) {
    parsed.relics.forEach((rel: any, idx: number) => {
      if (!rel || typeof rel !== 'object' || typeof rel.name !== 'string') {
        warnings.push(`跳过第 ${idx + 1} 张无效遗物卡（缺少 name）`);
        return;
      }
      const p = rel.passive && typeof rel.passive === 'object' ? rel.passive : {};
      const dm = p.dailyMetric && typeof p.dailyMetric === 'object' ? p.dailyMetric : undefined;
      relics.push({
        id:
          typeof rel.id === 'string' && rel.id.trim()
            ? `custom-${rel.id.trim()}`
            : `custom-rel-${Date.now()}-${idx}`,
        name: rel.name.trim().slice(0, 30),
        rarity: VALID_RARITIES.has(rel.rarity) ? rel.rarity : 'rare',
        icon: typeof rel.icon === 'string' ? rel.icon : 'sparkles',
        tagline: typeof rel.tagline === 'string' ? rel.tagline.trim().slice(0, 80) : '来自扩展包的神秘装备。',
        effectSummary:
          typeof rel.effectSummary === 'string'
            ? rel.effectSummary.trim().slice(0, 120)
            : '提供持续被动增益。',
        passive: {
          dailyRevenueFlat: clampNum(p.dailyRevenueFlat, 0, 220),
          dailyMultAdd: clampNum(p.dailyMultAdd, 0, 0.08),
          sanLossReduction: clampNum(p.sanLossReduction, 0, 0.6),
          infraLossReduction: clampNum(p.infraLossReduction, 0, 0.6),
          trustLossReduction: clampNum(p.trustLossReduction, 0, 0.6),
          safeChoiceMultBonus: clampNum(p.safeChoiceMultBonus, 0, 0.25),
          boldChoiceRevenueBonus: clampNum(p.boldChoiceRevenueBonus, 0, 260),
          monetizeRevenueMult: clampNum(p.monetizeRevenueMult, 1, 2.2),
          autoAppEveryNDays: clampNum(p.autoAppEveryNDays, 3, 10),
          autoAppTrustCost: clampNum(p.autoAppTrustCost, 0, 6),
          dailyMetric: dm
            ? {
                cash: clampNum(dm.cash, -8, 8),
                trust: clampNum(dm.trust, -8, 8),
                san: clampNum(dm.san, -8, 8),
                infra: clampNum(dm.infra, -8, 8),
              }
            : undefined,
          onAcquire: p.onAcquire
            ? {
                cash: clampNum(p.onAcquire.cash, -25, 25),
                trust: clampNum(p.onAcquire.trust, -25, 25),
                san: clampNum(p.onAcquire.san, -25, 25),
                infra: clampNum(p.onAcquire.infra, -25, 25),
                revenueUsd: clampNum(p.onAcquire.revenueUsd, -300, 600),
                appsDelta: clampNum(p.onAcquire.appsDelta, -1, 3),
                multDelta: clampNum(p.onAcquire.multDelta, -0.2, 0.4),
              }
            : undefined,
        },
      });
    });
  }

  if (events.length === 0 && relics.length === 0) {
    return {
      ok: false,
      packName,
      events: [],
      relics: [],
      warnings,
      error: '未解析到任何有效事件卡或遗物卡，请检查 JSON 字段名。',
    };
  }

  return {
    ok: true,
    packName,
    events,
    relics,
    warnings,
  };
}

export const OPUS_EXPANSION_PROMPT = `你是《审核地狱 · Release Roulette》的首席黑色幽默文案导演与数值策划。
请为这款“独立安卓开发者 30 天上架生存肉鸽卡牌游戏”创作一份高质量 JSON 扩展卡包，要求：
1. 产出 **40 张高密度黑色幽默事件卡 (events)** + **16 张能玩出流派 Combo 的遗物卡 (relics)**。
2. 题材覆盖：安卓各渠道离谱审核拒审、隐私合规玄学、穿山甲/广告变现起伏、马甲换包与新包矩阵、Windows 构建机/真机玄学事故、AI 多代理写代码翻车或神发挥、独立开发者深夜精神状态、云赠金/币种错觉、竞品碰瓷、爆款天降流量等。
3. 文风要求：极度地道、克制讽刺、像真实老油条独立开发者的自嘲，拒绝尬梗和网文废话，每张卡的左右选择必须形成真实的策略两难（高收益配高风险 vs 稳健保命但掉头发/慢赚钱），不要一边纯正面一边纯负面。
4. 只输出合法 JSON（可包裹在 \`\`\`json 代码块中），严格遵循以下 TypeScript Schema：

\`\`\`json
{
  "packName": "审核地狱 · Opus 毒舌扩展包 Vol.1",
  "author": "Claude Opus 5.5",
  "events": [
    {
      "id": "opus-ev-01",
      "category": "review | risk | infra | monetize | surge | wildcard",
      "sender": "发件人/来源（15字以内）",
      "title": "事件标题（22字以内）",
      "tag": "短角标（6字以内）",
      "body": "事件正文（50-110字，细节越精准越好笑）",
      "minDay": 1,
      "unique": false,
      "weight": 12,
      "left": {
        "label": "左选项主按钮（16字以内）",
        "sublabel": "吐槽副注（18字以内）",
        "stance": "safe | bold | chaos",
        "effects": { "cash": 0, "trust": 8, "san": -6, "infra": 0, "revenueUsd": 0, "appsDelta": 0, "multDelta": 0 },
        "outcomeLog": "选择后显示在中台日志里的一句话吐槽（50字以内）"
      },
      "right": {
        "label": "右选项主按钮（16字以内）",
        "sublabel": "吐槽副注（18字以内）",
        "stance": "safe | bold | chaos",
        "effects": { "cash": 8, "trust": -10, "san": 4, "revenueUsd": 220 },
        "outcomeLog": "选择后显示在中台日志里的一句话吐槽（50字以内）"
      }
    }
  ],
  "relics": [
    {
      "id": "opus-rel-01",
      "name": "遗物名（12字以内）",
      "rarity": "common | rare | epic | mythic",
      "icon": "sparkles | shield-check | terminal | flame | coins | coffee | cpu | layers | globe | lock",
      "tagline": "黑色幽默一句话介绍",
      "effectSummary": "清晰的机制数值描述",
      "passive": {
        "dailyRevenueFlat": 40,
        "dailyMultAdd": 0.02,
        "sanLossReduction": 0.25,
        "infraLossReduction": 0,
        "trustLossReduction": 0,
        "safeChoiceMultBonus": 0.08,
        "boldChoiceRevenueBonus": 100,
        "monetizeRevenueMult": 1.3,
        "dailyMetric": { "cash": 0, "trust": 1, "san": 2, "infra": 0 },
        "onAcquire": { "cash": 0, "trust": 0, "san": 0, "infra": 0, "revenueUsd": 100, "appsDelta": 0, "multDelta": 0.1 }
      }
    }
  ]
}
\`\`\`

注意：不要在 JSON 中使用注释、尾随逗号或真实个人隐私数据，直接输出完整 JSON。`;
