import {
  PASSKEY_NAME_LIMITS,
  type PasskeyAddRequest,
  type PasskeyRenameRequest,
  type PasskeySignInRequest,
} from '@blubbio/shared';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmptyObject, IsString, Length } from 'class-validator';

export class PasskeyAddBody implements PasskeyAddRequest {
  @ApiProperty({ description: 'The token from the options' })
  @IsString()
  token: string;

  @IsString()
  @Length(PASSKEY_NAME_LIMITS.min, PASSKEY_NAME_LIMITS.max)
  name: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: "The browser's answer to the options",
  })
  @IsNotEmptyObject()
  response: RegistrationResponseJSON;
}

export class PasskeySignInBody implements PasskeySignInRequest {
  @ApiProperty({ description: 'The token from the options' })
  @IsString()
  token: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: "The browser's answer to the options",
  })
  @IsNotEmptyObject()
  response: AuthenticationResponseJSON;
}

export class PasskeyRenameBody implements PasskeyRenameRequest {
  @IsString()
  @Length(PASSKEY_NAME_LIMITS.min, PASSKEY_NAME_LIMITS.max)
  name: string;
}
