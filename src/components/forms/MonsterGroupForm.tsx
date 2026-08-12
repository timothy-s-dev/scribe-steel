import { useCallback, useState } from 'react';
import { X, Plus, Copy } from 'lucide-react';
import { getAllMonsterSummaries, loadMonsterByName, emptyMonster } from '@/data/bestiary';
import { uid } from '@/data/uid';
import { MonsterEditor } from '@/components/MonsterEditor';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/shadcn/dialog';
import { Button } from '@/components/shadcn/button';
import type { Monster, Feature } from '@/data/bestiary';
import type { MonsterGroupDocument } from '@/documents/monster-groups';

const smallInputClass = 'bg-surface-container-high text-on-surface text-sm font-body px-1.5 py-1 rounded-sm border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary';

function maliceCostDisplay(f: Feature): string {
  return f.cost ?? '';
}

function maliceDescriptionDisplay(f: Feature): string {
  return f.effects.map((e) => e.effect).filter(Boolean).join(' ');
}

function emptyMaliceFeature(): Feature {
  return {
    id: uid(),
    type: 'feature',
    feature_type: 'trait',
    name: '',
    cost: '3',
    effects: [{ effect: '' }],
  };
}

interface MonsterGroupFormProps {
  value: MonsterGroupDocument;
  onChange: (saved: MonsterGroupDocument) => void;
}

export function MonsterGroupForm({ value, onChange }: MonsterGroupFormProps) {
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);

  const setMalice = useCallback(
    (next: Feature[]) => onChange({ ...value, malice: next }),
    [value, onChange],
  );
  const setMonsters = useCallback(
    (next: Monster[]) => onChange({ ...value, monsters: next }),
    [value, onChange],
  );

  const addMalice = () => setMalice([...value.malice, emptyMaliceFeature()]);

  const updateMalice = (id: number, field: string, fieldValue: string) => {
    setMalice(
      value.malice.map((m) => {
        if (m.id !== id) return m;
        if (field === 'cost') return { ...m, cost: fieldValue };
        if (field === 'name') return { ...m, name: fieldValue };
        if (field === 'description') return { ...m, effects: [{ effect: fieldValue }] };
        return m;
      }),
    );
  };

  const removeMalice = (id: number) => setMalice(value.malice.filter((m) => m.id !== id));

  const addMonster = () => setMonsters([...value.monsters, emptyMonster()]);

  const updateMonster = (id: number, monster: Monster) => {
    setMonsters(value.monsters.map((m) => (m.id === id ? monster : m)));
  };

  const removeMonster = (id: number) => {
    setMonsters(value.monsters.filter((m) => m.id !== id));
  };

  const copyFromBestiary = useCallback(
    async (monsterName: string) => {
      const source = await loadMonsterByName(monsterName);
      if (!source) return;
      const copy = structuredClone(source);
      setMonsters([...value.monsters, copy]);
      setCopyDialogOpen(false);
    },
    [setMonsters, value.monsters],
  );

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-4 space-y-6 max-w-4xl">
        <section className="space-y-4 md:space-y-2">
          <h3 className="text-xs font-label font-bold tracking-wide uppercase text-on-surface-variant">
            Malice Features
          </h3>
          {value.malice.map((m) => (
            <div key={m.id} className="space-y-1 md:space-y-0 md:flex md:gap-1.5 md:items-start">
              <div className="flex gap-1.5 items-start">
                <input
                  className={`${smallInputClass} w-16 text-center`}
                  value={maliceCostDisplay(m)}
                  onChange={(e) => updateMalice(m.id, 'cost', e.target.value)}
                  title="Cost"
                  placeholder="3"
                />
                <input
                  className={`${smallInputClass} flex-1 md:w-28 md:flex-none`}
                  value={m.name}
                  onChange={(e) => updateMalice(m.id, 'name', e.target.value)}
                  placeholder="Name"
                />
                <button
                  onClick={() => removeMalice(m.id)}
                  className="md:hidden p-1 text-on-surface-variant/50 hover:text-tertiary transition-colors flex-shrink-0 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  aria-label="Remove malice feature"
                  title="Remove"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <input
                className={`${smallInputClass} w-full md:flex-1`}
                value={maliceDescriptionDisplay(m)}
                onChange={(e) => updateMalice(m.id, 'description', e.target.value)}
                placeholder="Description"
              />
              <button
                onClick={() => removeMalice(m.id)}
                className="hidden md:block p-1 text-on-surface-variant/50 hover:text-tertiary transition-colors flex-shrink-0 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                aria-label="Remove malice feature"
                title="Remove"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            onClick={addMalice}
            className="flex items-center gap-1 text-xs font-label text-primary hover:text-primary/80 transition-colors cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            Add Malice Feature
          </button>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-label font-bold tracking-wide uppercase text-on-surface-variant">
            Monsters
          </h3>
          {value.monsters.map((monster) => (
            <MonsterEditor
              key={monster.id}
              monster={monster}
              onChange={(m) => updateMonster(monster.id, m)}
              onRemove={() => removeMonster(monster.id)}
            />
          ))}
          <div className="flex gap-3">
            <button
              onClick={addMonster}
              className="flex items-center gap-1 text-xs font-label text-primary hover:text-primary/80 transition-colors cursor-pointer"
            >
              <Plus size={14} aria-hidden="true" />
              Add Monster
            </button>
            <button
              onClick={() => setCopyDialogOpen(true)}
              className="flex items-center gap-1 text-xs font-label text-primary hover:text-primary/80 transition-colors cursor-pointer"
            >
              <Copy size={14} aria-hidden="true" />
              Copy from Bestiary
            </button>
          </div>
        </section>
      </div>

      <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy from Bestiary</DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto space-y-1">
            {getAllMonsterSummaries().map((m) => (
              <button
                key={m.name}
                onClick={() => copyFromBestiary(m.name)}
                className="flex items-center gap-3 w-full px-3 py-2 rounded-sm hover:bg-surface-container-high transition-colors text-left cursor-pointer"
              >
                <span className="text-sm font-body font-semibold text-on-surface">
                  {m.name}
                </span>
                <span className="text-xs font-label text-on-surface-variant">
                  L{m.level} {m.roles.join(', ')} · EV {m.ev ?? '-'}
                </span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
