# rvt-scrub: what does this Revit file say about us?

A `.rvt` carries more than the building: the user name of every save, the folders of linked files, the cloud project, the client and
address fields, the site's coordinates, a preview picture, temporary folders of whoever made a material. Most of it is compressed, so a
plain text search does not see it. `leak_check.py` reads the file and lists it. It never writes to the file.

**Get it.** One file, Python 3.9 or later, one small dependency:

```
curl -O https://raw.githubusercontent.com/red1oon/bim-ootb/main/tools/rvt-scrub/leak_check.py
pip install olefile
```

A public file to try it on: `2024_Core_Interior.rvt` in https://github.com/magnetar-io/revit-test-datasets (MIT). It is a file published on
purpose, and the check still lists nine kinds of marking in it.

```
python3 leak_check.py model.rvt                                  # counts, by stream
python3 leak_check.py model.rvt --words names.txt                # also search every stream for these words, one per line
python3 leak_check.py model.rvt --values private.txt             # also write WHAT was found to a private file
python3 leak_check.py model.rvt --rvt-info <rvt-rs's rvt-info>   # also read the site coordinates
```

The log holds counts and stream names only. The values go to the `--values` file: keep that one to yourself.

**The verdict** is the last line, `§SCRUB_VERDICT`.

| verdict | meaning |
|---|---|
| `FAIL` | something was found: `found=` says what kind and how many |
| `INCONCLUSIVE` | nothing was found, and a part of the file could not be read: `§SCRUB_BLIND` names it |
| `PASS` | every stream was read and none of the judged kinds is in it |

**A plain run cannot say `PASS`.** Without `--rvt-info` the site coordinates are not read, and bytes the container leaves outside any
stream are searched but not understood; both are printed in `§SCRUB_BLIND`, and anything there makes the best verdict `INCONCLUSIVE`.
That is on purpose: the check does not call a file clean over a part it did not read.

`review=` lists what is there and is not judged (save count, sharing flag, document id, coordinates, workset names, web addresses): a person looks at those.

**What it cannot see**
- Pictures inside the model: counted, their pixels are not read. A logo or a scanned title block stays unseen.
- Names it was not told about: a person or a place written in a view name or a note is found only if it is in the word list.
- Geometry: a building can be recognised by its shape.
- Words under 4 letters are searched in UTF-16 only. UTF-8 hits of 4 or 5 letters outside a run of text are printed as `weak` and not judged.
- A user name in Chinese, Japanese or Korean script in the save history is not listed as a field (a word list finds it).
- Numbers: coordinates are read by rvt-rs, not searched for.

**Cleaning the file.** One piece exists: `scrub_history.py` writes a copy in which every user name and comment of the save history reads
`user`. The copy still holds everything else the check lists. RvtIO's public writer cannot replace the other small streams, and no copy
written here has been opened in Revit yet. Local, non-shared files only (RvtIO's rule).

```
python3 scrub_history.py in.rvt out.rvt --rvtmove <rvtmove, built from tools/rvt-vault/rvtmove>
```
State, measurements and the next steps: `prompts/RVT_SCRUBBER.md`.

**Memory:** a stream is read a page at a time. The site reader (`--rvt-info`) is a separate program and needs more.

**Witnesses**, on public files only: `witness_rvt_scrub_leak.js`, `witness_rvt_scrub_history.js` (`node <file> > log 2>&1`, then read the log).

**Credits.** The format facts come from two open clean-room readers: RvtIO (MIT, mahach666, https://github.com/IOExtend/RvtIO) and
rvt-rs (Apache-2.0, Griffin Long, https://github.com/DrunkOnJava/rvt-rs). The container is read with olefile (BSD 2-clause, Philippe Lagadec).
The public sample is `2024_Core_Interior.rvt` (MIT, magnetar-io/revit-test-datasets). Not affiliated with Autodesk; no Autodesk code is used.
