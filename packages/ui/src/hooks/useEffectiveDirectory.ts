import { useMemo } from 'react';
import { useChatSessionSelection } from '@/components/chat/chatColumnSession';
import { useSessionUIStore, type NewSessionDraftState } from '@/sync/session-ui-store';
import { useSessionWorktreeStore } from '@/sync/session-worktree-store';
import { getAttachedSessionDirectory } from '@/sync/session-worktree-contract';
import type { SessionWorktreeAttachment } from '@/stores/types/sessionTypes';
import { useSessionDirectory } from '@/sync/sync-context';
import { getAllSyncSessionMap } from '@/sync/sync-refs';
import { useDirectoryStore } from '@/stores/useDirectoryStore';
import { resolveGlobalSessionDirectory, useGlobalSessionsStore } from '@/stores/useGlobalSessionsStore';
import { getChatsRoot } from '@/lib/chatDirectories';
import { useChatsRoot } from '@/hooks/useChatsRoot';
import { useContextWindowStore } from '@/lib/contextWindow/store';

type EffectiveDirectoryInputs = {
    currentSessionId: string | null;
    newSessionDraft: NewSessionDraftState;
    currentSessionDirectory: string | undefined;
    globalSessionDirectory: string | null | undefined;
    worktreeAttachment: SessionWorktreeAttachment | undefined;
    worktreePath: string | undefined;
    fallbackDirectory: string | null | undefined;
    chatsRoot: string | null;
};

export const pickEffectiveDirectory = ({
    currentSessionId,
    newSessionDraft,
    currentSessionDirectory,
    globalSessionDirectory,
    worktreeAttachment,
    worktreePath,
    fallbackDirectory,
    chatsRoot,
}: EffectiveDirectoryInputs): string | undefined => {
    if (currentSessionId) {
        if (currentSessionDirectory) {
            return currentSessionDirectory;
        }
        if (globalSessionDirectory) {
            return globalSessionDirectory;
        }
        const attachmentDirectory = getAttachedSessionDirectory(worktreeAttachment);
        if (attachmentDirectory) {
            return attachmentDirectory;
        }
        if (worktreePath) {
            return worktreePath;
        }
    }

    if (newSessionDraft?.open && (newSessionDraft.bootstrapPendingDirectory || newSessionDraft.directoryOverride)) {
        return (newSessionDraft.bootstrapPendingDirectory || newSessionDraft.directoryOverride) ?? undefined;
    }

    if (newSessionDraft?.open && newSessionDraft.target === 'chat') {
        return newSessionDraft.preparedChatDirectory ?? chatsRoot ?? undefined;
    }

    return fallbackDirectory ?? undefined;
};

const useDirectoryOfSelection = (
    currentSessionId: string | null,
    selectedDirectory: string | null | undefined,
    followWindow = true,
): string | undefined => {
    const followedDirectory = useContextWindowStore((s) => (followWindow ? s.followedDirectory : null));
    const newSessionDraft = useSessionUIStore((s) => s.newSessionDraft);
    const currentSessionDirectory = useSessionDirectory(currentSessionId);
    const globalSessionDirectory = useGlobalSessionsStore((state) => {
        if (!currentSessionId) return null;
        const record = state.entityById.get(currentSessionId);
        return record ? resolveGlobalSessionDirectory(record) : null;
    });
    const worktreeAttachment = useSessionWorktreeStore((s) => currentSessionId ? s.getAttachment(currentSessionId) : undefined);
    const worktreePath = useSessionUIStore((s) => currentSessionId ? s.worktreeMetadata.get(currentSessionId)?.path : undefined);
    const fallbackDirectory = useDirectoryStore((s) => s.currentDirectory);
    const chatsRoot = useChatsRoot();

    if (followedDirectory) return followedDirectory;
    return pickEffectiveDirectory({
        currentSessionId,
        newSessionDraft,
        currentSessionDirectory,
        globalSessionDirectory,
        worktreeAttachment,
        worktreePath,
        fallbackDirectory: currentSessionId ? selectedDirectory ?? fallbackDirectory : fallbackDirectory,
        chatsRoot,
    });
};

export const useEffectiveDirectory = (): string | undefined => {
    const { sessionId, directory } = useChatSessionSelection();
    return useDirectoryOfSelection(sessionId, directory);
};

export const useChatColumnPlace = (): { sessionId: string | null; directory: string | null } => {
    const { sessionId, directory } = useChatSessionSelection();
    const resolved = useDirectoryOfSelection(sessionId, directory, false);
    return useMemo(() => ({
        sessionId,
        directory: directory ?? resolved ?? null,
    }), [directory, resolved, sessionId]);
};

export const useChatColumnDirectory = (): string | undefined => useChatColumnPlace().directory ?? undefined;

export const useVisibleDirectory = (): string | undefined => {
    const sessionId = useSessionUIStore((s) => s.currentSessionId);
    const directory = useSessionUIStore((s) => s.currentSessionDirectory);
    return useDirectoryOfSelection(sessionId, directory);
};

export const resolveEffectiveDirectory = (): string | undefined => {
    const followedDirectory = useContextWindowStore.getState().followedDirectory;
    if (followedDirectory) return followedDirectory;
    const sessionUI = useSessionUIStore.getState();
    const currentSessionId = sessionUI.currentSessionId;
    const directoryState = useDirectoryStore.getState();

    const globalRecord = currentSessionId
        ? useGlobalSessionsStore.getState().entityById.get(currentSessionId)
        : undefined;
    return pickEffectiveDirectory({
        currentSessionId,
        newSessionDraft: sessionUI.newSessionDraft,
        currentSessionDirectory: currentSessionId
            ? getAllSyncSessionMap().get(currentSessionId)?.directory
            : undefined,
        globalSessionDirectory: globalRecord ? resolveGlobalSessionDirectory(globalRecord) : null,
        worktreeAttachment: currentSessionId
            ? useSessionWorktreeStore.getState().getAttachment(currentSessionId)
            : undefined,
        worktreePath: currentSessionId ? sessionUI.worktreeMetadata.get(currentSessionId)?.path : undefined,
        fallbackDirectory: currentSessionId
            ? sessionUI.currentSessionDirectory ?? directoryState.currentDirectory
            : directoryState.currentDirectory,
        chatsRoot: getChatsRoot(),
    });
};
