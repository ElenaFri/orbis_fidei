import { vi } from 'vitest';

/**
 * Builds a fake Prisma-model CRUD mock backed by an in-memory Map.
 *
 * Safe to call directly inside a `vi.mock()` factory: the factory only executes
 * lazily (when the mocked module is first imported), by which point the calling
 * file's own top-level `const store = new Map()` has already run. Do NOT wrap
 * this call in `vi.hoisted()` — that forces eager execution before imports are
 * linked and breaks (see /memories/repo/conventions.md).
 */
export function createFakeCrud<T extends { id: string }>(
  store: Map<string, T>,
  generateId: () => string,
  uniqueField?: keyof T,
) {
  return {
    findMany: vi.fn(() => Promise.resolve([...store.values()])),
    findUnique: vi.fn(({ where }: { where: Record<string, unknown> }) => {
      if (where.id) return Promise.resolve(store.get(where.id as string) ?? null);
      if (uniqueField) {
        const value = where[uniqueField as string];
        if (value !== undefined) {
          return Promise.resolve(
            [...store.values()].find((item) => item[uniqueField] === value) ?? null,
          );
        }
      }
      return Promise.resolve(null);
    }),
    create: vi.fn(({ data }: { data: Omit<T, 'id'> }) => {
      const record = { id: generateId(), ...data } as T;
      store.set(record.id, record);
      return Promise.resolve(record);
    }),
    update: vi.fn(({ where, data }: { where: { id: string }; data: Partial<T> }) => {
      const record = store.get(where.id);
      if (!record) throw new Error('not found');
      Object.assign(record, data);
      return Promise.resolve(record);
    }),
    delete: vi.fn(({ where }: { where: { id: string } }) => {
      store.delete(where.id);
      return Promise.resolve();
    }),
  };
}
