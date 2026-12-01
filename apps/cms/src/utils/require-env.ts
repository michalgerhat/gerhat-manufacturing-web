/** Returns the value or throws a clear startup error when a required environment variable is missing. */
export function requireEnv<T>(name: string, value: T | undefined): T {
	if (
		value === undefined ||
		value === null ||
		value === "" ||
		(Array.isArray(value) && value.length === 0)
	) {
		throw new Error(`Missing required environment variable ${name} (see apps/cms/.env.example)`);
	}
	return value;
}
