import type { MigrationInterface, QueryRunner } from 'typeorm';

// Every level gets an attack multiplier of 100 %: the attack as before. Rules version 4 isn't
// released yet, so its settings and replays change in place, like the attack table's.
const WITH_MULTIPLIER = `jsonb_set("settings", '{levels}',
  (SELECT jsonb_agg("level" || '{"attackMultiplier": 100}' ORDER BY "position")
   FROM jsonb_array_elements("settings" -> 'levels') WITH ORDINALITY AS "l"("level", "position")))`;

const WITHOUT_MULTIPLIER = `jsonb_set("settings", '{levels}',
  (SELECT jsonb_agg("level" - 'attackMultiplier' ORDER BY "position")
   FROM jsonb_array_elements("settings" -> 'levels') WITH ORDINALITY AS "l"("level", "position")))`;

export class AttackMultiplier1796420000000 implements MigrationInterface {
  name = 'AttackMultiplier1796420000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = ${WITH_MULTIPLIER}`);
    await queryRunner.query(
      `UPDATE "replays" SET "settings" = ${WITH_MULTIPLIER} WHERE "rules_version" = 4`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = ${WITHOUT_MULTIPLIER}`);
    await queryRunner.query(
      `UPDATE "replays" SET "settings" = ${WITHOUT_MULTIPLIER} WHERE "rules_version" = 4`,
    );
  }
}
