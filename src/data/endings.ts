import { EndingDef } from '../types/game';

export const ENDINGS: Record<EndingDef['trigger'], EndingDef> = {
  cash_zero: {
    id: 'end-cash-zero',
    trigger: 'cash_zero',
    title: '信用卡账单刺客',
    rank: 'F · 现金流断裂',
    subtitle: '服务器账单、买量费与房租同一天扣款成功。',
    epilogue:
      '你盯着云控制台里那串已经过期的日元迎新赠金沉默了三分钟，默默打开了招聘软件，把简历顶部从「独立全栈创始人」改回了「熟练掌握 CRUD，可接受大小周」。',
    tone: 'fail',
  },
  trust_zero: {
    id: 'end-trust-zero',
    trigger: 'trust_zero',
    title: '全线连坐封号',
    rank: 'F · 渠道黑名单',
    subtitle: '一封标题为「账号永久终止」的邮件终结了所有幻想。',
    epilogue:
      '你辛辛苦苦养的马甲包在同一小时内全线变灰，申诉通道秒回同一段机器模板。唯一的好消息是，你今天终于可以晚上十一点前睡觉了。',
    tone: 'fail',
  },
  san_zero: {
    id: 'end-san-zero',
    trigger: 'san_zero',
    title: '凌晨三点去大理',
    rank: 'E · 开发者离线',
    subtitle: '连续第 14 次因为“隐私弹窗字体偏浅”被驳回后，你悟了。',
    epilogue:
      '你优雅地合上笔记本，拔掉构建机电源，顺手把邮箱通知全部静音。三天后，你在洱海边支起了一张摆着手冲咖啡的小木桌，再也没看过一行 Gradle 报错。',
    tone: 'fail',
  },
  infra_zero: {
    id: 'end-infra-zero',
    trigger: 'infra_zero',
    title: '产线物理熔断',
    rank: 'F · 构建机升天',
    subtitle: 'Win 构建机蓝屏死循环，测试真机顺手把后盖顶开了。',
    epilogue:
      '主干构建彻底失联，线上紧急热修包发不出去，评论区一星差评如瀑布般倾泻。你对着机箱里飘出的那缕焦香味，深刻理解了什么叫硬件单点故障。',
    tone: 'fail',
  },
  survived_burnt: {
    id: 'end-survived-burnt',
    trigger: 'survived_burnt',
    title: '惨胜：靠咖啡因续命的孤勇者',
    rank: 'B · 极限通关',
    subtitle: '你活过了 30 天，但四项指标像刚从 ICU 推出来。',
    epilogue:
      '账上赚了点辛苦钱，应用也还勉强挂在商店里，但你的黑眼圈和审核员的拒审理由一样厚。不管怎样，你没倒下——下个月调调产线，还能继续卷。',
    tone: 'victory',
  },
  survived_basic: {
    id: 'end-survived-basic',
    trigger: 'survived_basic',
    title: '稳健独立发行人',
    rank: 'A · 跑通闭环',
    subtitle: '30 天稳扎稳打，单人流水线已经能自己造血。',
    epilogue:
      '邮件自动流转、构建机听话稳定、现金流开始正向滚动。你喝着冰美式看着后台曲线，第一次真切感觉到：一个人干一支小团队的活，好像真能走通。',
    tone: 'victory',
  },
  survived_rich: {
    id: 'end-survived-rich',
    trigger: 'survived_rich',
    title: '隐形应用矩阵大亨',
    rank: 'S · 自动印钞',
    subtitle: '三十天跑出爆发收益，你一个人就是一家发行公司。',
    epilogue:
      '别人还在开三个小时需求评审会时，你的自动化产线已经在后台安静地过审了新版本。你打开结算页面切成日元模式截了张图，决定今晚给自己加两份和牛。',
    tone: 'legend',
  },
  survived_legend: {
    id: 'end-survived-legend',
    trigger: 'survived_legend',
    title: '赛博上架之神 · 零人工永动机',
    rank: 'S+ · 传奇成就',
    subtitle: '高收益、高信誉、高 SAN 值、高稳态——审核地狱被你打通关了。',
    epilogue:
      '渠道审核员见到你的签名包直接秒过，构建机连续三十天零报错，多主体矩阵稳定产金。你在深色陶土橙的屏幕上关掉最后一个待办，真正的自由开始了。',
    tone: 'legend',
  },
};
