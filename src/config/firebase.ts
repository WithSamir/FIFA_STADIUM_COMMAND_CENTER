/**
 * @fileoverview Firebase Configuration Stub
 *
 * Provides a typed Firebase configuration object and a mock Firestore
 * client for local development without requiring a live Firebase project.
 *
 * **Why stubs instead of real Firebase?** During development and testing,
 * we want deterministic behaviour without network dependencies. The
 * interface is designed so that swapping in the real Firebase Admin SDK
 * is a single-line change in the factory function.
 */

import { StadiumZone } from '../types/stadium.types';
import { CrowdDensity } from '../types/crowd.types';

/* ------------------------------------------------------------------ */
/*  Configuration                                                      */
/* ------------------------------------------------------------------ */

/**
 * Firebase project configuration.
 *
 * In production, these values come from the environment via `envConfig`.
 * The stub provides safe defaults for local development.
 */
export interface FirebaseConfig {
  readonly projectId: string;
  readonly databaseURL: string;
  readonly storageBucket: string;
}

/**
 * Creates a Firebase config from environment values.
 *
 * @param projectId — Firebase project ID from env config.
 */
export function createFirebaseConfig(projectId: string): FirebaseConfig {
  return Object.freeze({
    projectId,
    databaseURL: `https://${projectId}.firebaseio.com`,
    storageBucket: `${projectId}.appspot.com`,
  });
}

/* ------------------------------------------------------------------ */
/*  Firestore Stub                                                     */
/* ------------------------------------------------------------------ */

/**
 * Minimal Firestore interface for real-time zone density tracking.
 *
 * This stub stores data in a plain `Map` so that the crowd-intelligence
 * service can develop against a realistic interface without Firebase
 * network calls. The `Map` key is the `StadiumZone` enum value,
 * giving O(1) reads and writes.
 */
export interface FirestoreStub {
  /** Read the latest density data for a zone. */
  getZoneDensity(zone: StadiumZone): Promise<CrowdDensity | null>;
  /** Write updated density data for a zone. */
  setZoneDensity(zone: StadiumZone, density: CrowdDensity): Promise<void>;
  /** Read all zone densities for a stadium snapshot. */
  getAllZoneDensities(): Promise<Map<StadiumZone, CrowdDensity>>;
}

/**
 * Creates an in-memory Firestore stub backed by a `Map`.
 *
 * All methods are async to match the real Firestore SDK's promise-based
 * API, ensuring that callers use `await` and won't break when we
 * swap in the real implementation.
 */
export function createFirestoreStub(): FirestoreStub {
  const store = new Map<StadiumZone, CrowdDensity>();

  return {
    async getZoneDensity(zone: StadiumZone): Promise<CrowdDensity | null> {
      return store.get(zone) ?? null;
    },

    async setZoneDensity(zone: StadiumZone, density: CrowdDensity): Promise<void> {
      store.set(zone, density);
    },

    async getAllZoneDensities(): Promise<Map<StadiumZone, CrowdDensity>> {
      return new Map(store);
    },
  };
}
