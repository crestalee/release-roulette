import { TacticCard } from '../types/game';

export const TACTIC_POOL: TacticCard[] = [
  {
    id: 'morning-canary',
    name: '上午低峰灰度',
    costLabel: '战术 · 消耗',
    tagline: '先放 5% 流量试水，炸了也能体面回滚。',
    effectText: '本回合所有负面指标惩罚减半，并立刻产线健康 +8。',
    kind: 'mitigate',
  },
  {
    id: 'ai-appeal-letter',
    name: 'AI 替写万字申诉信',
    costLabel: '战术 · 消耗',
    tagline: '礼貌、卑微、引经据典，专治审核员模板回复。',
    effectText: '跳过当前棘手事件卡并重抽一张，同时 SAN +6。',
    kind: 'reroll',
  },
  {
    id: 'ssh-hard-reboot',
    name: 'SSH 强启构建机',
    costLabel: '战术 · 消耗',
    tagline: '重启解决 90% 的 Windows 疑难杂症。',
    effectText: '立刻产线健康 +22，SAN +4。',
    kind: 'repair',
  },
  {
    id: 'midnight-reskin-drop',
    name: '紧急换皮抢跑',
    costLabel: '战术 · 消耗',
    tagline: '这个包卡审了？没关系，换件马甲再提一个。',
    effectText: '立刻在架包 +1，入账 $180，渠道信誉 -7。',
    kind: 'reskin',
  },
  {
    id: 'dual-account-overclock',
    name: '双号配额超频',
    costLabel: '战术 · 消耗',
    tagline: '趁周配额重置前，直接拉满算力开一件新装备。',
    effectText: '立刻触发一次额外的「遗物三选一」装备库。',
    kind: 'relic_draft',
  },
  {
    id: 'emergency-ecpm-push',
    name: '插屏广告临时拉满',
    costLabel: '战术 · 消耗',
    tagline: '先活过这个月房租，骂声下周再说。',
    effectText: '立刻入账 $360、现金流 +16，但渠道信誉 -8、SAN -5。',
    kind: 'surge_cash',
  },
];

export function createStarterTactics(): TacticCard[] {
  return [TACTIC_POOL[0], TACTIC_POOL[1], TACTIC_POOL[2]];
}
