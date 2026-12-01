import { ConflictException } from '@nestjs/common';
import { isRecord } from '@blubbio/shared';
import { QueryFailedError } from 'typeorm';

const UNIQUE_VIOLATION = '23505';

function violatedConstraint(error: unknown): string | null {
  if (!(error instanceof QueryFailedError)) return null;
  const driverError: unknown = error.driverError;
  if (!isRecord(driverError) || driverError['code'] !== UNIQUE_VIOLATION) return null;
  const constraint = driverError['constraint'];
  return typeof constraint === 'string' ? constraint : null;
}

/** Runs a write; hitting the unique index `constraint` becomes a 409 with `message`. */
export async function uniqueOrConflict<T>(
  write: Promise<T>,
  constraint: string,
  message: string,
): Promise<T> {
  try {
    return await write;
  } catch (error: unknown) {
    if (violatedConstraint(error) === constraint) throw new ConflictException(message);
    throw error;
  }
}
