"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFirebaseConfig = createFirebaseConfig;
exports.createFirestoreStub = createFirestoreStub;
/**
 * Creates a Firebase config from environment values.
 *
 * @param projectId — Firebase project ID from env config.
 */
function createFirebaseConfig(projectId) {
    return Object.freeze({
        projectId,
        databaseURL: `https://${projectId}.firebaseio.com`,
        storageBucket: `${projectId}.appspot.com`,
    });
}
/**
 * Creates an in-memory Firestore stub backed by a `Map`.
 *
 * All methods are async to match the real Firestore SDK's promise-based
 * API, ensuring that callers use `await` and won't break when we
 * swap in the real implementation.
 */
function createFirestoreStub() {
    const store = new Map();
    return {
        async getZoneDensity(zone) {
            return store.get(zone) ?? null;
        },
        async setZoneDensity(zone, density) {
            store.set(zone, density);
        },
        async getAllZoneDensities() {
            return new Map(store);
        },
    };
}
//# sourceMappingURL=firebase.js.map