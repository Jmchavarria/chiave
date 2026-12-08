import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1796763792156 implements MigrationInterface {
    name = 'AutoMigration1796763792156'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vault_items" RENAME COLUMN "is_deleted" TO "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "folders" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "vault_items" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "vault_items" ADD "deleted_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vault_items" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "vault_items" ADD "deleted_at" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "folders" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "vault_items" RENAME COLUMN "deleted_at" TO "is_deleted"`);
    }

}
