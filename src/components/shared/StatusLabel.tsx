import React from 'react';
import type { ECarfaStatus, QcSeverity } from '../../types/neurotrace';

export function getECarfaStatusStyles(status: ECarfaStatus): {
  text: string;
  glyph: string;
  barColor: string;
  subtleBg: string;
} {
  switch (status) {
    case 'Supported':
      return {
        text: 'text-[#2B5A4C]',
        glyph: '◆',
        barColor: '#356657',
        subtleBg: 'bg-[#DCE5D9]/60',
      };
    case 'Caution':
      return {
        text: 'text-[#9A6F22]',
        glyph: '▲',
        barColor: '#D5AD67',
        subtleBg: 'bg-[#D5AD67]/18',
      };
    case 'Insufficient evidence':
      return {
        text: 'text-[#B4442E]',
        glyph: '◇',
        barColor: '#D55C43',
        subtleBg: 'bg-[#D55C43]/12',
      };
    case 'Not assessed':
    default:
      return {
        text: 'text-[#5A6762]',
        glyph: '—',
        barColor: '#A9A59B',
        subtleBg: 'bg-[#E9E5DB]/80',
      };
  }
}

export const ECarfaStatusText: React.FC<{
  status: ECarfaStatus;
  inverted?: boolean;
  className?: string;
}> = ({ status, inverted = false, className = '' }) => {
  const styles = getECarfaStatusStyles(status);
  const invertedColor =
    status === 'Supported'
      ? 'text-[#A8D5C2]'
      : status === 'Caution'
        ? 'text-[#E7C682]'
        : status === 'Insufficient evidence'
          ? 'text-[#F0927D]'
          : 'text-[#B5C0BA]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[12px] font-medium whitespace-nowrap ${
        inverted ? invertedColor : styles.text
      } ${className}`}
    >
      <span aria-hidden="true" className="text-[10px]">
        {styles.glyph}
      </span>
      <span>{status}</span>
    </span>
  );
};

export const QcSeverityText: React.FC<{
  severity: QcSeverity;
  className?: string;
}> = ({ severity, className = '' }) => {
  const map: Record<QcSeverity, { color: string; glyph: string }> = {
    Information: { color: 'text-[#356657]', glyph: '◆' },
    Caution: { color: 'text-[#9A6F22]', glyph: '▲' },
    Critical: { color: 'text-[#B4442E]', glyph: '✕' },
    'Not assessed': { color: 'text-[#5A6762]', glyph: '—' },
  };
  const item = map[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[12px] font-medium whitespace-nowrap ${item.color} ${className}`}
    >
      <span aria-hidden="true" className="text-[10px]">
        {item.glyph}
      </span>
      <span>{severity}</span>
    </span>
  );
};
