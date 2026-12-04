import { idbStorage } from "./idb-storage.ts";
import { createSightings } from "./sightings.ts";

// The player's sightings, kept on this device.
export const sightings = createSightings(idbStorage());
