/** Virtual source text for database-client.ts */
export const DATABASE_CLIENT_SOURCE = `
export class DatabaseClient {
  private connected = false;

  async connect(): Promise<void> {
    this.connected = true;
  }

  async query(sql: string, params?: unknown[]): Promise<unknown> {
    var attempts = 0;
    if (!this.connected) { await this.connect(); }
    return attempts > 0 ? [sql] : [];
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }
}
`.trim();
