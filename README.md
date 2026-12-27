# Torrent Lens

A private browser workbench for inspecting `.torrent` metadata and magnet links at
[CoolCode](https://coolcode.ca/torrentlens/). No tracker connections, peer connections,
payload downloads, API credentials or server are required.

<!-- coolcode:guide -->
Compare two versions of the same book. The 1907 Eaton’s catalogue takes 990.3 MB as zipped scans and 151.1 MB as a PDF. Switch to Anne of Green Gables, then open the file list to check the sizes. In the Eaton’s catalogue, each file has a spacer. Half of the listed entries are padding. Choose Weigh bytes, inspect the last piece of each file and compare the padding with a PDF of Anne of Green Gables. Drop a .torrent file to see its declared files, sizes, tracker addresses and exact infohashes. A magnet normally supplies only identifiers and hints; Torrent Lens does not fetch its missing file list. Filename warnings help you review metadata but are not a malware or authenticity verdict.
<!-- /coolcode:guide -->

## Reading the book comparison

The first chart uses the saved Internet Archive torrent entries named after the item ID with the suffixes `_jp2.zip` and `.pdf`. It compares their listed lengths before rounding (1 MB = 1,000,000 bytes). Both bars start at zero. Missing or empty files suppress the bars. Switching editions also changes the packing list below. Only this public example selection goes into the link.

## Use it

Choose a `.torrent` file, drag one onto the input, or paste a magnet link. The local
example is synthetic metadata for `readme.txt`, with an example.org tracker that is
never contacted. Filter filenames or show only flagged entries; download a JSON
report if you want to keep the result. Clear removes the current input and result.

- **v1:** SHA-1 of the original encoded `info` bytes, single/multifile layouts,
  declared payload and padding, private flag, piece length and piece-count checks.
- **v2:** SHA-256 of original encoded `info` bytes, file-tree layouts, piece-root
  presence/length warnings. Hybrid torrents show both hashes and compare layout totals.
- **Magnet:** hexadecimal/base32 v1 hashes and SHA-256 multihash v2 identifiers;
  display name/size are labelled unverified hints. Unsupported/conflicting hashes
  produce clear errors.
- **Review:** executable/script extensions, misleading double extensions, unsafe
  path components, bidi controls, Windows filename conflicts, duplicate/case-colliding
  paths and symbolic-link attributes.
- Tracker and web-seed URLs are inert text. Private tracker URLs may contain passkeys;
  inspect your report before sharing it.

Metadata can lie. The inspector does not scan payloads, verify publishers, validate
v2 Merkle piece layers, assess copyright status, establish seeder counts, or resolve
magnet metadata. Hashes identify the `info` dictionary, not every top-level field.

## Privacy and safety limits

A module Web Worker performs inspection and hashing. No files, links or reports are
sent to a server or retained in browser storage. The normal CoolCode aggregate
page-open counter receives the tool ID, never the file, magnet or report. The UI
uses text nodes for untrusted values. Hashing needs HTTPS or localhost.

The strict bencode parser rejects duplicate/out-of-order dictionary keys, noncanonical
integers, trailing bytes, truncation and unsupported metadata versions. It bounds
input bytes, recursion, metadata nodes and file counts. File sizes use integer
arithmetic, including values larger than JavaScript's safe Number range. Displayed
binary-unit sizes are abbreviated; exact byte counts remain in the JSON report.

## Canadian bookshelf

The three packing lists come from the Internet Archive. The 1907 [Eaton’s catalogue](https://archive.org/details/eatons190700eatouoft) and the 1910 [Society Blue Book](https://archive.org/details/bluebook191000dauuoft) were contributed by Toronto Public Library, Toronto Reference Library. [Anne of Green Gables](https://archive.org/details/anneofgreengable00mont_11), 1908, comes from the Fisher collection at the University of Toronto. The dates on the books differ from the torrent creation and observation dates. Each worked example identifies all three.

In the Eaton’s list the 21 entries with the padding flag account for 37,437,242 of 1,872,756,736 listed bytes. Compare the Anne PDF entry at 25,904,633 bytes. For each spacer, the cumulative end offset divides evenly by 2,097,152 bytes, the declared piece length. The inspector’s normal payload total excludes padding. These comparisons describe metadata. They do not measure actual network traffic. See [BEP 47](https://www.bittorrent.org/beps/bep_0047.html) for the padding flag.

To add another archival example, append a unique key, Internet Archive ID, button label, publication title, collection credit and year to a new row of `scripts/shelf.json`. Save the public items’ `https://archive.org/metadata/ID` and `https://archive.org/download/ID/ID_archive.torrent` into a temporary folder as `ID.json` and `ID.torrent`. Never open them in a peer client. Use the actual UTC check date and Node 24 in the following command.

```sh
node scripts/pack.mjs /path/to/metadata YYYY-MM-DD > /tmp/shelf.mjs
```

Review the result before replacing `web/editions.mjs`. The script uses the inspector itself, compares every non-padding length to the item listing and fails on unexpected flags. Anne’s compressed search text carries a reviewed .txt.gz double-extension warning. Only public names, attributes, sizes and provenance are in the extract. Keep older examples intact if an upstream file changes. Test, build and publish as below. The browser uses the included records without contacting the archive. Only following an external source link leaves the tool.

## Expand or customize

Edit `web/config.mjs` to change the local limits or file-list page size. Defaults:
16 MiB metadata, depth 64, 250,000 metadata nodes, 50,000 files, 100 rows per page,
100,000-character magnets. The UI worker also has a 20-second execution timeout in
`web/app.mjs`. Raising limits increases local memory/CPU use. The parser accepts any
valid file layout within those bounds; there is no catalogue or starter-item limit.

Change `fileFlags` in `web/model.mjs` to add a documented review rule. Add a meaningful
fixture/test for that rule. No data refresh or schedule is needed: push reviewed
source changes after the checks below.

## Develop and publish

Python 3.12+ and Node 24+ are sufficient; there are no app runtime packages.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

`dist/` is generated and ignored. `.github/workflows/pages.yml` checks unit tests,
builds offline, runs the updated Playwright browser check in CI and deploys successful
`main` builds to GitHub Pages. Set Pages' source to **GitHub Actions**. PRs do not deploy.
No CNAME is needed. The page uses relative asset paths and works under `/torrentlens/`.

`tool.json` is the reviewable catalogue record. Hub catalogue, Worker registry,
watchdog inventory and sitemap integration are managed separately; this app has
**no collector, no freshness timestamp and no scheduled refresh**. Do not interpret
its page build date as a source-data check.

## Sources and licence

Protocol references: [BEP 3](https://www.bittorrent.org/beps/bep_0003.html),
[BEP 9](https://www.bittorrent.org/beps/bep_0009.html),
[BEP 52](https://www.bittorrent.org/beps/bep_0052.html).
Application source: MIT; see `LICENSE`.
