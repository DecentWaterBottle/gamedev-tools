import { gunFor, type Fight } from '@gamedev-tools/pixel';
import { Button } from '@gamedev-tools/ui';
import { useEffect, useRef, useState } from 'react';
import { attackUntil, fightEndMs, niceStep, ticksBetween } from '../model/index.ts';
import type { Lab } from '../state/lab.ts';
import { metres, milliseconds } from '../text.ts';
import { createPlayer, LANE, PIXEL, SKY, type PlayerStatus } from './player.ts';
import type { Entry } from './RangeChart.tsx';
import { weaponColor } from './WeaponsPane.tsx';

const BUTTON: Record<PlayerStatus, string> = {
  ready: 'Play',
  playing: 'Pause',
  paused: 'Carry on',
  done: 'Play again',
};

/** The slider goes from this many times slower, on the left, to real time. */
const SLOWEST = 20;

function fightOf(lab: Lab, entries: readonly Entry[]): Fight {
  const { metres, maxMetres } = lab.view;
  const endMs = fightEndMs(entries.map(({ result }) => result.timeToKillMs));
  const lanes = entries.map(({ name, weapon, result }) => ({
    gun: gunFor(weapon.archetype, name),
    pellets: weapon.projectilesPerShot ?? 1,
    attack: attackUntil(weapon, result, endMs),
  }));
  return {
    metres,
    maxMetres,
    posts: ticksBetween(0, maxMetres, niceStep(maxMetres / 4)).slice(1),
    health: lab.project.damageModel.targetHealth,
    endMs,
    lanes,
  };
}

/** The ticked weapons shooting at the chosen target, with the real timing slowed down. */
export function FiringRange({ lab, entries }: { lab: Lab; entries: readonly Entry[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ReturnType<typeof createPlayer>>(null);
  const [status, setStatus] = useState<PlayerStatus>('ready');
  const [slowdown, setSlowdown] = useState(6);
  const [down, setDown] = useState<readonly number[]>([]);

  const fight = fightOf(lab, entries);
  // As text, so that the fight only restarts when something in it changes.
  const plan = JSON.stringify([fight, entries.map(({ id }) => weaponColor(lab, id))]);

  useEffect(() => {
    if (!canvas.current) return;
    const created = createPlayer({
      canvas: canvas.current,
      fight: EMPTY,
      onStatus: (next) => {
        setStatus(next);
        if (next === 'ready') setDown([]);
      },
      onKill: (lane) => {
        setDown((lanes) => [...lanes, lane]);
      },
      onRestart: () => {
        setDown([]);
      },
    });
    player.current = created;
    return () => {
      created.stop();
    };
  }, []);

  useEffect(() => {
    const [next, colors] = JSON.parse(plan) as [Fight, string[]];
    player.current?.load(next, colors);
  }, [plan]);

  useEffect(() => {
    player.current?.setSlowdown(slowdown);
  }, [slowdown]);

  const speedText = slowdown === 1 ? 'Real time' : `${String(slowdown)}× slower`;
  const fastest = Math.min(...entries.map(({ result }) => result.timeToKillMs));
  const over = status === 'done';

  return (
    <section>
      <h3 className="ui-section">Firing range at {metres(lab.view.metres)}</h3>
      <p className="ui-note">Long waits, such as reloads, are sped up.</p>
      <div className="stage-controls">
        <label className="speed">
          <span>
            Speed <strong>{speedText}</strong>
          </span>
          <input
            type="range"
            min={1}
            max={SLOWEST}
            value={SLOWEST + 1 - slowdown}
            aria-label="Speed"
            aria-valuetext={speedText}
            onChange={(event) => {
              setSlowdown(SLOWEST + 1 - event.target.valueAsNumber);
            }}
          />
        </label>
        <div className="row">
          <Button
            disabled={status === 'ready' || status === 'done'}
            onClick={() => {
              player.current?.restart();
            }}
          >
            Restart
          </Button>
          <Button
            primary
            onClick={() => {
              player.current?.toggle();
            }}
          >
            {BUTTON[status]}
          </Button>
        </div>
      </div>
      <div className="stage" style={{ height: (SKY + LANE * entries.length) * PIXEL }}>
        <canvas ref={canvas} aria-hidden="true" />
        <ul style={{ top: SKY * PIXEL }}>
          {entries.map(({ id, name, result }, lane) => {
            const killed = down.includes(lane);
            const won = killed && result.timeToKillMs === fastest;
            return (
              <li key={id} className={won ? 'won' : undefined} style={{ height: LANE * PIXEL }}>
                <span>{name}</span>
                {(killed || over) && <strong>{milliseconds(result.timeToKillMs)}</strong>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const EMPTY: Fight = {
  metres: 0,
  maxMetres: 1,
  posts: [],
  health: 1,
  endMs: 0,
  lanes: [],
};
