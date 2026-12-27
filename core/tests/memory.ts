// EmDash's settings and key-value storage, with its revisions.

import type { Store } from "../src/settings";

export type Memory = Store & {
	values: Map<string, unknown>;
	get<T>(key: string): Promise<T | null>;
	set(key: string, value: unknown): Promise<void>;
	delete(key: string): Promise<boolean>;
	compareAndDelete(key: string, expected: string): Promise<{ applied: boolean }>;
};

export function memory(first: Record<string, unknown> = {}): Memory {
	const values = new Map(Object.entries(first));
	const revisions = new Map([...values.keys()].map((key) => [key, "r0"]));
	let n = 0;
	const write = (key: string, value: unknown) => {
		values.set(key, structuredClone(value));
		revisions.set(key, `r${++n}`);
		return revisions.get(key)!;
	};
	return {
		values,
		get: async <T>(key: string) => (values.get(key) as T) ?? null,
		getVersioned: async <T>(key: string) => (values.has(key) ? { value: structuredClone(values.get(key)) as T, revision: revisions.get(key)! } : null),
		compareAndSet: async (key, expected, value) =>
			(revisions.get(key) ?? null) === expected ? { applied: true, revision: write(key, value) } : { applied: false },
		set: async (key, value) => void write(key, value),
		delete: async (key) => revisions.delete(key) && values.delete(key),
		compareAndDelete: async (key, expected) => ({ applied: revisions.get(key) === expected && revisions.delete(key) && values.delete(key) }),
	};
}
