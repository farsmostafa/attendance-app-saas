import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueuedAttendanceEventLocal } from '@attendance/contracts';

const QUEUE_STORAGE_KEY = 'attendance_offline_queue';

export interface OfflineQueueStorage {
  saveQueue(queue: QueuedAttendanceEventLocal[]): Promise<void>;
  loadQueue(): Promise<QueuedAttendanceEventLocal[]>;
  addEvent(event: QueuedAttendanceEventLocal): Promise<void>;
  updateEvent(localId: string, updates: Partial<QueuedAttendanceEventLocal>): Promise<void>;
  removeEvent(localId: string): Promise<void>;
  clearQueue(): Promise<void>;
}

export class AsyncStorageQueueStorage implements OfflineQueueStorage {
  async saveQueue(queue: QueuedAttendanceEventLocal[]): Promise<void> {
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  }

  async loadQueue(): Promise<QueuedAttendanceEventLocal[]> {
    const data = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
    if (!data) return [];
    try {
      return JSON.parse(data) as QueuedAttendanceEventLocal[];
    } catch {
      return [];
    }
  }

  async addEvent(event: QueuedAttendanceEventLocal): Promise<void> {
    const queue = await this.loadQueue();
    queue.push(event);
    await this.saveQueue(queue);
  }

  async updateEvent(localId: string, updates: Partial<QueuedAttendanceEventLocal>): Promise<void> {
    const queue = await this.loadQueue();
    const index = queue.findIndex((e) => e.localId === localId);
    if (index !== -1) {
      queue[index] = { ...queue[index], ...updates };
      await this.saveQueue(queue);
    }
  }

  async removeEvent(localId: string): Promise<void> {
    const queue = await this.loadQueue();
    const filtered = queue.filter((e) => e.localId !== localId);
    await this.saveQueue(filtered);
  }

  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
  }
}

// SQLite implementation for native platforms
export class SQLiteQueueStorage implements OfflineQueueStorage {
  private db: any = null;

  async init(): Promise<void> {
    try {
      const { openDatabase } = require('expo-sqlite');
      this.db = openDatabase('attendance.db');
      await this.createTable();
    } catch (error) {
      console.error('Failed to init SQLite:', error);
      throw error;
    }
  }

  private createTable(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS offline_queue (
            localId TEXT PRIMARY KEY,
            eventType TEXT,
            employeeId TEXT,
            shiftId TEXT,
            branchId TEXT,
            deviceId TEXT,
            platform TEXT,
            clientTimestamp TEXT,
            idempotencyKey TEXT,
            location TEXT,
            bssid TEXT,
            appCheckToken TEXT,
            queueState TEXT,
            retryCount INTEGER,
            lastRetryAt TEXT,
            errorMessage TEXT,
            createdAt TEXT
          )`,
          [],
          () => resolve(),
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }

  async saveQueue(queue: QueuedAttendanceEventLocal[]): Promise<void> {
    // Clear and re-insert all
    await this.clearQueue();
    for (const event of queue) {
      await this.addEvent(event);
    }
  }

  async loadQueue(): Promise<QueuedAttendanceEventLocal[]> {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          'SELECT * FROM offline_queue ORDER BY createdAt ASC',
          [],
          (_: any, result: any) => {
            const rows = result.rows._array || result.rows.raw();
            const queue: QueuedAttendanceEventLocal[] = rows.map((row: any) => ({
              localId: row.localId,
              eventType: row.eventType,
              employeeId: row.employeeId,
              shiftId: row.shiftId,
              branchId: row.branchId,
              deviceId: row.deviceId,
              platform: row.platform,
              clientTimestamp: row.clientTimestamp,
              idempotencyKey: row.idempotencyKey,
              location: row.location ? JSON.parse(row.location) : undefined,
              bssid: row.bssid || undefined,
              appCheckToken: row.appCheckToken || undefined,
              queueState: row.queueState,
              retryCount: row.retryCount,
              lastRetryAt: row.lastRetryAt || null,
              errorMessage: row.errorMessage || null,
              createdAt: row.createdAt,
            }));
            resolve(queue);
          },
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }

  async addEvent(event: QueuedAttendanceEventLocal): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          `INSERT INTO offline_queue (
            localId, eventType, employeeId, shiftId, branchId, deviceId, platform,
            clientTimestamp, idempotencyKey, location, bssid, appCheckToken,
            queueState, retryCount, lastRetryAt, errorMessage, createdAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            event.localId,
            event.eventType,
            event.employeeId,
            event.shiftId,
            event.branchId,
            event.deviceId,
            event.platform,
            event.clientTimestamp,
            event.idempotencyKey,
            event.location ? JSON.stringify(event.location) : null,
            event.bssid || null,
            event.appCheckToken || null,
            event.queueState,
            event.retryCount,
            event.lastRetryAt,
            event.errorMessage,
            event.createdAt,
          ],
          () => resolve(),
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }

  async updateEvent(localId: string, updates: Partial<QueuedAttendanceEventLocal>): Promise<void> {
    const setClauses: string[] = [];
    const values: any[] = [];

    if (updates.queueState !== undefined) {
      setClauses.push('queueState = ?');
      values.push(updates.queueState);
    }
    if (updates.retryCount !== undefined) {
      setClauses.push('retryCount = ?');
      values.push(updates.retryCount);
    }
    if (updates.lastRetryAt !== undefined) {
      setClauses.push('lastRetryAt = ?');
      values.push(updates.lastRetryAt);
    }
    if (updates.errorMessage !== undefined) {
      setClauses.push('errorMessage = ?');
      values.push(updates.errorMessage);
    }

    values.push(localId);

    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          `UPDATE offline_queue SET ${setClauses.join(', ')} WHERE localId = ?`,
          values,
          () => resolve(),
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }

  async removeEvent(localId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          'DELETE FROM offline_queue WHERE localId = ?',
          [localId],
          () => resolve(),
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }

  async clearQueue(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx: any) => {
        tx.executeSql(
          'DELETE FROM offline_queue',
          [],
          () => resolve(),
          (_: any, error: any) => {
            reject(error);
            return false;
          },
        );
      });
    });
  }
}

// Factory function to get the appropriate storage
export function getQueueStorage(platform: 'web' | 'mobile'): OfflineQueueStorage {
  if (platform === 'web') {
    return new AsyncStorageQueueStorage();
  }
  return new SQLiteQueueStorage();
}
