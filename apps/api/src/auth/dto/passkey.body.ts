import type {
  PasskeyAddRequest,
  PasskeyRenameRequest,
  PasskeySignInRequest,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmptyObject, IsString } from 'class-validator';
import { IsPasskeyName } from '../../common/validators';

export class PasskeyAddBody implements PasskeyAddRequest {
  @ApiProperty({ description: 'The token from the options' })
  @IsString()
  token: string;

  @IsPasskeyName()
  name: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: "The browser's answer to the options",
  })
  @IsNotEmptyObject()
  response: PasskeyAddRequest['response'];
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
  response: PasskeySignInRequest['response'];
}

export class PasskeyRenameBody implements PasskeyRenameRequest {
  @IsPasskeyName()
  name: string;
}
