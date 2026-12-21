/** The part of Knex this migration uses (Knex isn't a direct dependency). */
interface Knex {
	(
		table: string,
	): {
		where(values: Record<string, string>): {
			update(values: Record<string, string>): Promise<number>;
		};
	};
	schema: { hasTable(table: string): Promise<boolean> };
}

/**
 * The Gallery block's `grid` layout became `row` (one scrolling row instead of a grid). Strapi
 * refuses to save a value its enumeration no longer has, so blocks stored with `grid` would block
 * saving their page: rename the stored value.
 */
export async function up(knex: Knex) {
	// A fresh database gets the table only after the migrations run.
	if (!(await knex.schema.hasTable("components_blocks_gallery"))) return;
	await knex("components_blocks_gallery").where({ layout: "grid" }).update({ layout: "row" });
}
