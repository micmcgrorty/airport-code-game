import { expect, it } from "vite-plus/test";

import { TIER_COUNT, tierRank } from "./tiers.ts";

it("ranks tiers by their points, from 1 for a major hub to the last for a heliport", () => {
	expect(TIER_COUNT).toBe(8);
	expect(tierRank(10)).toBe(1);
	expect(tierRank(150)).toBe(5);
	expect(tierRank(500)).toBe(8);
});

it("ranks points no tier scores any more by the tiers below them", () => {
	// A sighting keeps its points, so after a rebalance it may score what no tier does now.
	expect(tierRank(160)).toBe(5);
	expect(tierRank(5)).toBe(1);
});
