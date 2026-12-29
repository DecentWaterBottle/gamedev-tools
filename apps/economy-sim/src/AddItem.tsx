import { savedProject, type Item, type Project } from '@gamedev-tools/format';
import { iconOf } from '@gamedev-tools/loot-tables/loot';
import { loadText, watchStorage } from '@gamedev-tools/platform';
import { Button, Dialog } from '@gamedev-tools/ui';
import { useMemo, useSyncExternalStore } from 'react';
import { ItemIcon } from './Icon.tsx';
import { itemsToAdd, type Work } from './project.ts';

/** What another tool saved in this browser. */
function useProjectOf(key: string) {
  const saved = useSyncExternalStore(watchStorage, () => loadText(key));
  return useMemo(() => savedProject(saved), [saved]);
}

export interface Source {
  label: string;
  project: Project;
  items: Item[];
}

/** Where items can come from, without the ones players already save up for. */
export function useSources(work: Work): Source[] {
  const lootTables = useProjectOf('loot-tables');
  const weaponLab = useProjectOf('weapon-lab');
  const seen = new Set<string>();
  return [
    { label: 'In this project', project: work.project },
    { label: 'From Loot Tables', project: lootTables },
    { label: 'From Weapon Lab', project: weaponLab },
  ].flatMap(({ label, project }) => {
    if (!project) return [];
    const items = itemsToAdd(work, project).filter(({ id }) => !seen.has(id));
    for (const { id } of items) seen.add(id);
    return items.length > 0 ? [{ label, project, items }] : [];
  });
}

interface AddItemProps {
  open: boolean;
  sources: readonly Source[];
  onNew: () => void;
  onAdd: (item: Item, from: Project) => void;
  onClose: () => void;
}

export function AddItem({ open, sources, onNew, onAdd, onClose }: AddItemProps) {
  return (
    <Dialog title="Add an item" open={open} onClose={onClose}>
      <Button
        primary
        onClick={() => {
          onNew();
          onClose();
        }}
      >
        New item
      </Button>
      {sources.map(({ label, project, items }) => (
        <div key={label} role="group" aria-label={label}>
          <h3 className="ui-section">{label}</h3>
          <div className="icons">
            {items.map((item) => (
              <Button
                key={item.id}
                onClick={() => {
                  onAdd(item, project);
                }}
              >
                <i className="chip">
                  <ItemIcon icon={iconOf(item)} />
                </i>
                <span>{item.name}</span>
              </Button>
            ))}
          </div>
        </div>
      ))}
    </Dialog>
  );
}
