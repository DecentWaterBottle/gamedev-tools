import { z } from 'zod';

// Objects are "loose" on purpose: fields this build doesn't know are kept, so an older tool can
// open and save a newer file without deleting another tool's data.
//
// There are no defaults or transforms either: loading and saving a file must not change it.

const id = () =>
  z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/, {
    error:
      'IDs use letters, digits, ".", "_" and "-" (64 at most) and start with a letter or digit',
  });

export const ItemId = id().brand<'ItemId'>();
export const BodyPartId = id().brand<'BodyPartId'>();
export const ArmourClassId = id().brand<'ArmourClassId'>();

const name = z.string().min(1).max(200);
const fraction = z.number().min(0).max(1);
const notNegative = z.number().min(0);

/** Points in ascending x. Before the first and after the last point, the end values hold. */
const curve = (x: z.ZodNumber, y: z.ZodNumber) =>
  z.looseObject({
    /** `step` holds each value until the next point. */
    interpolation: z.enum(['linear', 'step']),
    points: z
      .array(z.looseObject({ x, y }))
      .min(1)
      .refine(
        (points) =>
          points.every((point, i) => {
            const previous = points[i - 1];
            return previous === undefined || point.x > previous.x;
          }),
        { error: 'Points must be in ascending x order, with no two at the same x' },
      ),
  });

/** x: distance in metres. y: multiplier on the weapon's damage. */
export const FalloffCurve = curve(notNegative, notNegative);

/** x: weapon penetration minus armour rating. y: 0 = fully stopped, 1 = fully penetrated. */
export const PenetrationCurve = curve(z.number(), fraction);

export const BodyPart = z.looseObject({
  id: BodyPartId,
  name,
  multiplier: notNegative,
});

export const ArmourClass = z.looseObject({
  id: ArmourClassId,
  name,
  /** Compared with the weapon's penetration. */
  rating: notNegative,
  /** Share of damage removed from a shot that is fully stopped. */
  damageReduction: fraction,
  /** Other body parts take unarmoured damage. */
  protects: z.array(BodyPartId),
});

export const DamageModel = z.looseObject({
  targetHealth: z.number().positive(),
  bodyParts: z.array(BodyPart).min(1),
  /** An unarmoured target is always available and is not listed. */
  armourClasses: z.array(ArmourClass),
  penetrationCurve: PenetrationCurve,
});

export const WeaponStats = z.looseObject({
  /** Free text, such as "SMG". */
  archetype: z.string().min(1).optional(),
  /**
   * Name of a built-in drawing, such as "bow". When it is absent or unknown to a tool, the tool
   * picks one itself.
   */
  icon: z.string().min(1).optional(),
  /** Name of a chart colour, such as "blue". Tools treat it like `icon`. */
  colour: z.string().min(1).optional(),
  /** Per projectile, before falloff. */
  damage: notNegative,
  /** 1 when absent. */
  projectilesPerShot: z.int().positive().optional(),
  fireRateRpm: z.number().positive(),
  magazineSize: z.int().positive(),
  reloadSeconds: notNegative,
  penetration: notNegative,
  falloff: FalloffCurve,
  /** Replaces the damage model's multiplier for these body parts. */
  bodyPartOverrides: z
    .array(z.looseObject({ bodyPartId: BodyPartId, multiplier: notNegative }))
    .optional(),
});

export const Item = z.looseObject({
  /** Never changes once other data may refer to it. Rename with `name` instead. */
  id: ItemId,
  name,
  description: z.string().optional(),
  tags: z.array(z.string().min(1)).optional(),
  /** Present when the item is a weapon. */
  weapon: WeaponStats.optional(),
});

/** How values are shown. Stored values are always metres, seconds and rounds per minute. */
export const DisplayUnits = z.looseObject({
  distance: z.enum(['m', 'cm', 'ft', 'yd']),
  time: z.enum(['s', 'ms']),
  fireRate: z.enum(['rpm', 'rps']),
});

export const FORMAT_NAME = 'gamedev-project';

export const Project = z
  .looseObject({
    $schema: z.string().optional(),
    format: z.literal(FORMAT_NAME),
    /** Version of the format the file was written in. */
    formatVersion: z.int().min(0),
    /** Oldest format version a tool must support to use this file safely. */
    minReaderVersion: z.int().min(0),
    name,
    description: z.string().optional(),
    displayUnits: DisplayUnits.optional(),
    items: z.array(Item),
    damageModel: DamageModel.optional(),
  })
  .refine((project) => project.minReaderVersion <= project.formatVersion, {
    error: 'minReaderVersion cannot be higher than formatVersion',
    path: ['minReaderVersion'],
  });

export type ItemId = z.infer<typeof ItemId>;
export type BodyPartId = z.infer<typeof BodyPartId>;
export type ArmourClassId = z.infer<typeof ArmourClassId>;
/** A falloff or penetration curve. */
export type Curve = z.infer<typeof FalloffCurve>;
export type BodyPart = z.infer<typeof BodyPart>;
export type ArmourClass = z.infer<typeof ArmourClass>;
export type DamageModel = z.infer<typeof DamageModel>;
export type WeaponStats = z.infer<typeof WeaponStats>;
export type Item = z.infer<typeof Item>;
export type DisplayUnits = z.infer<typeof DisplayUnits>;
export type Project = z.infer<typeof Project>;
