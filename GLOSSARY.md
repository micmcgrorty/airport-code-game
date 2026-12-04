# Airport Code Hunt

A game of spotting three letters out in the world that make an airport code, photographing them, and scoring points by how obscure the airport is.

## Language

### A turn

**Turn**:
One attempt to record a sighting, from snapping a photo to recording it or starting over.
_Avoid_: round, go, scan (for the whole attempt)

**Stage**:
Where a turn is: snapping, cropping, reading, confirming, unreadable or scored.
_Avoid_: step, screen, state

**Photo**:
The picture the player snaps for a turn.
_Avoid_: image, picture, snap

**Crop**:
The part of the photo the player boxes tightly around the three letters.
_Avoid_: selection, cut-out

### Reading the letters

**Cleaned crop**:
The crop as the reader sees it: scaled, black and white, dark letters on light, stood upright if they slant, with a white margin.
_Avoid_: processed image, OCR image

**Reader**:
What reads the letters in a cleaned crop. It has to load before the first scan, so it can be unavailable.
_Avoid_: OCR, Tesseract, worker

**Scan**:
Cleaning up one crop and reading its letters, which ends in a guess or in the crop being unreadable.
_Avoid_: read (for the whole scan), recognition

**Guess**:
What a scan says about a crop: an airport code, or why the letters read aren't one (too long, too short, several words, no letters).
_Avoid_: result, reading, OCR text

**Unreadable crop**:
A crop the reader failed on altogether, as opposed to one whose letters it read but which don't make a code.
_Avoid_: bad crop, failed scan

### Airports and scoring

**Airport code**:
Three letters A–Z that are the IATA code of an airport that isn't closed.
_Avoid_: IATA, code word

**Tier**:
How obscure an airport is, from its type and whether it has scheduled airline service. A tier sets the points.
_Avoid_: category, level, rank

**Points**:
What one sighting scores, fixed by its airport's tier when it's recorded.
_Avoid_: score (for one sighting)

**Sighting**:
One recorded spotting of an airport code, keeping the points it scored then and a thumbnail of its crop.
_Avoid_: catch, find, capture

**Collection**:
Every sighting the player has recorded, grouped by airport.
_Avoid_: history, log, list

**Score**:
The total points of the player's collection.
_Avoid_: total, points (for the total)
