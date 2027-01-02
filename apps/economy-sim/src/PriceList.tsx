import type { Item } from '@gamedev-tools/format';
import { iconOf } from '@gamedev-tools/loot-tables/loot';
import { Button, Dialog, NumberField, NumberInput, TextInput } from '@gamedev-tools/ui';
import { memo, useId, useMemo, useState } from 'react';
import { useSources } from './AddItem.tsx';
import { MOST_HOURS, MOST_MONEY, type PlayerType, type Run } from './economy.ts';
import { IconButton } from './Icon.tsx';
import { RemoveButton } from './More.tsx';
import {
  EVERYTHING,
  find,
  keptAt,
  linesIn,
  oddPrices,
  SHOWS,
  SORTS,
  tidyPrice,
  type Wanted,
} from './priceList.ts';
import {
  addItem,
  bringIn,
  changeItems,
  dropItems,
  listed,
  newItem,
  withLines,
  type Work,
} from './project.ts';
import { number } from './text.ts';
import { useUnit } from './unit.ts';

/** How many rows are added at a time, so hundreds of items don't make the page slow. */
const ROWS = 25;
/** With more than this, there are tools for searching and changing lots at once. */
const MANY = 10;

interface PriceListProps {
  work: Work;
  type: PlayerType;
  run: Run;
  open: boolean;
  onOpen: (open: boolean) => void;
  onChange: (work: Work) => void;
  onIcon: (id: string) => void;
}

function Choose<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Readonly<Record<K, string>>;
  value: K;
  onChange: (value: K) => void;
}) {
  const id = useId();
  return (
    <div className="ui-field">
      <div className="ui-label">
        <label htmlFor={id}>{label}</label>
      </div>
      <select
        id={id}
        className="ui-input"
        value={value}
        onChange={(event) => {
          onChange(event.target.value as K);
        }}
      >
        {Object.entries<string>(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Only used inside a dialog, which starts it again each time. */
function Paste({ onLoad }: { onLoad: (text: string) => void }) {
  const [text, setText] = useState('');
  const lines = linesIn(text);
  const count = lines.length;
  const unpriced = lines.filter(({ price }) => price === null).length;
  return (
    <>
      <p>
        Copy the rows you want from your spreadsheet and paste them into the box below. If the top
        row has headings like “Name” and “Price”, it’ll use those columns and ignore the rest. If
        there aren’t any headings, it’ll take the first column as the name and the first number
        after that as the price.
      </p>
      <p>
        If you don’t have a spreadsheet, you can type one item on each line, like “Medkit, 350”.
        Anything you’ve already added will just get its new price.
      </p>
      <textarea
        className="ui-input paste"
        aria-label="Names and prices"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      {count > 0 && (
        <div className="preview" role="status">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {lines.slice(0, 4).map(({ name, price }) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>{price === null ? 'No price' : number(price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(count > 4 || unpriced > 0) && (
            <p>
              {[
                count > 4 && `There are ${number(count - 4)} more after these.`,
                unpriced > 0 &&
                  `${number(unpriced)} of them ${unpriced === 1 ? 'doesn’t' : 'don’t'} have a price.`,
              ]
                .filter(Boolean)
                .join(' ')}
            </p>
          )}
        </div>
      )}
      <div className="add">
        <Button
          primary
          disabled={count === 0}
          onClick={() => {
            onLoad(text);
          }}
        >
          {count === 0 ? 'Add items' : `Add ${number(count)} ${count === 1 ? 'item' : 'items'}`}
        </Button>
      </div>
    </>
  );
}

/** Every item players don't save up for, and how long each takes to earn. */
export const PriceList = memo(function PriceList({
  work,
  type,
  run,
  open,
  onOpen,
  onChange,
  onIcon,
}: PriceListProps) {
  const unit = useUnit();
  const { economy } = work;
  const items = useMemo(() => listed(work), [work]);
  const [wanted, setWanted] = useState(EVERYTHING);
  /** What was found when the search last changed, so rows don't jump away while they're edited. */
  const [found, setFound] = useState<readonly string[]>([]);
  const [rows, setRows] = useState(ROWS);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [hour, setHour] = useState(10);
  const [wait, setWait] = useState(0.5);
  const [percent, setPercent] = useState(10);
  const [pasting, setPasting] = useState(false);

  const look = (part: Partial<Wanted>, all = items) => {
    const next = { ...wanted, ...part };
    setWanted(next);
    setFound(find(all, next));
    setRows(ROWS);
  };
  const add = (next: Work) => {
    onChange(next);
    look(EVERYTHING, listed(next));
  };

  const many = items.length > MANY;
  const byId = new Map<string, Item>(items.map((item) => [item.id, item]));
  const known = new Set(found);
  const shown = many
    ? [
        ...found.flatMap((id) => byId.get(id) ?? []),
        // Anything added since, such as by Undo
        ...(wanted.search === '' && wanted.show === 'all'
          ? items.filter(({ id }) => !known.has(id))
          : []),
      ]
    : items;
  const picked = many ? shown.filter(({ id }) => chosen.has(id)) : [];
  const ids = new Set<string>(picked.map(({ id }) => id));
  const kept = useMemo(() => keptAt(economy, type, run, hour), [economy, type, run, hour]);
  const odd = useMemo(() => oddPrices(items), [items]);
  const target = tidyPrice(kept * wait);
  const half = tidyPrice((kept * unit.size) / 2);
  const sources = useSources(work).filter(({ tool }) => tool !== null);

  return (
    <details
      className="ui-pane small-items"
      open={open}
      onToggle={(event) => {
        onOpen(event.currentTarget.open);
      }}
    >
      <summary>How long does a small item take to earn?</summary>
      <div className="ui-pane-body">
        <p className="about">
          Players don’t save up for things like ammo or a medkit, but those still cost them time.{' '}
          {kept > 0 ? (
            <>
              {hour === 0 ? 'At the start' : `After ${unit.text(hour)}`} they have about{' '}
              <b>
                {number(kept * unit.size)} {economy.money} {unit.per}
              </b>{' '}
              left over, so something that costs {number(half)} takes them {unit.wait(half / kept)}{' '}
              to earn.
            </>
          ) : (
            <>
              {hour === 0 ? 'At the start' : `After ${unit.text(hour)}`} they’re spending everything
              they earn, so they can’t afford anything extra.
            </>
          )}{' '}
          Add some of yours to see whether their prices feel fair.
        </p>
        <div className="add first">
          <Button
            onClick={() => {
              add(bringIn(work, [newItem()], work.project));
            }}
          >
            Add a small item
          </Button>
          <Button
            onClick={() => {
              setPasting(true);
            }}
          >
            Paste a list
          </Button>
          {sources.map(({ tool, project, items: more }) => (
            <Button
              key={tool}
              onClick={() => {
                add(bringIn(work, more, project));
              }}
            >
              Add {number(more.length)} from {tool}
            </Button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="rest">You haven’t added any small items yet.</p>
        ) : (
          <>
            <div className="finders">
              {many && (
                <>
                  <div className="ui-field">
                    <div className="ui-label">
                      <label htmlFor="find-items">Search {number(items.length)} items</label>
                    </div>
                    <input
                      id="find-items"
                      type="search"
                      className="ui-input"
                      placeholder="Name, tag or rarity"
                      value={wanted.search}
                      onChange={(event) => {
                        look({ search: event.target.value });
                      }}
                    />
                  </div>
                  <Choose
                    label="Show"
                    options={SHOWS}
                    value={wanted.show}
                    onChange={(show) => {
                      look({ show });
                    }}
                  />
                  <Choose
                    label="Sort"
                    options={SORTS}
                    value={wanted.sort}
                    onChange={(sort) => {
                      look({ sort });
                    }}
                  />
                </>
              )}
              <NumberField
                label={`How far into the game (${unit.many})`}
                value={unit.show(hour)}
                max={unit.show(MOST_HOURS)}
                onChange={(count) => {
                  setHour(unit.hours(count));
                }}
              />
            </div>
            {many && (
              <div className={picked.length > 0 ? 'bulk on' : 'bulk'}>
                <label>
                  <input
                    type="checkbox"
                    checked={shown.length > 0 && picked.length === shown.length}
                    ref={(box) => {
                      if (box)
                        box.indeterminate = picked.length > 0 && picked.length < shown.length;
                    }}
                    onChange={(event) => {
                      setChosen(new Set(event.target.checked ? shown.map(({ id }) => id) : []));
                    }}
                  />
                  {picked.length > 0
                    ? `${number(picked.length)} selected`
                    : `Select all ${number(shown.length)}`}
                </label>
                {picked.length > 0 && (
                  <>
                    <div className="pair">
                      <NumberField
                        label={`Should take (${unit.waits.many})`}
                        value={Number((wait / unit.waits.size).toFixed(2))}
                        max={MOST_HOURS / unit.waits.size}
                        onChange={(count) => {
                          setWait(count * unit.waits.size);
                        }}
                      />
                      <Button
                        disabled={kept <= 0 || wait === 0}
                        onClick={() => {
                          onChange(changeItems(work, ids, () => ({ price: target })));
                        }}
                      >
                        {kept > 0 && wait > 0 ? `Set to ${number(target)}` : 'Set prices'}
                      </Button>
                    </div>
                    <div className="pair">
                      <NumberField
                        label="Change by (%)"
                        value={percent}
                        min={-90}
                        max={500}
                        onChange={setPercent}
                      />
                      <Button
                        disabled={percent === 0}
                        onClick={() => {
                          const change = ({ price }: Item) =>
                            price
                              ? {
                                  price: Math.min(
                                    MOST_MONEY,
                                    Math.max(1, Math.round(price * (1 + percent / 100))),
                                  ),
                                }
                              : {};
                          onChange(changeItems(work, ids, change));
                        }}
                      >
                        {percent < 0 ? 'Lower prices' : 'Raise prices'}
                      </Button>
                    </div>
                    <Button
                      onClick={() => {
                        onChange(dropItems(work, ids));
                        setChosen(new Set());
                      }}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>
            )}
            <div className={many ? 'row thing head' : 'row thing few head'} aria-hidden="true">
              <span />
              <span />
              <span>Name</span>
              <span>Price</span>
              <span>Time to earn</span>
            </div>
            {shown.slice(0, rows).map((item) => {
              const { id, name, price = 0 } = item;
              return (
                <div className="item" key={id} role="group" aria-label={name}>
                  <div className={many ? 'row thing' : 'row thing few'}>
                    {many ? (
                      <label className="pick">
                        <input
                          type="checkbox"
                          aria-label={`Select ${name}`}
                          checked={chosen.has(id)}
                          onChange={(event) => {
                            const next = new Set(chosen);
                            if (event.target.checked) next.add(id);
                            else next.delete(id);
                            setChosen(next);
                          }}
                        />
                      </label>
                    ) : (
                      <span />
                    )}
                    <IconButton
                      icon={iconOf(item)}
                      name={name}
                      onClick={() => {
                        onIcon(id);
                      }}
                    />
                    <TextInput
                      className="ui-input name"
                      label="Name"
                      value={name}
                      onChange={(next) => {
                        onChange(changeItems(work, new Set([id]), () => ({ name: next })));
                      }}
                    />
                    <NumberInput
                      label={`${name}, price`}
                      value={price}
                      max={MOST_MONEY}
                      step={10}
                      onChange={(next) => {
                        onChange(changeItems(work, new Set([id]), () => ({ price: next })));
                      }}
                    />
                    <div className="when">
                      {price === 0 ? (
                        <span>No price yet</span>
                      ) : kept > 0 ? (
                        <b>{unit.wait(price / kept)}</b>
                      ) : (
                        <b className="never">Never</b>
                      )}
                      {odd.has(id) && <span>{odd.get(id)}</span>}
                    </div>
                    <Button
                      aria-label={`Move ${name} to step 2, so players save up for it`}
                      onClick={() => {
                        onChange(addItem(work, item, work.project));
                      }}
                    >
                      Move to step 2
                    </Button>
                    <RemoveButton
                      name={name}
                      onClick={() => {
                        onChange(dropItems(work, new Set([id])));
                      }}
                    />
                  </div>
                </div>
              );
            })}
            {shown.length === 0 && <p className="rest">None of your items match that.</p>}
            {shown.length > rows && (
              <div className="add">
                <Button
                  onClick={() => {
                    setRows(rows + ROWS);
                  }}
                >
                  Show {Math.min(ROWS, shown.length - rows)} more
                </Button>
                <p className="rest">
                  {number(rows)} of {number(shown.length)}
                </p>
              </div>
            )}
          </>
        )}
        <Dialog
          title="Paste a list"
          open={pasting}
          onClose={() => {
            setPasting(false);
          }}
        >
          {pasting && (
            <Paste
              onLoad={(text) => {
                add(withLines(work, linesIn(text)));
                setPasting(false);
              }}
            />
          )}
        </Dialog>
      </div>
    </details>
  );
});
