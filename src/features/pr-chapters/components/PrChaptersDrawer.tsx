import { useCallback, useEffect, useMemo, useState } from 'react';
import { DrawerShell } from '../../../components/DrawerShell';
import { StatusBanner } from '../../../components/StatusBanner';
import { getUiStrings } from '../../../config/i18n';
import { DRAWER_WIDTH } from '../../../content/styles';
import { useAdoPrContext } from '../../../hooks/useAdoPrContext';
import { useFileExplanations } from '../../../hooks/useFileExplanations';
import { useLanguage } from '../../../hooks/useLanguage';
import { usePrChapters } from '../../../hooks/usePrChapters';
import { useReadProgress } from '../../../hooks/useReadProgress';
import type { ChangeKind, DrawerTab, PrChapter, PrFileChange } from '../../../types/pr-chapters';
import type { ConceptItem } from '../../learn-more/types/learn-more';
import { collectVisiblePageText } from '../../learn-more/utils/concepts-extractor';
import { detectDomBranchHint, extractPageRepoContext } from '../../learn-more/utils/repo-context';
import { navigateToAdoFile } from '../utils/ado-navigator';
import { navigateToBitbucketFile } from '../utils/bitbucket-navigator';
import { buildConceptsCacheKey, CONCEPTS_CACHE_PREFIX } from '../utils/cache-key';
import { setBoundedStorageItem } from '../utils/storage-cache';
import { navigateToGitHubFile } from '../utils/github-navigator';
import { navigateToGitLabFile } from '../utils/gitlab-navigator';
import { jumpToSymbolInDiff } from '../utils/symbol-navigator';
import { ChapterCard } from './ChapterCard';
import { DrawerConceptList } from './DrawerConceptList';
import { DrawerHeader } from './DrawerHeader';
import { IterationSwitch } from './IterationSwitch';

export const OPEN_LEARN_MORE_EVENT = 'mpr:open-learn-more';

export function PrChaptersDrawer() {
  const ctx = useAdoPrContext();
  const language = useLanguage();
  const strings = getUiStrings(language);
  const [open, setOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<DrawerTab>('full');
  const state = usePrChapters(ctx);
  const { readSet, toggleRead } = useReadProgress(ctx, state.latestIterationId);
  const { entries: explainEntries, toggleExplainFile } = useFileExplanations(
    ctx,
    state.latestIterationId,
    language,
  );

  const [concepts, setConcepts] = useState<ConceptItem[]>([]);
  const [conceptsLoading, setConceptsLoading] = useState(false);
  const [conceptsError, setConceptsError] = useState<string | null>(null);
  const [conceptsPrKey, setConceptsPrKey] = useState<string | null>(null);

  useEffect(() => {
    // Shift host page shell so the fixed left drawer never overlaps PR content.
    const appShell =
      ctx?.provider === 'ado'
        ? document.querySelector<HTMLElement>('body > div.full-size')
        : ctx
          ? document.body
          : null;
    if (!appShell) return;

    if (ctx && open) {
      if (ctx.provider !== 'ado') {
        appShell.style.paddingLeft = `${DRAWER_WIDTH}px`;
      } else {
        appShell.style.marginLeft = `${DRAWER_WIDTH}px`;
        appShell.style.width = `calc(100% - ${DRAWER_WIDTH}px)`;
      }
    } else {
      appShell.style.marginLeft = '';
      appShell.style.width = '';
      appShell.style.paddingLeft = '';
    }
    return () => {
      appShell.style.marginLeft = '';
      appShell.style.width = '';
      appShell.style.paddingLeft = '';
    };
  }, [ctx, open]);

  // Reset concepts & tab when navigating to a different PR or switching language
  useEffect(() => {
    setActiveTab('full');
    setConcepts([]);
    setConceptsError(null);
    setConceptsPrKey(null);
  }, [ctx?.prBaseUrl]);

  useEffect(() => {
    setConcepts([]);
    setConceptsError(null);
    setConceptsPrKey(null);
  }, [language, state.latestIterationId]);

  const buildPrConceptSourceText = useCallback(() => {
    const fileLines = state.changes
      .map((c) => `${c.path}\n${c.keyLines.join('\n')}`)
      .join('\n\n');
    const pageText = collectVisiblePageText(document, 6000);
    return [document.title, fileLines, pageText].filter(Boolean).join('\n\n');
  }, [state.changes]);

  const conceptsCacheKey =
    ctx && state.latestIterationId
      ? buildConceptsCacheKey(ctx, state.latestIterationId, language)
      : null;

  const loadConcepts = useCallback(
    async (bypassCache = false) => {
      if (!ctx) return;
      setConceptsLoading(true);
      setConceptsError(null);
      try {
        if (!bypassCache && conceptsCacheKey) {
          const stored = await chrome.storage.local.get(conceptsCacheKey);
          const cached = stored[conceptsCacheKey] as
            | { concepts?: ConceptItem[] }
            | undefined;
          if (cached && Array.isArray(cached.concepts)) {
            setConcepts(cached.concepts);
            setConceptsPrKey(conceptsCacheKey);
            return;
          }
        }

        const domBranch = detectDomBranchHint(document);
        const repoCtx = extractPageRepoContext(window.location.href, document.title, domBranch);
        const pageText = buildPrConceptSourceText();
        const response = (await chrome.runtime.sendMessage({
          type: 'EXTRACT_CONCEPTS',
          payload: {
            pageText,
            repoUrl: repoCtx.repoUrl,
            branch: repoCtx.branch,
            pageUrl: repoCtx.pageUrl,
            pageTitle: repoCtx.pageTitle,
          },
        })) as { ok?: boolean; concepts?: ConceptItem[]; error?: string };

        if (!response?.ok || !Array.isArray(response.concepts)) {
          throw new Error(response?.error ?? 'Failed to extract concepts.');
        }

        if (conceptsCacheKey) {
          await setBoundedStorageItem(
            conceptsCacheKey,
            {
              concepts: response.concepts,
              generatedAt: Date.now(),
            },
            CONCEPTS_CACHE_PREFIX,
            25,
          );
        }
        setConcepts(response.concepts);
        setConceptsPrKey(conceptsCacheKey ?? ctx.prBaseUrl);
      } catch (err) {
        setConceptsError(err instanceof Error ? err.message : String(err));
      } finally {
        setConceptsLoading(false);
      }
    },
    [ctx, conceptsCacheKey, buildPrConceptSourceText],
  );

  const handleTabChange = (tab: DrawerTab) => {
    setActiveTab(tab);
    if (tab === 'full' || tab === 'incremental') {
      state.setCompareMode(tab);
    } else if (
      tab === 'concepts' &&
      ctx &&
      conceptsPrKey !== (conceptsCacheKey ?? ctx.prBaseUrl) &&
      !conceptsLoading
    ) {
      void loadConcepts(false);
    }
  };

  const changeKindByPath = useMemo(() => {
    const map = new Map<string, ChangeKind>();
    for (const c of state.changes) map.set(c.path, c.changeType);
    return map;
  }, [state.changes]);

  const changeByPath = useMemo(() => {
    const map = new Map<string, PrFileChange>();
    for (const c of state.changes) map.set(c.path, c);
    return map;
  }, [state.changes]);

  if (!ctx) return null;

  const uniqueFiles = state.changes.map((c) => c.path);
  const readCount = uniqueFiles.filter((p) => readSet.has(p)).length;

  const handleOpenFile = (filePath: string) => {
    if (ctx.provider === 'github') {
      void navigateToGitHubFile(ctx, filePath);
      return;
    }
    if (ctx.provider === 'gitlab') {
      navigateToGitLabFile(ctx, filePath);
      return;
    }
    if (ctx.provider === 'bitbucket') {
      navigateToBitbucketFile(ctx, filePath);
      return;
    }
    if (!state.latestIterationId) return;
    void navigateToAdoFile(ctx, filePath, {
      compareMode: state.compareMode,
      iterationId: state.latestIterationId,
      baseIterationId: state.baseIterationId,
    });
  };

  const handleToggleExplainFile = (filePath: string, chapter: PrChapter) => {
    const change = changeByPath.get(filePath) ?? {
      path: filePath,
      changeType: 'edit' as ChangeKind,
      keyLines: [],
    };
    void toggleExplainFile(change, chapter);
  };

  const handleJumpToSymbol = async (filePath: string | undefined, symbol: string) => {
    if (filePath) {
      if (ctx.provider === 'github') {
        await navigateToGitHubFile(ctx, filePath);
      } else if (ctx.provider === 'gitlab') {
        navigateToGitLabFile(ctx, filePath);
      } else if (ctx.provider === 'bitbucket') {
        navigateToBitbucketFile(ctx, filePath);
      } else if (state.latestIterationId) {
        await navigateToAdoFile(ctx, filePath, {
          compareMode: state.compareMode,
          iterationId: state.latestIterationId,
          baseIterationId: state.baseIterationId,
          skipScrollToFirstChange: true,
        });
      }
    }
    await jumpToSymbolInDiff(symbol, filePath);
  };

  return (
    <DrawerShell open={open} onToggle={() => setOpen((v) => !v)} toggleLabel={strings.drawerToggle}>
      <DrawerHeader
        prId={ctx.prId}
        iterationId={state.latestIterationId}
        readCount={readCount}
        totalCount={uniqueFiles.length}
        fromCache={state.fromCache}
        loading={state.loading}
        strings={strings}
        onRefresh={() => {
          if (activeTab === 'concepts') {
            void loadConcepts(true);
          } else {
            state.refresh();
          }
        }}
        onOpenSettings={() => {
          void chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' });
        }}
        onCollapse={() => setOpen(false)}
      />
      <IterationSwitch
        activeTab={activeTab}
        provider={ctx.provider}
        canCompareIncremental={state.canCompareIncremental}
        baseIterationId={state.baseIterationId}
        latestIterationId={state.latestIterationId}
        conceptCount={concepts.length}
        strings={strings}
        onChange={handleTabChange}
      />
      <div className="mpr-content">
        {activeTab === 'concepts' ? (
          <DrawerConceptList
            concepts={concepts}
            loading={conceptsLoading}
            error={conceptsError}
            strings={strings}
            onJumpToSymbol={(symbol) => void handleJumpToSymbol(undefined, symbol)}
          />
        ) : (
          <>
            {state.loading && <StatusBanner tone="info" message={strings.loadingChapters} />}
            {state.error && <StatusBanner tone="error" message={state.error} />}
            {!state.loading && !state.error && state.chapters.length === 0 && (
              <StatusBanner tone="empty" message={strings.emptyChanges} />
            )}
            {!state.loading &&
              !state.error &&
              state.chapters.map((chapter) => (
                <ChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  changeKindByPath={changeKindByPath}
                  readSet={readSet}
                  explainEntries={explainEntries}
                  strings={strings}
                  onToggleRead={toggleRead}
                  onOpenFile={handleOpenFile}
                  onToggleExplainFile={handleToggleExplainFile}
                  onJumpToSymbol={(p, symbol) => void handleJumpToSymbol(p, symbol)}
                />
              ))}
          </>
        )}
      </div>
    </DrawerShell>
  );
}
