import React from 'react';

import { revealRootForSelection } from '@/components/layout/sidebarFilesTree/treePaths';
import { useFilesViewTabsStore } from '@/stores/useFilesViewTabsStore';

export const useFileTreeReveal = ({ visible, root, selectedPath, onRevealDirectory }: {
  visible: boolean;
  root: string;
  selectedPath: string | null;
  onRevealDirectory?: (directory: string) => void;
}): void => {
  React.useEffect(() => {
    if (!visible) return;
    const revealRoot = revealRootForSelection(root, selectedPath);
    if (!revealRoot || !selectedPath) return;
    useFilesViewTabsStore.getState().setSelectedPath(revealRoot, selectedPath);
    onRevealDirectory?.(revealRoot);
  }, [visible, root, selectedPath, onRevealDirectory]);
};
