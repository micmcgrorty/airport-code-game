// An image the app holds in memory, with an object URL to show it by.
export type ImageFile = { blob: Blob; url: string };

// Where a turn is (see README "How a turn works"): snap a photo, crop it to the three letters,
// then read them.
export type Turn =
	| { stage: "snapping" }
	| { stage: "cropping"; photo: ImageFile }
	| { stage: "reading"; photo: ImageFile; crop: ImageFile };

export type TurnAction =
	| { type: "photo-taken"; photo: ImageFile }
	| { type: "retake" }
	| { type: "cropped"; crop: ImageFile };

export function startTurn(): Turn {
	return { stage: "snapping" };
}

export function turnReducer(turn: Turn, action: TurnAction): Turn {
	switch (action.type) {
		case "photo-taken":
			return { stage: "cropping", photo: action.photo };
		case "retake":
			return startTurn();
		case "cropped":
			return turn.stage === "cropping"
				? { stage: "reading", photo: turn.photo, crop: action.crop }
				: turn;
		default:
			return action satisfies never;
	}
}
