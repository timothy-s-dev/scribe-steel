import { uid } from './uid';
import type { Feature, Monster } from './bestiary.types';

export function emptyMonster(): Monster {
  return {
    id: uid(),
    name: '',
    level: 1,
    roles: [],
    ancestry: [],
    ev: 1,
    size: '1M',
    speed: 5,
    stamina: 10,
    stability: 0,
    free_strike: 1,
    might: 0,
    agility: 0,
    reason: 0,
    intuition: 0,
    presence: 0,
    features: [],
  };
}

// Assigns a stable client-side id to a Feature if it lacks one. Used to
// backfill bestiary data loaded from JSON (which has no id field) and
// legacy saved documents authored before the id was added.
export function normalizeFeature(f: Feature): Feature {
  return f.id ? f : { ...f, id: uid() };
}

export function normalizeMonster(m: Monster): Monster {
  const features = m.features.map(normalizeFeature);
  const sameFeatures = features.every((f, i) => f === m.features[i]);
  if (m.id && sameFeatures) return m;
  return { ...m, id: m.id || uid(), features };
}
