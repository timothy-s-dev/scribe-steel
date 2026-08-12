import { Users } from 'lucide-react';
import { MonsterGroupForm } from '@/components/forms/MonsterGroupForm';
import { normalizeFeature, normalizeMonster } from '@/data/bestiary.helpers';
import type { DocumentMetaFields } from '@/data/types';
import type { Feature, Monster } from '@/data/bestiary';
import type { DocumentMetadata } from './types';

export interface MonsterGroupDocument extends DocumentMetaFields {
  malice: Feature[];
  monsters: Monster[];
}

export const monsterGroupsMetadata: DocumentMetadata<MonsterGroupDocument> = {
  category: 'monsters',
  noun: 'monster group',
  icon: Users,
  FormComponent: MonsterGroupForm,
  createDefault: (name) => ({
    version: 2,
    name,
    malice: [],
    monsters: [],
  }),
  normalize: (data) => ({
    ...data,
    malice: data.malice.map(normalizeFeature),
    monsters: data.monsters.map(normalizeMonster),
  }),
  indexFields: (data) => ({
    hasMalice: data.malice.length > 0,
    monsters: data.monsters.map((m) => ({
      name: m.name,
      level: m.level,
      roles: m.roles,
      ev: m.ev,
    })),
  }),
};
