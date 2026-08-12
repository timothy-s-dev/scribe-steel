import { Swords } from 'lucide-react';
import encounterTyp from '@/typst/templates/encounter.typ?raw';
import { EncounterForm } from '@/components/forms/EncounterForm';
import { jsonBackedBuildSource } from '@/typst/preamble';
import { uid } from '@/data/uid';
import type { DocumentMetaFields } from '@/data/types';
import type { DocumentMetadata } from './types';

const IMPORT_PATH = '/templates/encounter.typ';

export interface EncounterDocument extends DocumentMetaFields {
  title: string;
  objective: string;
  victory: string;
  failure: string;
  malice: { id: number; cost: number; name: string; description: string }[];
  groups: {
    id: number;
    label: string;
    creatures: {
      id: number;
      name: string;
      stamina: string;
      stability: number;
      speed: number;
      freeStrike: string;
      distance: string;
      notes: string;
      count?: number;
    }[];
  }[];
  content: string;
}

export const encountersMetadata: DocumentMetadata<EncounterDocument> = {
  category: 'encounters',
  noun: 'encounter sheet',
  icon: Swords,
  demoEnabled: true,
  FormComponent: EncounterForm,
  createDefault: (name) => ({
    version: 1,
    name,
    title: name,
    objective: '',
    victory: '',
    failure: '',
    malice: [],
    groups: [],
    content: '',
  }),
  normalize: (data) => ({
    ...data,
    malice: data.malice.map((m) => (m.id ? m : { ...m, id: uid() })),
    groups: data.groups.map((g) => ({
      ...(g.id ? g : { ...g, id: uid() }),
      creatures: g.creatures.map((c) => (c.id ? c : { ...c, id: uid() })),
    })),
  }),
  buildSource: jsonBackedBuildSource<EncounterDocument>({
    importPath: IMPORT_PATH,
    functionName: 'encounter-sheet',
    templateFiles: [{ path: IMPORT_PATH, content: encounterTyp }],
  }),
};
