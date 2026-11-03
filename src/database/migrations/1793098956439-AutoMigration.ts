import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1793098956439 implements MigrationInterface {
    name = 'AutoMigration1793098956439'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vault_items" ADD "is_archived" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "vault_items" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "folders" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "folders" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "vault_items" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "vault_items" DROP COLUMN "is_archived"`);
    }

}
