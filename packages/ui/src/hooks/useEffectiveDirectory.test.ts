import { describe, expect, test } from 'bun:test';

import type { NewSessionDraftState } from '@/sync/session-ui-store';
import { pickEffectiveDirectory } from './useEffectiveDirectory';

const closedDraft: NewSessionDraftState = {
  draftId: 0,
  open: false,
  directoryOverride: null,
  parentID: null,
  target: 'chat',
};

const base = {
  currentSessionId: 'ses_1',
  newSessionDraft: closedDraft,
  currentSessionDirectory: undefined,
  globalSessionDirectory: undefined,
  worktreeAttachment: undefined,
  worktreePath: undefined,
  fallbackDirectory: '/home/user',
  chatsRoot: '/chats',
};

describe('pickEffectiveDirectory', () => {
  test('the live sync session directory wins', () => {
    expect(pickEffectiveDirectory({
      ...base,
      currentSessionDirectory: '/chats/2026-12-16/session-x',
      globalSessionDirectory: '/elsewhere',
    })).toBe('/chats/2026-12-16/session-x');
  });

  test('the global session record wins over the stale global fallback directory', () => {
    expect(pickEffectiveDirectory({
      ...base,
      globalSessionDirectory: '/chats/2026-12-16/session-x',
    })).toBe('/chats/2026-12-16/session-x');
  });

  test('the global session record wins over an attached worktree directory', () => {
    expect(pickEffectiveDirectory({
      ...base,
      globalSessionDirectory: '/chats/2026-12-16/session-x',
      worktreeAttachment: {
        worktreeRoot: '/worktrees/feature',
        cwd: '/worktrees/feature',
        branch: 'feature',
        headState: 'branch',
        worktreeStatus: 'ready',
        worktreeSource: 'existing',
        legacy: false,
        degraded: false,
        attentionReason: null,
      },
    })).toBe('/chats/2026-12-16/session-x');
  });

  test('falls back to the global directory when no session source knows the session', () => {
    expect(pickEffectiveDirectory({ ...base })).toBe('/home/user');
  });

  test('without a session, an open chat draft uses the chats root', () => {
    expect(pickEffectiveDirectory({
      ...base,
      currentSessionId: null,
      newSessionDraft: { ...closedDraft, open: true },
    })).toBe('/chats');
  });
});
