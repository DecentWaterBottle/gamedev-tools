import { z } from 'zod';
import { Project } from './schema.ts';

/**
 * JSON Schema for project files, for editors and other languages. It can't express the order of
 * curve points, the link between the two version numbers, or references between IDs.
 */
export const projectJsonSchema = () => z.toJSONSchema(Project, { io: 'input' });
