/**
 * Ánh xạ `link` của thông báo/hoạt động (đường dẫn Web App do backend tạo) sang route của Mobile App.
 * Ví dụ backend: /alerts/12 · /journals?id=5 · /stations/1?tab=detections. Không khớp → null.
 */
export function mapLinkToRoute(link: string | null | undefined): string | null {
  if (!link || !link.startsWith('/')) return null;
  const [rawPath = '', rawQuery = ''] = link.split('?');
  const path = rawPath.replace(/\/+$/, '') || '/';
  const query = new Map<string, string>();
  for (const part of rawQuery.split('&')) {
    const [k, v] = part.split('=');
    if (k) query.set(decodeURIComponent(k), decodeURIComponent(v ?? ''));
  }
  const id = (s: string | undefined) => (s && /^\d+$/.test(s) ? s : null);
  const segs = path.split('/').filter(Boolean);
  switch (segs[0]) {
    case undefined:
    case 'dashboard':
      return '/';
    case 'alerts':
      return id(segs[1]) ? `/alerts/${segs[1]}` : '/alerts';
    case 'journals': {
      const jid = id(segs[1]) ?? id(query.get('id'));
      return jid ? `/journals/${jid}` : '/journals';
    }
    case 'stations':
      return id(segs[1]) ? `/stations/${segs[1]}` : '/stations';
    case 'farms':
      return id(segs[1]) ? `/farms/${segs[1]}` : '/farms';
    case 'monitoring':
      return '/monitoring';
    case 'reports':
      return id(segs[1]) ? `/reports/${segs[1]}` : '/reports';
    case 'ai-detection':
      return '/detect';
    case 'detections':
      return id(segs[1]) ? `/detections/${segs[1]}` : '/detections';
    default:
      return null;
  }
}
