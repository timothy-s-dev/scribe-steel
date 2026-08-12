import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ConflictDialog } from '@/components/ConflictDialog';
import { DocumentPreview } from '@/components/preview';
import { useDocument } from '@/hooks/queries/useDocument';
import { useIndex } from '@/hooks/queries/useIndex';
import { useAutoSave, type SaveStatus } from '@/hooks/useAutoSave';
import { usePageTitle } from '@/hooks/usePageTitle';
import { errorLabel, listTitle, notFoundLabel, pageTitle } from '@/documents/titles';
import type { DocumentMetadata } from '@/documents';
import type { Category, DocumentMetaFields } from '@/data/types';

function saveStatusLabel(status: SaveStatus): string {
  switch (status) {
    case 'saving':
      return 'Saving...';
    case 'saved':
      return 'Saved';
    case 'error':
      return 'Save failed';
    default:
      return '';
  }
}

type MobileTab = 'edit' | 'preview';

interface EditorPageProps<T extends DocumentMetaFields & { name: string }> {
  type: DocumentMetadata<T>;
  forceDemo?: boolean;
  hideBackButton?: boolean;
}

// Outer orchestrator: handles routing, loading state, and error state.
// The actual edit UI lives in <DocumentEditor>, which only mounts once
// we have a known-good initial value (from createDefault for demo, or
// from the loaded remote document). That way `useState(initial)` inside
// the editor picks up the right starting value with no effect-based
// mirror and no remount dance.
export function EditorPage<T extends DocumentMetaFields & { name: string }>({
  type,
  forceDemo = false,
  hideBackButton = false,
}: EditorPageProps<T>) {
  usePageTitle(pageTitle(type));
  const navigate = useNavigate();
  const { fileId } = useParams<{ fileId: string }>();
  const isDemo = forceDemo || fileId === 'demo';
  const { data: remote, isLoading: loading, error: loadError } = useDocument<T>(
    type.category,
    isDemo ? undefined : fileId,
    { enabled: !isDemo },
  );

  const { data: indexData } = useIndex(type.category, { enabled: !isDemo });

  const error = loadError
    ? errorLabel(type)
    : !isDemo && !remote && !loading
      ? notFoundLabel(type)
      : null;

  const indexName = !isDemo
    ? indexData?.items.find((i) => i.fileId === fileId)?.name
    : undefined;

  const handleNavigateBack = useCallback(
    () => navigate('..', { relative: 'path' }),
    [navigate],
  );

  const header = <PageHeader icon={type.icon} title={type.sectionTitle ?? listTitle(type)} />;

  if (error) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        {header}
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-sm font-body text-tertiary">{error}</p>
          {!hideBackButton && (
            <button
              onClick={handleNavigateBack}
              className="text-sm font-label text-primary hover:text-primary/80 cursor-pointer"
            >
              Back to list
            </button>
          )}
        </div>
      </div>
    );
  }

  // Until the remote doc arrives (in edit mode) we show a spinner stripe
  // rather than mounting the editor with placeholder data and masking it.
  if (!isDemo && !remote) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        {header}
        <div className="flex-1 flex items-center justify-center">
          <span className="text-sm font-label text-on-surface-variant/50">Loading...</span>
        </div>
      </div>
    );
  }

  const initial: T = isDemo
    ? type.createDefault('')
    : (type.normalize ? type.normalize(remote!.data) : remote!.data);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {header}
      <DocumentEditor
        type={type}
        fileId={fileId ?? null}
        isDemo={isDemo}
        hideBackButton={hideBackButton}
        initial={initial}
        initialDocName={indexName}
        onNavigateBack={handleNavigateBack}
      />
    </div>
  );
}

interface DocumentEditorProps<T extends DocumentMetaFields & { name: string }> {
  type: DocumentMetadata<T>;
  fileId: string | null;
  isDemo: boolean;
  hideBackButton: boolean;
  initial: T;
  initialDocName: string | undefined;
  onNavigateBack: () => void;
}

// Inner component: owns the working copy and save orchestration. Mounts
// once the document is known; receives a fully-initialized `initial`
// value that seeds useState. Forms are fully controlled — they read
// `value` from our state and call `onChange` on every edit — so there's
// no dedupe hook, no mirror effect, and no remount dance on conflict.
function DocumentEditor<T extends DocumentMetaFields & { name: string }>({
  type,
  fileId,
  isDemo,
  hideBackButton,
  initial,
  initialDocName,
  onNavigateBack,
}: DocumentEditorProps<T>) {
  const queryClient = useQueryClient();
  const [workingCopy, setWorkingCopy] = useState<T>(initial);
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');

  const docName = isDemo
    ? (workingCopy.name || 'Demo')
    : (workingCopy.name || initialDocName || '');

  // Memoize the two callbacks passed to useAutoSave — the hook lists them
  // in its internal effect deps, so churning identities would rebuild the
  // save pipeline on every render.
  const deriveIndexFields = useCallback(
    (data: T): Record<string, unknown> => type.indexFields?.(data) ?? {},
    [type],
  );
  const getUpdatedAt = useCallback((d: T) => d.updatedAt, []);

  const autoSave = useAutoSave<T>({
    category: type.category,
    name: docName,
    fileId: isDemo ? null : fileId,
    deriveIndexFields,
    getUpdatedAt,
  });

  const handleChange = useCallback((next: T) => {
    setWorkingCopy(next);
    if (isDemo || autoSave.conflict) return;
    autoSave.triggerSave(next);
  }, [isDemo, autoSave]);

  const handleUseRemote = () => {
    if (!autoSave.conflict) return;
    const { remoteData, remoteVersion } = autoSave.conflict;
    const normalized = type.normalize
      ? type.normalize(remoteData as T)
      : (remoteData as T);
    setWorkingCopy(normalized);
    if (fileId !== null) {
      queryClient.setQueryData(
        [type.category as Category, 'document', fileId],
        { data: remoteData, version: remoteVersion },
      );
    }
    autoSave.clearConflict();
  };

  const handleKeepLocal = () => {
    if (!autoSave.conflict) return;
    const { remoteVersion } = autoSave.conflict;
    if (fileId !== null) {
      queryClient.setQueryData<{ data: T; version: number }>(
        [type.category as Category, 'document', fileId],
        (prev) => (prev ? { ...prev, version: remoteVersion } : prev),
      );
    }
    autoSave.clearConflict();
    autoSave.triggerSave(workingCopy);
  };

  const hasPreview = !!type.buildSource;

  const formPanel = useMemo(
    () => <type.FormComponent value={workingCopy} onChange={handleChange} />,
    [type, workingCopy, handleChange],
  );

  const previewPanel = hasPreview ? (
    <DocumentPreview document={{ metadata: type, data: workingCopy, fileId: fileId ?? '' }} />
  ) : null;

  const editorBody = hasPreview ? (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="md:hidden flex bg-surface-container flex-shrink-0 border-b border-outline-variant/20">
        <TabButton active={mobileTab === 'edit'} onClick={() => setMobileTab('edit')}>Edit</TabButton>
        <TabButton active={mobileTab === 'preview'} onClick={() => setMobileTab('preview')}>Preview</TabButton>
      </div>
      <div className="hidden md:flex flex-1 min-h-0 overflow-hidden">
        {formPanel}
        {previewPanel}
      </div>
      <div className="md:hidden flex-1 min-h-0 overflow-hidden flex flex-col">
        {mobileTab === 'edit' ? formPanel : previewPanel}
      </div>
    </div>
  ) : (
    formPanel
  );

  const statusText = !isDemo ? saveStatusLabel(autoSave.saveStatus) : '';

  return (
    <>
      <div className="relative z-10 flex items-center gap-3 px-4 py-2 bg-surface-container flex-shrink-0 border-b border-outline-variant/20">
        {!hideBackButton && (
          <button
            onClick={onNavigateBack}
            className="p-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            aria-label="Back to list"
            title="Back to list"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        )}
        <div className="text-sm font-semibold font-body text-on-surface truncate flex-1 min-w-0">
          {docName || pageTitle(type)}
        </div>
        {statusText && (
          <span className="text-xs font-label text-on-surface-variant/50">
            {statusText}
          </span>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">{editorBody}</div>
      {!isDemo && (
        <ConflictDialog
          open={!!autoSave.conflict}
          localUpdatedAt={autoSave.conflict?.localUpdatedAt}
          remoteUpdatedAt={autoSave.conflict?.remoteUpdatedAt}
          onUseRemote={handleUseRemote}
          onKeepLocal={handleKeepLocal}
        />
      )}
    </>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 text-xs font-label font-bold tracking-wide text-center transition-colors ${
        active ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant'
      }`}
    >
      {children}
    </button>
  );
}
