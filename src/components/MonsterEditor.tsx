import { useState } from 'react';
import { uid } from '@/data/uid';
import type { Monster, Feature, Effect } from '@/data/bestiary';
import { NumericInput, OptionalNumericInput } from '@/components/inputs/NumericInput';
import { ChevronDown, ChevronUp, ChevronRight, X, Plus, ArrowUp, ArrowDown } from 'lucide-react';

// ── Shared styles ────────────────────────────────────────────────────────────

const inputClass = 'bg-surface-container-high text-on-surface text-sm font-body px-2 py-1.5 rounded-sm border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary';
const labelClass = 'text-[10px] font-label text-on-surface-variant/70';

// ── Empty defaults ───────────────────────────────────────────────────────────

function emptyAbilityFeature(): Feature {
  return {
    id: uid(),
    type: 'feature',
    feature_type: 'ability',
    name: '',
    ability_type: '',
    usage: '',
    keywords: [],
    distance: '',
    target: '',
    effects: [
      { name: 'Effect', effect: '' },
    ],
  };
}

function emptyTraitFeature(): Feature {
  return {
    id: uid(),
    type: 'feature',
    feature_type: 'trait',
    name: '',
    effects: [{ effect: '' }],
  };
}

// ── Main component ───────────────────────────────────────────────────────────

interface MonsterEditorProps {
  monster: Monster;
  onChange: (monster: Monster) => void;
  onRemove: () => void;
}

export function MonsterEditor({ monster, onChange, onRemove }: MonsterEditorProps) {
  const [expanded, setExpanded] = useState(!monster.name);

  const update = <K extends keyof Monster>(field: K, value: Monster[K]) => {
    onChange({ ...monster, [field]: value });
  };

  const setFeatures = (features: Feature[]) => onChange({ ...monster, features });

  const updateFeature = (id: number, updater: (f: Feature) => Feature) => {
    setFeatures(monster.features.map((f) => (f.id === id ? updater(f) : f)));
  };

  const addAbility = () => setFeatures([...monster.features, emptyAbilityFeature()]);
  const addTrait = () => setFeatures([...monster.features, emptyTraitFeature()]);

  const removeFeature = (id: number) => {
    setFeatures(monster.features.filter((f) => f.id !== id));
  };

  const moveFeature = (id: number, direction: -1 | 1) => {
    const idx = monster.features.findIndex((f) => f.id === id);
    if (idx < 0) return;
    const target = idx + direction;
    if (target < 0 || target >= monster.features.length) return;
    const next = [...monster.features];
    [next[idx], next[target]] = [next[target], next[idx]];
    setFeatures(next);
  };

  // ── Collapsed summary row ──────────────────────────────────────────────────

  if (!expanded) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-sm bg-surface-container/50">
        <button
          onClick={() => setExpanded(true)}
          className="flex-1 flex items-center gap-3 text-left cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={`Expand ${monster.name || 'Unnamed Monster'}`}
        >
          <ChevronDown size={18} className="text-primary" aria-hidden="true" />
          <span className="text-sm font-body font-semibold text-on-surface">
            {monster.name || 'Unnamed Monster'}
          </span>
          <span className="text-xs font-label text-on-surface-variant">
            L{monster.level} {monster.roles.join(', ')} · EV {monster.ev ?? '-'}
          </span>
        </button>
        <button
          onClick={onRemove}
          className="p-1 text-on-surface-variant/50 hover:text-tertiary transition-colors flex-shrink-0 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label="Remove monster"
          title="Remove monster"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    );
  }

  // ── Expanded editor ────────────────────────────────────────────────────────

  return (
    <div className="rounded-sm bg-surface-container/50 p-4 space-y-4">
      {/* Collapse + remove header */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setExpanded(false)}
          className="p-0.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={`Collapse ${monster.name || 'New Monster'}`}
        >
          <ChevronUp size={18} aria-hidden="true" />
        </button>
        <span className="text-xs font-label font-bold tracking-wide uppercase text-on-surface-variant flex-1">
          {monster.name || 'New Monster'}
        </span>
        <button
          onClick={onRemove}
          className="p-1 text-on-surface-variant/50 hover:text-tertiary transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label="Remove monster"
          title="Remove monster"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Identity */}
      <Section label="Identity">
        <div className="grid grid-cols-[1fr_60px] md:grid-cols-[1fr_60px_1fr_60px] gap-2">
          <LabeledInput label="Name" value={monster.name} onChange={(v) => update('name', v)} />
          <LabeledNumericInput label="Level" value={monster.level} onChange={(n) => update('level', n)} min={1} />
          <LabeledInput label="Roles" value={monster.roles.join(', ')} onChange={(v) => update('roles', v.split(',').map((s) => s.trim()).filter(Boolean))} />
          <LabeledOptionalNumericInput label="EV" value={monster.ev} onChange={(n) => update('ev', n)} />
        </div>
        <LabeledInput label="Ancestry" value={monster.ancestry.join(', ')} onChange={(v) => update('ancestry', v.split(',').map((s) => s.trim()).filter(Boolean))} />
      </Section>

      {/* Combat Stats */}
      <Section label="Combat Stats">
        <div className="grid grid-cols-5 gap-2">
          <LabeledInput label="Size" value={monster.size} onChange={(v) => update('size', v)} />
          <LabeledNumericInput label="Speed" value={monster.speed} onChange={(n) => update('speed', n)} />
          <LabeledNumericInput label="Stamina" value={monster.stamina} onChange={(n) => update('stamina', n)} />
          <LabeledNumericInput label="Stability" value={monster.stability} onChange={(n) => update('stability', n)} />
          <LabeledNumericInput label="Free Strike" value={monster.free_strike} onChange={(n) => update('free_strike', n)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <LabeledInput label="Immunities" value={(monster.immunities ?? []).join(', ')} onChange={(v) => { const arr = v.split(',').map((s) => s.trim()).filter(Boolean); update('immunities', arr.length ? arr : undefined); }} placeholder="e.g., Fire 5" />
          <LabeledInput label="Weaknesses" value={(monster.weaknesses ?? []).join(', ')} onChange={(v) => { const arr = v.split(',').map((s) => s.trim()).filter(Boolean); update('weaknesses', arr.length ? arr : undefined); }} placeholder="e.g., Holy 3" />
          <LabeledInput label="Movement" value={monster.movement ?? ''} onChange={(v) => update('movement', v || undefined)} placeholder="e.g., Fly, Teleport" />
        </div>
      </Section>

      {/* Characteristics */}
      <Section label="Characteristics">
        <div className="grid grid-cols-5 gap-2">
          {(['might', 'agility', 'reason', 'intuition', 'presence'] as const).map((key) => (
            <LabeledNumericInput
              key={key}
              label={key.charAt(0).toUpperCase() + key.slice(1)}
              value={monster[key]}
              onChange={(n) => update(key, n)}
            />
          ))}
        </div>
      </Section>

      {/* Features (Abilities + Traits) */}
      <Section label="Features">
        {monster.features.map((feat, idx) => (
          <FeatureWrapper
            key={feat.id}
            feature={feat}
            isFirst={idx === 0}
            isLast={idx === monster.features.length - 1}
            onMoveUp={() => moveFeature(feat.id, -1)}
            onMoveDown={() => moveFeature(feat.id, 1)}
            onRemove={() => removeFeature(feat.id)}
          >
            {feat.feature_type === 'ability' ? (
              <AbilityFeatureEditor
                feature={feat}
                onChange={(updater) => updateFeature(feat.id, updater)}
              />
            ) : (
              <TraitFeatureEditor
                feature={feat}
                onChange={(updater) => updateFeature(feat.id, updater)}
              />
            )}
          </FeatureWrapper>
        ))}
        <div className="flex gap-3">
          <AddButton onClick={addAbility}>Add Ability</AddButton>
          <AddButton onClick={addTrait}>Add Trait</AddButton>
        </div>
      </Section>
    </div>
  );
}

// ── Feature wrapper (collapse, reorder, remove) ────────────────────────────

function FeatureWrapper({
  feature,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemove,
  children,
}: {
  feature: Feature;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(!!feature.name);
  const label = feature.name || (feature.feature_type === 'ability' ? 'Unnamed Ability' : 'Unnamed Trait');
  const tag = feature.feature_type === 'ability' ? 'Ability' : 'Trait';

  return (
    <div className="rounded-sm bg-surface-container-low border border-outline-variant/20">
      {/* Header */}
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-0.5 text-on-surface-variant/50 hover:text-on-surface-variant transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={collapsed ? `Expand ${label}` : `Collapse ${label}`}
        >
          {collapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </button>
        <span className="text-xs font-label font-bold text-on-surface truncate flex-1">
          {label}
        </span>
        <span className="text-[9px] font-label text-on-surface-variant/50 uppercase tracking-wide">
          {tag}
        </span>
        <button
          onClick={onMoveUp}
          disabled={isFirst}
          className="p-0.5 text-on-surface-variant/50 hover:text-primary transition-colors cursor-pointer rounded-sm disabled:opacity-30 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label="Move up"
          title="Move up"
        >
          <ArrowUp size={14} aria-hidden="true" />
        </button>
        <button
          onClick={onMoveDown}
          disabled={isLast}
          className="p-0.5 text-on-surface-variant/50 hover:text-primary transition-colors cursor-pointer rounded-sm disabled:opacity-30 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label="Move down"
          title="Move down"
        >
          <ArrowDown size={14} aria-hidden="true" />
        </button>
        <button
          onClick={onRemove}
          className="p-0.5 text-on-surface-variant/50 hover:text-tertiary transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={`Remove ${label}`}
          title="Remove"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="px-3 pb-3">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Ability Feature editor ──────────────────────────────────────────────────

function AbilityFeatureEditor({
  feature,
  onChange,
}: {
  feature: Feature;
  onChange: (updater: (f: Feature) => Feature) => void;
}) {
  const set = <K extends keyof Feature>(field: K, value: Feature[K]) =>
    onChange((f) => ({ ...f, [field]: value }));

  const updateEffect = (index: number, patch: Partial<Effect>) => {
    onChange((f) => ({
      ...f,
      effects: f.effects.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    }));
  };

  const removeEffect = (index: number) => {
    onChange((f) => ({
      ...f,
      effects: f.effects.filter((_, i) => i !== index),
    }));
  };

  const addEffect = () => {
    onChange((f) => ({
      ...f,
      effects: [...f.effects, { name: 'Effect', effect: '' }],
    }));
  };

  // Find power roll and named effects
  const prIndex = feature.effects.findIndex((e) => e.roll != null);
  const hasPowerRoll = prIndex >= 0;
  const namedEffects = feature.effects
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => e.roll == null);

  const addPowerRoll = () => {
    onChange((f) => ({
      ...f,
      effects: [{ roll: 0, tier1: '', tier2: '', tier3: '' }, ...f.effects],
    }));
  };

  const removePowerRoll = () => {
    onChange((f) => ({
      ...f,
      effects: f.effects.filter((e) => e.roll == null),
    }));
  };

  return (
    <div className="space-y-2">
      {/* Desktop: name, type, usage on one row; Mobile: stacked */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2">
        <LabeledInput label="Name" value={feature.name} onChange={(v) => set('name', v)} />
        <LabeledSelect label="Type" value={feature.ability_type ?? ''} onChange={(v) => set('ability_type', v || undefined)} options={ABILITY_TYPES} placeholder="(none)" />
        <LabeledSelect label="Usage" value={feature.usage ?? ''} onChange={(v) => set('usage', v || undefined)} options={ABILITY_USAGES} placeholder="(none)" />
      </div>

      {/* Desktop: keywords, distance, target on one row; Mobile: stacked */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2">
        <LabeledInput label="Keywords" value={(feature.keywords ?? []).join(', ')} onChange={(v) => set('keywords', v.split(',').map((s: string) => s.trim()).filter(Boolean))} />
        <LabeledInput label="Distance" value={feature.distance ?? ''} onChange={(v) => set('distance', v || undefined)} />
        <LabeledInput label="Target" value={feature.target ?? ''} onChange={(v) => set('target', v || undefined)} />
      </div>

      {/* Trigger (for triggered actions) */}
      {feature.trigger != null && (
        <LabeledInput label="Trigger" value={feature.trigger} onChange={(v) => set('trigger', v || undefined)} />
      )}

      {/* Power Roll */}
      {hasPowerRoll ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div className={labelClass}>Power Roll</div>
            <button
              onClick={removePowerRoll}
              className="text-[10px] font-label text-on-surface-variant/50 hover:text-tertiary transition-colors cursor-pointer"
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-[80px_1fr] gap-2">
            <div>
              <div className={labelClass}>Bonus</div>
              <NumericInput
                className={`${inputClass} w-full text-center`}
                value={feature.effects[prIndex].roll ?? 0}
                onChange={(n) => updateEffect(prIndex, { roll: n })}
              />
            </div>
            <div />
          </div>
          {(['tier1', 'tier2', 'tier3'] as const).map((tier, i) => (
            <div key={tier} className="grid grid-cols-[80px_1fr] gap-2">
              <span className={`${inputClass} text-center text-xs flex items-center justify-center`}>
                {i === 0 ? '≤11' : i === 1 ? '12-16' : '17+'}
              </span>
              <input className={inputClass} value={feature.effects[prIndex][tier] ?? ''} onChange={(e) => updateEffect(prIndex, { [tier]: e.target.value })} placeholder="Result" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Named effects */}
      {namedEffects.map(({ e, i }) => (
        <div key={i} className="space-y-1">
          <div className="flex gap-2 items-center">
            <input
              className={`${inputClass} w-24`}
              value={e.name ?? ''}
              onChange={(ev) => updateEffect(i, { name: ev.target.value })}
              placeholder="Label"
            />
            <input
              className={`${inputClass} w-16 text-center`}
              value={e.cost ?? ''}
              onChange={(ev) => updateEffect(i, { cost: ev.target.value || undefined })}
              placeholder="Cost"
            />
            <div className="flex-1" />
            <button
              onClick={() => removeEffect(i)}
              className="p-0.5 text-on-surface-variant/50 hover:text-tertiary transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              aria-label="Remove effect"
              title="Remove effect"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <textarea
            className={`${inputClass} w-full`}
            rows={2}
            value={e.effect ?? ''}
            onChange={(ev) => updateEffect(i, { effect: ev.target.value })}
            placeholder="Effect text"
          />
        </div>
      ))}

      {/* Add buttons */}
      <div className="flex gap-3">
        {!hasPowerRoll && (
          <AddButton onClick={addPowerRoll}>Add Power Roll</AddButton>
        )}
        <AddButton onClick={addEffect}>Add Effect</AddButton>
        {feature.trigger == null && (
          <AddButton onClick={() => set('trigger', '')}>Add Trigger</AddButton>
        )}
      </div>
    </div>
  );
}

// ── Trait Feature editor ────────────────────────────────────────────────────

function TraitFeatureEditor({
  feature,
  onChange,
}: {
  feature: Feature;
  onChange: (updater: (f: Feature) => Feature) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_2fr] gap-2">
      <LabeledInput
        label="Name"
        value={feature.name}
        onChange={(v) => onChange((f) => ({ ...f, name: v }))}
      />
      <LabeledInput
        label="Description"
        value={feature.effects[0]?.effect ?? ''}
        onChange={(v) =>
          onChange((f) => ({
            ...f,
            effects: [{ ...f.effects[0], effect: v }],
          }))
        }
      />
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h4 className="text-[10px] font-label font-bold tracking-wide uppercase text-on-surface-variant/70">
        {label}
      </h4>
      {children}
    </div>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      <input
        type="text"
        className={`${inputClass} w-full`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function LabeledNumericInput({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
}) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      <NumericInput className={`${inputClass} w-full`} value={value} onChange={onChange} min={min} />
    </div>
  );
}

function LabeledOptionalNumericInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
}) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      <OptionalNumericInput className={`${inputClass} w-full`} value={value} onChange={onChange} />
    </div>
  );
}

function LabeledSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      <select
        className={`${inputClass} w-full`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder ?? `Select ${label.toLowerCase()}`}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

const ABILITY_TYPES = [
  'Signature Ability',
  'Villain Action 1',
  'Villain Action 2',
  'Villain Action 3',
];

const ABILITY_USAGES = [
  'Main action',
  'Maneuver',
  'Triggered action',
  'Free maneuver',
  'Free triggered action',
];

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 text-xs font-label text-primary hover:text-primary/80 transition-colors cursor-pointer"
    >
      <Plus size={14} aria-hidden="true" />
      {children}
    </button>
  );
}
