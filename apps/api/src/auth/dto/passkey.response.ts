import type { Passkey, PasskeyAddOptions, PasskeySignInOptions } from '@blubbio/shared';
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/server';
import { ApiProperty } from '@nestjs/swagger';

export class PasskeyResponse implements Passkey {
  id: string;

  name: string;

  createdAt: string;

  @ApiProperty({ type: String, nullable: true, description: 'When it last signed in' })
  lastUsedAt: string | null;
}

export class PasskeyAddOptionsResponse implements PasskeyAddOptions {
  @ApiProperty({ description: 'Send it back with the answer, within two minutes' })
  token: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Options for navigator.credentials.create',
  })
  options: PublicKeyCredentialCreationOptionsJSON;
}

export class PasskeySignInOptionsResponse implements PasskeySignInOptions {
  @ApiProperty({ description: 'Send it back with the answer, within two minutes' })
  token: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Options for navigator.credentials.get',
  })
  options: PublicKeyCredentialRequestOptionsJSON;
}
