import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

export function validationException(errors: ValidationError[]): BadRequestException {
  const messages = new Set<string>();
  const collect = (error: ValidationError): void => {
    for (const message of Object.values(error.constraints ?? {})) messages.add(message);
    error.children?.forEach(collect);
  };
  errors.forEach(collect);
  return new BadRequestException([...messages]);
}
