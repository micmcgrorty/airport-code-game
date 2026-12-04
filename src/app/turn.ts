// A photo the player took, with an object URL to show it by.
export type Photo = { blob: Blob; url: string };

// Where a turn is: snap → crop → … (see README "How a turn works").
export type Turn = { stage: "snapping" } | { stage: "cropping"; photo: Photo };

export type TurnAction = { type: "photo-taken"; photo: Photo } | { type: "retake" };

export function startTurn(): Turn {
	return { stage: "snapping" };
}

export function turnReducer(_turn: Turn, action: TurnAction): Turn {
	switch (action.type) {
		case "photo-taken":
			return { stage: "cropping", photo: action.photo };
		case "retake":
			return startTurn();
		default:
			return action satisfies never;
	}
}
