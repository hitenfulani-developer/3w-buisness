const GRADIENTS = [
  ['#f59e0b', '#ef4444'],
  ['#3b82f6', '#8b5cf6'],
  ['#10b981', '#0ea5e9'],
  ['#ec4899', '#f97316'],
  ['#6366f1', '#06b6d4'],
  ['#f43f5e', '#a855f7'],
  ['#14b8a6', '#84cc16'],
];

/** Stable gradient per username, so each user keeps the same avatar colour. */
export const avatarGradient = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  const [a, b] = GRADIENTS[Math.abs(hash) % GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
};

export const initials = (name = '?') =>
  name
    .split(/[\s._]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';
