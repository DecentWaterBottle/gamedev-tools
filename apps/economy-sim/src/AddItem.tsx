import { savedProject, type Item, type Project } from '@gamedev-tools/format';
import { iconOf } from '@gamedev-tools/loot-tables/loot';
import { loadText, watchStorage } from '@gamedev-tools/platform';
import { Button, Dialog } from '@gamedev-tools/ui';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { ItemIcon } from './Icon.tsx';
import { itemsToAdd, type Work } from './project.ts';

/** What another tool saved in this browser. */
function useProjectOf(key: string) {
  const saved = useSyncExternalStore(watchStorage, () => loadText(key));
  return useMemo(() => savedProject(saved), [saved]);
}

export interface Source {
  label: string;
  /** The other tool's name. */
  tool: string | null;
  project: Project;
  items: Item[];
}

/** Where items can come from, without the ones players already save up for. */
export function useSources(work: Work): Source[] {
  const lootTables = useProjectOf('loot-tables');
  const weaponLab = useProjectOf('weapon-lab');
  const seen = new Set<string>();
  return [
    { label: 'From your small items', tool: null, project: work.project },
    { label: 'From Loot Tables', tool: 'Loot Tables', project: lootTables },
    { label: 'From Weapon Lab', tool: 'Weapon Lab', project: weaponLab },
  ].flatMap(({ label, tool, project }) => {
    if (!project) return [];
    const items = itemsToAdd(work, project).filter(({ id }) => !seen.has(id));
    for (const { id } of items) seen.add(id);
    return items.length > 0 ? [{ label, tool, project, items }] : [];
  });
}

interface AddItemProps {
  open: boolean;
  sources: readonly Source[];
  onNew: () => void;
  onAdd: (item: Item, from: Project) => void;
  onClose: () => void;
}

/** With more than this, they have to be searched for. */
const SHOWN = 24;

function Choices({ sources, onNew, onAdd, onClose }: Omit<AddItemProps, 'open'>) {
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLowerCase();
  const total = sources.reduce((sum, { items }) => sum + items.length, 0);
  const found = sources
    .map((source) => ({
      ...source,
      items: source.items.filter(({ name }) => name.toLowerCase().includes(wanted)),
    }))
    .filter(({ items }) => items.length > 0);
  return (
    <>
      <Button
        primary
        onClick={() => {
          onNew();
          onClose();
        }}
      >
        New item
      </Button>
      {total > SHOWN && (
        <input
          type="search"
          className="ui-input search"
          placeholder={`Search ${String(total)} items`}
          aria-label="Search items"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        />
      )}
      {found.map(({ label, project, items }) => (
        <div key={label} role="group" aria-label={label}>
          <h3 className="ui-section">{label}</h3>
          <div className="icons">
            {items.slice(0, SHOWN).map((item) => (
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
          {items.length > SHOWN && (
            <p className="rest">
              There are {items.length - SHOWN} more, which you can find by searching.
            </p>
          )}
        </div>
      ))}
      {found.length === 0 && <p>We couldn’t find anything called that.</p>}
    </>
  );
}

export const AddItem = ({ open, ...props }: AddItemProps) => (
  <Dialog title="What will players save up for?" open={open} onClose={props.onClose}>
    {open && <Choices {...props} />}
  </Dialog>
);
