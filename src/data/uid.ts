let _nextId = 1;

// Module-scoped counter used for stable React keys on nested editable
// items (features, malice, creatures, groups, ...). IDs only need to be
// unique within a single document, but a process-global counter is the
// simplest way to guarantee mint-time uniqueness across mounts.
export function uid(): number {
  return _nextId++;
}
