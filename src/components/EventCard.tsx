import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  MailWarning,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { EventCategory, GameEventCard, MetricDelta } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface EventCardProps {
  event: GameEventCard;
  day: number;
  maxDays: number;
  shieldActive: boolean;
  onChoose: (side: 'left' | 'right') => void;
  onPreview: (effects: MetricDelta | null) => void;
}

const CATEGORY_INFO: Record<
  EventCategory,
  { label: string; className: string; Icon: React.FC<{ size?: number }> }
> = {
  review: { label: '审核邮件', className: 'cat-review', Icon: MailWarning },
  risk: { label: '渠道风控', className: 'cat-risk', Icon: ShieldAlert },
  infra: { label: '构建产线', className: 'cat-infra', Icon: Cpu },
  monetize: { label: '广告变现', className: 'cat-monetize', Icon: TrendingUp },
  surge: { label: '突发爆量', className: 'cat-surge', Icon: Zap },
  wildcard: { label: '神秘奇遇', className: 'cat-wildcard', Icon: Sparkles },
};

const STANCE_TEXT: Record<'safe' | 'bold' | 'chaos', { text: string; cls: string }> = {
  safe: { text: '稳健', cls: 'stance-safe' },
  bold: { text: '激进', cls: 'stance-bold' },
  chaos: { text: '作死', cls: 'stance-chaos' },
};

export const EventCard: React.FC<EventCardProps> = ({
  event,
  day,
  maxDays,
  shieldActive,
  onChoose,
  onPreview,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [hoveredSide, setHoveredSide] = useState<'left' | 'right' | null>(null);
  const [exitDir, setExitDir] = useState<'left' | 'right' | null>(null);
  const dragStartRef = useRef<{ x: number; pointerId: number } | null>(null);

  // 每次换卡重置状态
  useEffect(() => {
    setDragX(0);
    setDragging(false);
    setTilt({ rx: 0, ry: 0 });
    setHoveredSide(null);
    setExitDir(null);
    onPreview(null);
  }, [event.id]);

  // 键盘快捷键 ← / A 选左，→ / D 选右
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
      if (exitDir) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        triggerChoice('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        triggerChoice('right');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event.id, exitDir]);

  const triggerChoice = (side: 'left' | 'right') => {
    if (exitDir) return;
    soundEngine.playSwipe();
    setExitDir(side);
    onPreview(null);
    window.setTimeout(() => {
      onChoose(side);
    }, 170);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // 点击按钮本身时交给按钮 onClick，避免干扰
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, pointerId: e.pointerId };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      setDragX(dx);
      if (dx < -35) {
        onPreview(event.left.effects);
      } else if (dx > 35) {
        onPreview(event.right.effects);
      } else {
        onPreview(null);
      }
      return;
    }

    // 非拖拽时计算细腻 3D 倾斜
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 5.5 });
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    dragStartRef.current = null;
    if (dragX <= -100) {
      triggerChoice('left');
    } else if (dragX >= 100) {
      triggerChoice('right');
    } else {
      setDragX(0);
      onPreview(null);
    }
  };

  const handleMouseLeave = () => {
    if (!dragging) {
      setTilt({ rx: 0, ry: 0 });
    }
  };

  const cat = CATEGORY_INFO[event.category];
  const CatIcon = cat.Icon;

  const swipeSide: 'left' | 'right' | null =
    dragX < -35 ? 'left' : dragX > 35 ? 'right' : hoveredSide;

  const transformStyle = exitDir
    ? `translateX(${exitDir === 'left' ? -460 : 460}px) rotate(${exitDir === 'left' ? -14 : 14}deg)`
    : dragging
      ? `translateX(${dragX}px) rotate(${dragX * 0.045}deg)`
      : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;

  const progressPct = Math.min(100, Math.round((day / maxDays) * 100));

  return (
    <div className="card-stage">
      <div className="day-ribbon">
        <span>DAY {String(day).padStart(2, '0')} / {maxDays}</span>
        <div className="day-progress-track">
          <div className="day-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span>每 5 天开装备库</span>
      </div>

      {shieldActive && (
        <div className="shield-banner">
          <AlertTriangle size={13} />
          <span>「上午低峰灰度」生效中：本回合负面惩罚减半</span>
        </div>
      )}

      <div className="event-card-wrapper">
        <div
          ref={cardRef}
          className={`event-card${swipeSide === 'left' ? ' tilt-left' : ''}${
            swipeSide === 'right' ? ' tilt-right' : ''
          }`}
          style={{
            transform: transformStyle,
            opacity: exitDir ? 0.15 : 1,
            transition: dragging
              ? 'none'
              : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.17s ease, border-color 0.2s ease',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onMouseLeave={handleMouseLeave}
        >
          <div className="event-card-accent-bar" />

          {dragX < -45 && (
            <div className="swipe-stamp left" style={{ opacity: Math.min(1, Math.abs(dragX) / 110) }}>
              ← {event.left.label}
            </div>
          )}
          {dragX > 45 && (
            <div className="swipe-stamp right" style={{ opacity: Math.min(1, Math.abs(dragX) / 110) }}>
              {event.right.label} →
            </div>
          )}

          <div className="card-meta">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`card-category ${cat.className}`}>
                <CatIcon size={13} />
                {cat.label}
              </span>
              <span className="card-sender">From: {event.sender}</span>
            </div>
            {event.tag && <span className="card-tag">{event.tag}</span>}
          </div>

          <div className="card-hero">
            <h2 className="card-title">{event.title}</h2>
            <div className="card-emblem" aria-hidden="true">
              <CatIcon size={24} />
            </div>
          </div>

          <p className="card-body">{event.body}</p>

          <div className="choices-row">
            <button
              type="button"
              className={`choice-btn${swipeSide === 'left' ? ' active-preview' : ''}`}
              onMouseEnter={() => {
                setHoveredSide('left');
                onPreview(event.left.effects);
                soundEngine.playHover();
              }}
              onMouseLeave={() => {
                setHoveredSide(null);
                onPreview(null);
              }}
              onClick={() => triggerChoice('left')}
            >
              <div className="choice-btn-top">
                <span className="choice-kbd">← / A</span>
                <span className={`stance-badge ${STANCE_TEXT[event.left.stance].cls}`}>
                  {STANCE_TEXT[event.left.stance].text}
                </span>
              </div>
              <span className="choice-label">{event.left.label}</span>
              {event.left.sublabel && <span className="choice-sublabel">{event.left.sublabel}</span>}
            </button>

            <button
              type="button"
              className={`choice-btn${swipeSide === 'right' ? ' active-preview' : ''}`}
              onMouseEnter={() => {
                setHoveredSide('right');
                onPreview(event.right.effects);
                soundEngine.playHover();
              }}
              onMouseLeave={() => {
                setHoveredSide(null);
                onPreview(null);
              }}
              onClick={() => triggerChoice('right')}
            >
              <div className="choice-btn-top">
                <span className={`stance-badge ${STANCE_TEXT[event.right.stance].cls}`}>
                  {STANCE_TEXT[event.right.stance].text}
                </span>
                <span className="choice-kbd">D / →</span>
              </div>
              <span className="choice-label">{event.right.label}</span>
              {event.right.sublabel && <span className="choice-sublabel">{event.right.sublabel}</span>}
            </button>
          </div>

          <div className="card-hint-line">
            <span>悬停选项时，顶部仪表会亮起受影响圆点</span>
            <span>支持按住卡片左右拖拽决策</span>
          </div>
        </div>
      </div>
    </div>
  );
};
