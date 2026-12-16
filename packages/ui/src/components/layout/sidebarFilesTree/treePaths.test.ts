import { describe, expect, test } from 'bun:test';

import { revealRootForSelection } from './treePaths';

describe('revealRootForSelection', () => {
  test('returns null when the selection is inside the root', () => {
    expect(revealRootForSelection('/repo', '/repo/src/a.ts')).toBeNull();
    expect(revealRootForSelection('/repo', '/repo/a.ts')).toBeNull();
    expect(revealRootForSelection('/repo', '/repo')).toBeNull();
  });

  test('returns the file folder when the selection is outside the root', () => {
    expect(revealRootForSelection('/repo', '/elsewhere/out.stl')).toBe('/elsewhere');
    expect(revealRootForSelection('C:/chats/session-x', 'C:/Users/u/Downloads/pirce/pirce_all.stl'))
      .toBe('C:/Users/u/Downloads/pirce');
  });

  test('does not treat a sibling prefix as inside the root', () => {
    expect(revealRootForSelection('/repo', '/repo-other/a.ts')).toBe('/repo-other');
  });

  test('normalizes Windows separators and trailing slashes', () => {
    expect(revealRootForSelection('C:\\repo\\', 'C:\\elsewhere\\out.stl')).toBe('C:/elsewhere');
  });

  test('returns null without a selection or root', () => {
    expect(revealRootForSelection('/repo', null)).toBeNull();
    expect(revealRootForSelection('', '/elsewhere/out.stl')).toBeNull();
  });
});
