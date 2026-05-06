import type { Timestamp } from '@attendance/contracts';

export interface MockFirebaseUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  photoURL: string | null;
  disabled: boolean;
  metadata: {
    creationTime: string;
    lastSignInTime: string;
  };
  customClaims: Record<string, unknown>;
}

export class MockFirestoreDb {
  private collections: Map<string, Map<string, Record<string, unknown>>> = new Map();

  collection(name: string): MockCollectionRef {
    if (!this.collections.has(name)) {
      this.collections.set(name, new Map());
    }
    return new MockCollectionRef(this, name);
  }

  doc(path: string): MockDocRef {
    const parts = path.split('/');
    const collection = parts[0] ?? '';
    const id = parts[1] ?? '';
    return new MockDocRef(this, collection, id);
  }

  clear(): void {
    this.collections.clear();
  }

  getCollectionData(name: string): Map<string, Record<string, unknown>> {
    return this.collections.get(name) ?? new Map();
  }
}

export class MockCollectionRef {
  constructor(
    private db: MockFirestoreDb,
    private name: string,
  ) {}

  doc(id: string): MockDocRef {
    return new MockDocRef(this.db, this.name, id);
  }

  add(data: Record<string, unknown>): { id: string } {
    const id = `mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const docs = this.db.getCollectionData(this.name);
    docs.set(id, { ...data, createdAt: new Date().toISOString() });
    return { id };
  }
}

export class MockDocRef {
  constructor(
    private db: MockFirestoreDb,
    private collectionName: string,
    private id: string,
  ) {}

  async get(): Promise<MockDocumentSnapshot> {
    const docs = this.db.getCollectionData(this.collectionName);
    const data = docs.get(this.id);
    return new MockDocumentSnapshot(this.id, data ?? null);
  }

  async set(data: Record<string, unknown>, options?: { merge?: boolean }): Promise<void> {
    const docs = this.db.getCollectionData(this.collectionName);
    const existing = docs.get(this.id);

    if (options?.merge && existing) {
      docs.set(this.id, { ...existing, ...data, updatedAt: new Date().toISOString() });
    } else {
      docs.set(this.id, { ...data, createdAt: new Date().toISOString() });
    }
  }

  async update(data: Record<string, unknown>): Promise<void> {
    const docs = this.db.getCollectionData(this.collectionName);
    const existing = docs.get(this.id);

    if (!existing) {
      throw new Error(`Document ${this.id} not found`);
    }

    docs.set(this.id, { ...existing, ...data, updatedAt: new Date().toISOString() });
  }

  async delete(): Promise<void> {
    const docs = this.db.getCollectionData(this.collectionName);
    docs.delete(this.id);
  }
}

export class MockDocumentSnapshot {
  constructor(
    public id: string,
    private _data: Record<string, unknown> | null,
  ) {}

  exists(): boolean {
    return this._data !== null;
  }

  data(): Record<string, unknown> | undefined {
    return this._data ?? undefined;
  }
}

export class MockAuth {
  private users: Map<string, MockFirebaseUser> = new Map();
  private currentUser: MockFirebaseUser | null = null;

  async createUserWithEmailAndPassword(email: string, _password: string): Promise<{ user: MockFirebaseUser }> {
    const uid = `mock-uid-${Date.now()}`;
    const user: MockFirebaseUser = {
      uid,
      email,
      displayName: null,
      emailVerified: false,
      phoneNumber: null,
      photoURL: null,
      disabled: false,
      metadata: {
        creationTime: new Date().toISOString(),
        lastSignInTime: new Date().toISOString(),
      },
      customClaims: {},
    };
    this.users.set(uid, user);
    this.currentUser = user;
    return { user };
  }

  async signInWithEmailAndPassword(email: string, _password: string): Promise<{ user: MockFirebaseUser }> {
    const user = Array.from(this.users.values()).find((u) => u.email === email);
    if (!user) {
      throw new Error('User not found');
    }
    this.currentUser = user;
    return { user };
  }

  async signOut(): Promise<void> {
    this.currentUser = null;
  }

  getCurrentUser(): MockFirebaseUser | null {
    return this.currentUser;
  }

  async setCustomClaims(uid: string, claims: Record<string, unknown>): Promise<void> {
    const user = this.users.get(uid);
    if (user) {
      user.customClaims = { ...user.customClaims, ...claims };
    }
  }

  clear(): void {
    this.users.clear();
    this.currentUser = null;
  }
}

export class MockAppCheck {
  private tokens: Map<string, string> = new Map();

  async getToken(): Promise<{ token: string }> {
    const token = `mock-appcheck-${Date.now()}`;
    return { token };
  }

  async verifyToken(token: string): Promise<boolean> {
    return this.tokens.has(token) || token.startsWith('mock-appcheck-');
  }
}

export interface MockFirebaseAdmin {
  auth: MockAuth;
  firestore: MockFirestoreDb;
  appCheck: MockAppCheck;
}

export function createMockFirebase(): MockFirebaseAdmin {
  return {
    auth: new MockAuth(),
    firestore: new MockFirestoreDb(),
    appCheck: new MockAppCheck(),
  };
}

export function mockTimestamp(date: Date = new Date()): Timestamp {
  return date.toISOString();
}

export function mockId(prefix = 'mock'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
