import type { MigrationInterface, QueryRunner } from 'typeorm';

export class NoticesReadAt1798000000000 implements MigrationInterface {
  name = 'NoticesReadAt1798000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "notices_read_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "notices_read_at"`);
  }
}
