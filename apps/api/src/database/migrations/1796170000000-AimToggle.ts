import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Precise aim became the aim toggle: saved settings keep their speed and keys. */
export class AimToggle1796170000000 implements MigrationInterface {
  name = 'AimToggle1796170000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await renameSetting(queryRunner, 'handling', 'preciseAimSpeed', 'toggleAimSpeed');
    await renameSetting(queryRunner, 'controls', 'preciseAim', 'aimToggle');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await renameSetting(queryRunner, 'handling', 'toggleAimSpeed', 'preciseAimSpeed');
    await renameSetting(queryRunner, 'controls', 'aimToggle', 'preciseAim');
  }
}

async function renameSetting(
  queryRunner: QueryRunner,
  group: string,
  from: string,
  to: string,
): Promise<void> {
  await queryRunner.query(
    `UPDATE "users"
     SET "settings" = jsonb_set("settings" #- ARRAY[$1, $2], ARRAY[$1, $3], "settings" -> $1 -> $2)
     WHERE "settings" -> $1 ? $2`,
    [group, from, to],
  );
}
