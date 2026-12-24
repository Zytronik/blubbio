import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { NewAdminMessage } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { RoomsGateway } from '../rooms/rooms.gateway';
import { Players } from '../users/players';
import { MessageEntity } from './message.entity';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly messages: Repository<MessageEntity>,
    private readonly players: Players,
    private readonly gateway: RoomsGateway,
  ) {}

  async send(senderId: string, { to, priority, ...message }: NewAdminMessage): Promise<void> {
    const title = message.title.trim();
    const text = message.text.trim();
    const recipientId = to === null ? null : (await this.players.player(to)).id;
    await this.messages.insert({ title, text, priority, recipientId, senderId });
    this.gateway.sendMessage(recipientId, { title, text, priority });
  }
}
