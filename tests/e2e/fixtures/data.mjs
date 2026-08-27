/**
 * Fixture data for the end-to-end tests: a timed-text transcript in YouTube's
 * `fmt=json3` shape, plus the other small responses the mock watch page needs.
 *
 * The captions are chosen to exercise the search rules specifically:
 *   - "pointers." and "Pointer" differ in case and in trailing punctuation,
 *     which normal search must ignore and Perfect Search must respect;
 *   - "(the hard way)" contains parentheses;
 *   - one caption contains no match at all.
 */

const cue = (startMs, durationMs, text) => ({
  tStartMs: startMs,
  dDurationMs: durationMs,
  segs: [{ utf8: text }],
});

export const TRANSCRIPT_JSON3 = {
  events: [
    cue(0, 4000, 'Welcome to this course on C++.'),
    cue(5000, 4000, 'We will start with the basics.'),
    cue(1_800_500, 4500, 'A variable is a named box for a value.'),
    cue(3_600_250, 5000, 'I love pointers.'),
    cue(3_640_370, 4000, 'A Pointer is just an address.'),
    cue(3_700_000, 4000, 'Programming in C++ (the hard way).'),
    cue(5_400_000, 4000, 'That is everything for today.'),
  ],
};

export const VIDEO_ID = 'kolveenTest';
export const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
export const DURATION = 7200;
