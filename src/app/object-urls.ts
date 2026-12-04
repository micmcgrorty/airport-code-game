import type { TurnPorts } from "./turn.ts";

// The turn's images as object URLs. The turn releases each one once it no longer shows it.
export const objectUrls: TurnPorts["images"] = {
	show: (image) => URL.createObjectURL(image),
	release: (url) => URL.revokeObjectURL(url),
};
