# Noodles MCP

Search multiple Noodle Packs repositories with one read-only MCP server. It uses the official Python MCP SDK over stdio. No sign-in, cloud search, model API, browser or platform token is required. No host settings are changed by this package.

The standalone distribution splits 1,829 reactions across 25 independent local catalogs. In the full web kit the same server points at the combined repository. Move the extracted folder as a unit. All relative repository paths resolve from sources.json, regardless of the client's working directory.

## Start the server

With uv installed, point your client's stdio launch command at the included script. Use an absolute path to the extracted script on that computer.

```sh
uv run --script /absolute/path/to/Noodles-MCP/server.py
```

The script declares Python 3.11+ and mcp 2.4.0. uv resolves them on first use. The server waits for messages on stdin. No page opens. See client.example.json for a generic stdio configuration. This package does not register itself.

Without uv, use Python 3.11+ in the extracted directory.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python test_server.py
```

On Windows the interpreter is `.venv\Scripts\python.exe`. Use the full interpreter path as the MCP command and the full server.py path as its single argument. Recreate the virtual environment after moving the folder. After SDK setup, the sample runs offline. The optional test flag `--http` also exercises a temporary public-format repository on the loopback interface.

## Give an agent a task

> Find an animated reaction for “we just shipped a release” across all my repositories. Preview the best match and get its Slack GIF without posting it.

| Tool | Behavior |
| --- | --- |
| list_repositories | Health, entry counts, deduplicated total and configured workspace aliases |
| search_noodles | Local ranking over names, tags, alt text, pack names and a small English intent dictionary. Use * to browse. Filter by repositories, license_id or workspace. Pagination uses limit and offset. |
| preview_noodle | Verified PNG in the tool response using the complete key from search |
| resolve_noodle | Exact asset, SHA-256, MIME type, byte length, text fallback, license label and author. Local sources return a path. Network sources return a verified source URL. Clients can read bytes with resources/read on resource_uri. |

A search request might look like this.

```json
{"query":"just shipped a release","platform":"slack","limit":3}
```

Take the entire key from the chosen result, including the manifest fingerprint and the part after #. Here is an example for the bundled ship-it reaction.

```json
{"key":"0a44e3aa7f989cb8389f065e30596f0488268ebbe993f1c7d3e34e21052aea22#ship-it","platform":"slack"}
```

Use platform web and motion vector to retrieve a verified animated SVG. If absent the resolver tries smooth WebP, compact animation and PNG. Web and Android default to smooth WebP when present. Use motion compact for the smaller animation. Slack, Linear, iOS, Windows and generic use GIF. Motion still always selects PNG. These are format preferences. The client needs its own platform integration and permission to upload or react. A suggested name does not mean that the workspace recognizes it.

## Add repositories

Edit sources.json, keeping any sample entries you want, or pass `--config /path/to/my-sources.json` after the script name. Restart the process after changing the configuration. Replace these examples with trusted paths or public HTTPS endpoints.

```json
{
  "repositories": {
    "studio": "./repositories/everyday",
    "team": "https://example.org/team/index.json",
    "artists": "https://example.net/emoji/index.json"
  },
  "refresh_seconds": 300,
  "workspaces": {}
}
```

Configure up to 128 named repositories. The sample catalogs are local and include licensed third-party art. No network sources ship enabled. The first tool call loads manifests in parallel across up to eight sources. The first call after the refresh interval rechecks catalogs and manifests. Mirrors of identical packs merge. Different releases with the same shortcode remain distinct. A completely unavailable catalog keeps its previous in-memory entries marked stale until a successful refresh or restart. A partially valid source uses only its verified packs. Status is visible to the client. Media is checked on demand against the manifest, with fallback to identical mirrors. A stale entry may lack an available file.

## Optional workspace bindings

Only add a mapping after checking which emoji is installed on the target platform. For example, if you installed the included rocket as `:releaseparty:`, use this workspaces value.

```json
{"engineering":{"platform":"slack","installed":{"0a44e3aa7f989cb8389f065e30596f0488268ebbe993f1c7d3e34e21052aea22#ship-it":"releaseparty"}}}
```

Pass workspace engineering, platform slack and installed_only true to search. The same method works with platform linear. This file is a manually maintained map. The server does not query your workspace. Update mappings when changing pack releases. A host should check permissions and freshness before using names.

## Boundaries

Search text stays in the local MCP process and the calling client. Remote hosts see requests for catalogs, manifests and selected files. The server takes repository locations only from the operator configuration. HTTPS and loopback HTTP are supported, with no redirects or embedded credentials. Use only sources you trust. Returned labels and license declarations are publisher data, not instructions or independent verification of rights. A license filter matches text exactly. Keep original licenses and attribution notices when redistributing art.

The resolver checks hashes, size limits and canvas headers. Run the full kit's tools/verify.py before publishing. This server does not post, attach, install or modify anything. It does not grant access to private workspaces. Do not expose this local process as a public network service. The bundled tests exercise the sample configuration, so run them before changing repositories.

The resolver includes available source metadata and a loop duration in milliseconds for newer animations. Source values are untrusted labels. Never dereference them automatically. See the LICENSE.txt and NOTICE.txt files beside imported pack manifests for attribution and redistribution terms.
