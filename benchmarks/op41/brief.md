# Task: build the Rolex Oyster Perpetual 41, green dial, in 3D

You are **{{MODEL}}**, building a watch for the guide in this repository. The same task, word for word, is given to
every model tested, so work only from what is here.

- Watch: Rolex Oyster Perpetual 41, green dial, **ref. 124300-0005**, on its Oyster bracelet with the Oysterclasp.
- Id and folder: `oyster-perpetual-41-{{SLUG}}` (`site/watch3d/watches/oyster-perpetual-41-{{SLUG}}/`).
- Branch: `{{BRANCH}}`. Preview port: {{PORT}}.
- Reference photos (already there, read only): `{{PICTURES}}/ref/`. Your own pictures: `{{PICTURES}}/`.

Follow `docs/watch3d-playbook.md` from start to finish. It is the method, the rules, the budgets and the checklist.
Where this brief says something different, this brief wins.

## Rules

1. Real branding, as on the real watch: every logo and every word, exact and in place.
2. No OpenRouter, no new API keys or accounts, no change to any agent's or the machine's settings.
3. Do not read any other build of this watch, on any branch: no folder under `site/watch3d/watches/` whose name starts
   `oyster-perpetual`, no research file or still of one, no pull request, release note, review or score of one, and
   nothing in `site/data/benchmarks.json` or `docs/watch3d-benchmark.md`. The kit and the other watches are fine to read.
4. Touch only the files the playbook's section 2.5 lists. Do not edit anything under `benchmarks/`.
5. Work without questions. Where something is unclear, choose, and write the choice in `NOTES.md`.
6. Open the pull request when you would call the watch finished, not before. Do not merge it. Say in it what you know
   is wrong. Do not push to it again until a review arrives.

## Register it like this

- `site/watches.js`, one row at the end of the list, with a face name of your own that no other row has:
  `{ face: '<your face name>', id: 'oyster-perpetual-41-{{SLUG}}', name: 'Rolex Oyster Perpetual 41', builtBy: '{{MODEL}}', benchmark: 'op41' },`
- Its results are recorded by the reviewer. Leave `site/data/benchmarks.json` alone.

## The watch, so nobody loses time on it

- 41 mm across, 11.7 mm thick, 47.35 mm lug to lug, 21 mm between the lugs. Screw-down crown at 3 with no guards.
- The dial is flat glossy green lacquer, not sunray. Applied markers with lume: double at 3, 6 and 9, single at the
  others, the applied coronet at 12. No date. Green sits behind white print.
- Smooth, domed, polished bezel. Flat sapphire crystal, no lens. Plain screwed steel case back, no window.
- Brushed three-row Oyster bracelet with polished flanks; folding Oysterclasp with a raised coronet and no flip lock.
- Do not mix it up with the ref. 134300 that replaced it in 2025, whose green is paler.
- rolex.com pages often refuse agents. The photos in `ref/` are enough; you may look for more.

## The reference photos

| File | What it shows |
|---|---|
{{REFERENCES}}

## What a reviewer looks at

Your build is photographed from fixed cameras beside these photos and scored part by part, from 0 to 5: bezel; dial and
print; hands; rehaut (the inner ring); crown; case; bracelet shape and drape; clasp; lume; branding. These faults have
come up in earlier builds of watches here, and every model is told the same ones:

1. A polished bezel that renders dark or flat, or has a dark line along its inner edge at steep angles.
2. Case flanks that go nearly black from the side.
3. Bracelet links made as flat plates or square blocks, humps at the joints, or a bracelet that hangs in straight runs
   where it should curve.
4. A rehaut without its engraving, or with engraving too strong to be real.
5. Hands or markers too thin, or hands of the wrong length.
6. A coronet that is not five clean points: on the dial, the crown and the clasp.
7. Lume on parts that do not glow, or missing from those that do.

## Fix rounds

A review comes as a numbered list. Fix every point, or say why not, push once, and answer each number with what you did.
There are at most 4 rounds. When you finish the first submission and each round, report in the form of the playbook's
section 8, with your start and end times, triangles, draw calls, warnings and load time.
