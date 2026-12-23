// Keep existing values/records intact; validate subsequent writes at the schema.
migrate(
	(app) => {
		const pattern =
			'^(#[0-9a-fA-F]{3,4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|[a-zA-Z]+|(rgb|rgba|hsl|hsla|oklch)\\([0-9\\s.,%+/-]+\\))$';
		for (const [name, field_name] of [
			['projects', 'background'],
			['years', 'accent_color']
		]) {
			const collection = app.findCollectionByNameOrId(name);
			collection.fields.getByName(field_name).pattern = pattern;
			app.save(collection);
		}
	},
	() => {
		throw new Error('Add a corrective migration to change color validation.');
	}
);
