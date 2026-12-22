# The watch-build benchmark

Different AI models build the same 3D watch from the same brief, and a reviewer scores the results the same way each
time. This page is for whoever runs it. The builder doesn't read it: the brief tells it everything it may know.

The first benchmark is `op41`: the Rolex Oyster Perpetual 41, green dial, ref. 124300-0005.

| What | Where |
|---|---|
| The brief, word for word the same for every model | `benchmarks/op41/brief.md` |
| The reference photos (addresses and checksums) and the ten camera views | `benchmarks/op41/set.json` |
| The versions, each with the checksums of what it froze | `benchmarks/op41/version.json` |
| The tool: fill in the brief, fetch the photos, photograph a build, freeze a version | `tools/benchmark.mjs` |
| The results, which the Benchmarks page reads | `site/data/benchmarks.json` |
| The one build the main watch list shows | `WBMFeatured` in `site/watches.js` |

## What is fixed, and why

- **The brief.** Only five blanks: model name, slug, branch, port, pictures folder. It gives the watch's main sizes and
  seven faults seen in earlier builds here. Every model gets the same hints, so none has to find out alone what an
  earlier one was told in review. It doesn't say how to fix them.
- **The method.** `docs/watch3d-playbook.md`, frozen with the brief.
- **The photos.** The builder and the reviewer use the same ten. The builder is given them because the test is of
  building a watch, not of which shops let an agent in that day. They are other people's pictures, so the repository
  holds only their addresses and checksums. The local copy is `~/Pictures/watch3d/benchmark/op41/ref/`; keep it, since
  addresses die.
- **The cameras.** Ten views set by number. The playbook's own six named views aren't used for scoring, because a build
  may move them.

**Versions.** The current version is v2 (v1 had no run). A change to the brief, `set.json` or the playbook makes a new version, and
results are only compared within one. `node tools/data.mjs --check` fails when one of the three changes without it:

```sh
node tools/benchmark.mjs freeze op41 v2 2027-01-31
```

Then, in `site/data/benchmarks.json`, set the benchmark's `version` to `v2`, add a sentence for it under `versions`, and
run `node tools/data.mjs`. Playbook edits therefore belong between runs, a few at a time. The shared kit is not frozen:
it changes with every new watch. Compare runs closely only when they started from nearly the same `main`.

`v0` is the two builds made before any of this was fixed, on a shorter brief. `v0.1` is the two 5.6 builds, on a brief
close to v1 with a list of earlier faults.

## Run a model

Pick a slug (lower-case letters and digits, such as `opus56`), a free port and a pictures folder. From an up-to-date
`main`:

```sh
P=/home/gray/Pictures/watch3d/op41-opus56
node tools/benchmark.mjs brief op41 --model 'Claude Opus 5.6' --slug opus56 --branch sporaktu/op41-opus56 --port 8801 --pictures $P
node tools/benchmark.mjs refs op41 $P/ref
orca orchestration worker-start --spec-file $P/brief.md --worktree new-top-level \
  --repo <repo selector> --base-branch origin/main --name op41-opus56 \
  --agent claude --model claude-opus-5-6 --effort xhigh --task-title 'op41 benchmark: Claude Opus 5.6'
date -Is | tee $P/start.txt
```

- Agent, model and effort are the only things that change between runs, and all three are recorded. Use the highest
  effort the agent offers short of a multi-agent mode, and write down its own name for it.
- On this machine a bare `orca` is the screen reader. Use `~/.config/orca/linux-orca-cli-shim/orca`.
- Send nothing else. If the builder asks a question, answer "decide, and note it in NOTES.md" and put the question in
  the run's notes. If you had to give a real hint, say so there too: the run is then not a clean one.
- **Stalled** means no output and no commit for 20 minutes. Prod it once with "continue". If that fails, restart it in
  the same workspace with the same brief. Count each prod in `stalls` and each restart in `restarts`; the clock keeps
  running.

## Review

Start the clock at `start.txt`. The first submission is the opening of the pull request.

1. Write down the time and the head commit. That commit is `commits.first`.
2. Check it out in a worktree of your own, serve it, and photograph it:

   ```sh
   node tools/serve.mjs <worktree>/site 8805
   node tools/benchmark.mjs shots op41 http://127.0.0.1:8805/ oyster-perpetual-41-opus56 $P/first $P/ref
   ```

   `$P/first/pairs/` has each photo beside the build. `measures.json` has the triangles, draw calls, warnings and load
   time. Look at `renderer` in it: a build drawn in software looks darker and loads slower, so never compare it with
   one drawn by the graphics card.
3. Score all ten parts (below) before writing any fix. These are the `first` scores, and they don't change afterwards.
4. Send one numbered list. Each point names the view, what the photo shows and what the build shows. Say what is wrong,
   not how to fix it: "in `profile`, the flank is nearly black; in the photo it is as light as the bezel".
5. When the builder says the round is done, shoot again into `$P/round-1`, `$P/round-2` and so on.

**Stop** when every part is 4 or more and branding is 5, or after **four** rounds. Four, because the two v0 runs took
three and four, and past that the reviewer is doing the building. Then score all ten parts again as `final` from the last
commit, `commits.final`. The end of the clock is that last push. A round is one list sent, however long.

Score from the build's own commits, not from the site: shared parts can be improved after a build merges.

## Scores

The part scores are **a reviewer's judgement**, made by eye against photos. They are not measurements, two reviewers
will differ by a point here and there, and a gap of two or three in the total means little. The times, counts and load
time are measured. Have the same reviewer score every run of a version where possible, and put the name in `scoredBy`.

| Score | Means |
|---|---|
| 0 | missing, or not recognisable |
| 1 | there, but wrong in kind: the wrong shape or the wrong part |
| 2 | right in kind, wrong at a glance from a normal distance |
| 3 | right at a glance, with a fault you see when you look for it |
| 4 | right beside the photo, with small faults only close up |
| 5 | no fault found beside the photo |

| Part (`id`) | Look at | In views |
|---|---|---|
| Bezel (`bezel`) | smooth and domed, polished, bright all round, no dark inner line | front, three-quarter, low |
| Dial and print (`dial`) | green, gloss, markers, minute track, each line of print | front, dial, rehaut |
| Hands (`hands`) | shape, length, width, the seconds hand's tail | front, dial |
| Rehaut (`rehaut`) | depth, engraving there and faint enough | rehaut |
| Crown (`crown`) | size, fluting, coronet, how it sits on the case | crown, low, three-quarter, profile |
| Case (`case`) | lugs, flanks, thickness, the back | low, profile, three-quarter, back |
| Bracelet shape and drape (`bracelet`) | rounded links, taper, an even curve, no humps | three-quarter, profile, back |
| Clasp (`clasp`) | cover, raised coronet, how it meets the links | clasp |
| Lume (`lume`) | what glows, and only that | lume |
| Branding accuracy (`branding`) | every logo and word, spelled right and in place | front, dial, crown, rehaut, clasp |

The total is out of 50 and shows only when all ten parts are scored. The page orders runs by final total, then by total
time; unscored runs come last.

## Record it

Each run is one record in `runs` in `site/data/benchmarks.json`. `null`, or leaving the field out, means unknown and
shows as "not recorded". Don't guess a number. List the ones that are rough in `approx`.

| Field | What |
|---|---|
| `id`, `benchmark`, `watch` | a name for the run; `op41`; the watch's id in `site/watches.js` |
| `model`, `agent`, `effort` | the model as in the watch's `builtBy`; the program that ran it; its effort level |
| `brief` | the version it ran on |
| `date`, `pr`, `commits` | the day it started; the pull request; `{"first": "...", "final": "..."}` |
| `firstPrMinutes`, `totalMinutes` | from the start to the first submission; from the start to the last push |
| `fixRounds`, `stalls`, `restarts` | counts; 0 when you watched and there were none |
| `triangles`, `drawCalls`, `warnings`, `loadSeconds` | from the last `measures.json` |
| `scores`, `scoredBy` | below |
| `notes`, `faults` | plain sentences; the faults still there at the end |

Scores go in `scores`, under `first` and `final`, one number per part. Give `scoredBy` at the same time:

```json
"scores": {
 "first": {"bezel": 3, "dial": 4, "hands": 4, "rehaut": 2, "crown": 3, "case": 3, "bracelet": 2, "clasp": 3, "lume": 4, "branding": 4},
 "final": {"bezel": 4, "dial": 5, "hands": 4, "rehaut": 4, "crown": 4, "case": 4, "bracelet": 4, "clasp": 4, "lume": 5, "branding": 5}
},
"scoredBy": "Devy",
```

(Those numbers only show the format.) Then run `node tools/data.mjs`. It checks that the watch exists and was built by
that model, and that every field and score is one it knows. CI runs the same check.

The two v0 runs have no scores yet. To score them, check out the commits in their records and follow steps 2 and 3.

## Add the two 5.6 builds

Their pull requests register the watch the older way. Merge `main` into each branch, keep both sides in
`site/watches.js`, and make two one-line changes. For the Opus build:

1. In `site/watches.js`, add the benchmark to its row:

   ```js
   { face: 'Green lacquer, paired batons, Opus 5.6', id: 'oyster-perpetual-41-opus56', name: 'Rolex Oyster Perpetual 41 (Claude Opus 5.6 build)', builtBy: 'Claude Opus 5.6', benchmark: 'op41' },
   ```

2. In `site/data/benchmarks.json`, add its record as the first line in `runs`:

   ```json
   {"id": "op41-claude-opus-56", "benchmark": "op41", "watch": "oyster-perpetual-41-opus56", "model": "Claude Opus 5.6", "agent": "claude", "effort": "extra high", "brief": "v0.1", "date": "2026-12-21", "pr": 75},
   ```

For the Sonnet build, add `, benchmark: 'op41'` to the end of its row in the same way, and this record. Add `"pr"` once it
has a number:

```json
{"id": "op41-claude-sonnet-56", "benchmark": "op41", "watch": "oyster-perpetual-41-sonnet56", "model": "Claude Sonnet 5.6", "agent": "claude", "effort": "extra high", "brief": "v0.1", "date": "2026-12-21"},
```

Check the effort and date against how each was started. Then run `node tools/data.mjs && node tools/embeds.mjs --pages`
and commit what they write. Everything not in the record shows as not recorded until it is filled in.

Merging either branch after this one gives conflicts in four files, because they changed neighbouring lines:

- `site/watches.js`: keep the rows from `main` and add the branch's one new row, with `benchmark: 'op41'`.
- `README.md`: keep the text from `main` and raise the two counts (watches built in full 3D, dial designs) by one.
- `site/data/releases.json`: keep both entries, the higher id first.
- `site/data/index.json`: take either side; `node tools/data.mjs` writes it again.

This was tried on a copy with pull request 75 as it stood on 21 December 2026, and both checks passed.

## Change the featured build

The main watch list and the random pick show one build of each benchmark. In `site/watches.js`, change one id:

```js
window.WBMFeatured = { op41: 'oyster-perpetual-41-opus56', other: 'datejust-36-126233' };
```

Nothing has to be rebuilt. The build takes the plain name, "Rolex Oyster Perpetual 41", with its model in the caption;
the one it replaces moves to the Benchmarks page and keeps its address.

## Another benchmark

Make `benchmarks/<name>/` with its own `brief.md` and `set.json`, freeze its v1, add a row to `benchmarks` in
`site/data/benchmarks.json` with that `version`, and give its watches `benchmark: '<name>'`.
