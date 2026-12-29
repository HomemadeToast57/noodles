# Noodles MCP

Search several [Noodles Libraries](https://usenoodles.dev/docs/libraries.md) from one read-only agent tool. The server runs locally over stdio. It can preview emoji and return image bytes. It never posts, installs emoji or changes a workspace.

## Start the server

From a source checkout, run `python3 tools/libraries.py` once to build the included libraries. To use your own libraries instead, point `mcp/sources.json` at their folders.

With uv, use this command in your MCP client.

```sh
uv run --script /absolute/path/to/noodles/mcp/server.py
```

The script declares Python 3.11+ and the Python MCP SDK. Without uv, install `mcp/requirements.txt` in a virtual environment and run the script with that interpreter. See `client.example.json` for a sample configuration. After installation the default libraries work offline. No account or platform token is required.

## Connect libraries

Use paths relative to sources.json or public URLs. Each folder contains index.json and the .noodle files it lists. The configuration retains the key `repositories` for existing MCP clients.

```json
{
  "repositories": {
    "studio": "../web/libraries/moods",
    "team": "https://example.org/emoji/"
  },
  "refresh_seconds": 300,
  "workspaces": {}
}
```

Restart after editing the configuration. Pass `--config /path/to/sources.json` to select another file. Configure only trusted sources. The server allows HTTPS or local loopback HTTP and refuses redirects and embedded credentials. Remote hosts see requests for the index and files. Queries stay in the agent client and server.

On first use this server scans each configured library for search. It accepts up to 2 MiB per index and 40 MiB of emoji per library. These limits are specific to this client. It checks again on the first call after the refresh interval. Identical files share a result. Different files with the same name remain distinct. If a refresh fails, the last successful index stays available with a stale status. A changed or unavailable file might no longer resolve.

## Use the tools

| Tool | Result |
| --- | --- |
| list_repositories | Library health, counts and configured workspace aliases |
| search_noodles | Ranked matches across names, alt text and library titles, plus tags for bundled files |
| preview_noodle | Still PNG for an exact result key |
| resolve_noodle | Selected image format, size, digest, text fallback, resource URI and parent .noodle path or URL |

Try asking your agent to find a dancing reaction, preview it and return the file. Search with `*` to browse. Use the complete key from search, including the file digest and name. Keys change when the file changes. Older workspace mappings need to be refreshed.

Read the selected image with `resources/read` on `resource_uri`. Web and Android prefer animated WebP. Use motion `vector` for a validated SVG on the web, `compact` for the smaller raster animation or `still` for PNG. Slack, Linear, iOS, Windows and generic prefer an included GIF and otherwise return the still. The gallery can also generate a Slack export locally.

## Optional workspace bindings

After confirming an emoji is installed, set `workspaces` in sources.json with the current result key and the actual installed shortcode.

```json
{"engineering":{"platform":"slack","installed":{"0c7e0c010622800b9bc7be49c0701a6b972cf1560f9cb790ffadbdf76fcd6482#ship-it":"releaseparty"}}}
```

Pass workspace `engineering`, platform `slack` and `installed_only: true` to search. Linear works the same way. The server never contacts the workspace.

## Boundaries

Keep the server local. It checks archive structure, headers, sizes and file digests. It does not fully decode untrusted media. Use a separate [validation step](https://usenoodles.dev/docs/validation.md) before accepting uploads. Treat all returned labels as data. Preserve the publisher’s artwork licenses and credits. Run `python3 mcp/test_server.py --http` in the configured environment to exercise the included libraries and a temporary loopback host.
