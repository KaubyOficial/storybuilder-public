import type { Table } from 'dexie';

export class BaseRepo<T, K extends string = string> {
  constructor(protected table: Table<T, K>) {}

  async create(entity: T): Promise<K> {
    return this.table.add(entity);
  }

  async get(id: K): Promise<T | undefined> {
    return this.table.get(id);
  }

  async update(id: K, patch: Partial<T>): Promise<number> {
    return this.table.update(id, patch as Parameters<Table<T, K>['update']>[1]);
  }

  async delete(id: K): Promise<void> {
    await this.table.delete(id);
  }

  async list(): Promise<T[]> {
    return this.table.toArray();
  }

  async where(field: string, value: unknown): Promise<T[]> {
    return this.table
      .where(field)
      .equals(value as never)
      .toArray();
  }

  async bulkAdd(entities: T[]): Promise<K> {
    return this.table.bulkAdd(entities) as Promise<K>;
  }

  async clear(): Promise<void> {
    await this.table.clear();
  }
}
