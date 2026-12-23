import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_TITLE_MAX_LENGTH,
  type MessagePriority,
} from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';

@Entity('messages')
export class MessageEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_messages' })
  id: number;

  @Column({ type: 'varchar', length: MESSAGE_TITLE_MAX_LENGTH })
  title: string;

  @Column({ type: 'varchar', length: MESSAGE_MAX_LENGTH })
  text: string;

  @Column({ type: 'varchar', length: 8 })
  priority: MessagePriority;

  @Column({ name: 'recipient_id', type: 'uuid', nullable: true })
  recipientId: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_id', foreignKeyConstraintName: 'FK_messages_recipient' })
  recipient: UserEntity | null;

  @Column({ name: 'sender_id', type: 'uuid', nullable: true })
  senderId: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sender_id', foreignKeyConstraintName: 'FK_messages_sender' })
  sender: UserEntity | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
