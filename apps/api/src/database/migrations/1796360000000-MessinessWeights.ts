import type { MigrationInterface, QueryRunner } from 'typeorm';

const LEVELS = ['copyClean', 'clean', 'regular', 'bad', 'worst', 'v1'];
const ONLY_V1 = Object.fromEntries(LEVELS.map((level) => [level, level === 'v1' ? 100 : 0]));
const RANKED = { copyClean: 60, clean: 10, regular: 10, bad: 10, worst: 10, v1: 0 };

// The messiness at the start becomes % of the prefilled rows of each level: ranked mixes them,
// every other variant starts with v1 rows only.
export class MessinessWeights1796360000000 implements MigrationInterface {
  name = 'MessinessWeights1796360000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const latest: { mode: string; variant: string; settings: Record<string, unknown> }[] =
      await queryRunner.query(
        `SELECT DISTINCT ON ("mode", "variant") "mode", "variant", "settings" FROM "mode_settings"
         ORDER BY "mode", "variant", "id" DESC`,
      );
    for (const { mode, variant, settings } of latest) {
      if (typeof settings['prefillMessiness'] !== 'string') continue;
      const ranked = mode === 'versus' && variant === 'ranked';
      await queryRunner.query(
        `INSERT INTO "mode_settings" ("mode", "variant", "settings") VALUES ($1, $2, $3)`,
        [
          mode,
          variant,
          JSON.stringify({ ...settings, prefillMessiness: ranked ? RANKED : ONLY_V1 }),
        ],
      );
    }
  }

  // The new versions stay, as games may name them.
  async down(): Promise<void> {}
}
