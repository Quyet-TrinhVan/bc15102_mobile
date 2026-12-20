/** Badge nghiệp vụ: mức độ dịch hại, trạng thái cảnh báo/xác minh/thiết bị — luôn có nhãn chữ (+ icon). */
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  ShieldCheck,
  Siren,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';

import {
  ALERT_STATUS_META,
  DEVICE_STATUS_META,
  RISK_META,
  VERIFICATION_META,
} from '@/constants/meta';
import type { AlertStatus, DeviceStatus, RiskLevel, VerificationStatus } from '@/types/api';

import { Badge } from './primitives';

const RISK_ICON: Record<RiskLevel, LucideIcon> = {
  NORMAL: ShieldCheck,
  WATCH: Eye,
  WARNING: TriangleAlert,
  CRITICAL: Siren,
};

export function SeverityBadge({ level, short }: { level: RiskLevel; short?: boolean }) {
  const m = RISK_META[level];
  return (
    <Badge
      label={short ? m.short : m.label}
      tone={m.tone}
      icon={RISK_ICON[level]}
      testID={`severity-${level}`}
    />
  );
}

export const riskIcon = (level: RiskLevel) => RISK_ICON[level];

const VERIFICATION_ICON: Record<VerificationStatus, LucideIcon> = {
  PENDING: Clock,
  VERIFIED: CircleCheck,
  ADJUSTED: CircleAlert,
  REJECTED: CircleX,
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const m = VERIFICATION_META[status];
  return (
    <Badge
      label={m.label}
      tone={m.tone}
      icon={VERIFICATION_ICON[status]}
      testID={`verification-${status}`}
    />
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const m = ALERT_STATUS_META[status];
  return <Badge label={m.label} tone={m.tone} testID={`alert-status-${status}`} />;
}

export function DeviceStatusBadge({ status }: { status: DeviceStatus }) {
  const m = DEVICE_STATUS_META[status];
  return <Badge label={m.label} tone={m.tone} />;
}
