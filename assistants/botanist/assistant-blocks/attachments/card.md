# Intention card: attachments that cannot change unnoticed

An order can protect its own words and still name a file that somebody changes afterwards. This block closes that gap.

| Field | Content |
|---|---|
| **Who and why** | The Gardener hands over a task that points to files. The receiver must work with exactly these files. |
| **Must happen** | M1. `seal` gives for each named file its path and the SHA-256 of its bytes, in the order named. M2. `check` accepts a list when every file is there with exactly these bytes. M3. An empty list is allowed in both. |
| **Must never happen** | N1. A changed, missing or emptied file passes. N2. A path leaves the project folder: absolute, with `..`, or through a link. N3. The same file twice in one list. N4. A folder counts as a file. |
| **When in doubt** | D1. Error. The error names the path; it never shows content of the file. |
| **Examples** | Right: two files, sealed, checked. Wrong: one byte added after sealing. Borderline: an empty file that was already empty when sealed: accepted. |
| **Not part of it** | Copying files, judging their content, sending. |
| **Source** | A packet that seals its own text does not yet seal the files it names. |

**Interface:** `import { seal, check } from "<SUBJECT>"`. `seal(root, paths)` returns `[{path, sha256}]`. `check(root, list)` returns the list or throws; each entry has exactly these two fields, `sha256` is 64 small hexadecimal characters. `root` is an absolute folder. Paths are texts with `/`, relative to `root`, not empty, without `.` or `..` as a part and without `\`. Order of the list is the order given.

## Links and paths

1. A link anywhere below the root, also one that stays inside: error. 2. `sub//a.txt`: error. 3. The root itself may be a link.

## Paths on Windows

On Windows a path with a colon is an error: `a.txt::$DATA` is `a.txt` under a second name.
