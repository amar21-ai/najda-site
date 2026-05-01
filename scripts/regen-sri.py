"""
Recompute Subresource Integrity (SRI) hashes for the CDN scripts loaded
in index.html. Run this whenever you bump the pinned versions:

    python scripts/regen-sri.py

The script prints the integrity attributes you should paste into index.html.
It does NOT auto-edit index.html — pinning a version is a deliberate change
that deserves human eyes on the diff.

Why we pin: floating tags like @4 / @2 will silently pick up new releases,
which would break the SRI check (script downloads OK but hash mismatch =
browser refuses to execute = your site stops working). So pinning + SRI
is an all-or-nothing pair.
"""
import urllib.request
import json
import hashlib
import base64
import sys


def resolve_version(spec):
    """Ask jsdelivr what version a tag like '@emailjs/browser@4' resolves to."""
    url = f"https://data.jsdelivr.com/v1/package/resolve/npm/{spec}"
    with urllib.request.urlopen(url, timeout=10) as r:
        return json.loads(r.read())["version"]


def compute_sri(url):
    """Download the file at url, return ('sha384-<base64>', size_in_bytes)."""
    with urllib.request.urlopen(url, timeout=30) as r:
        body = r.read()
    h = hashlib.sha384(body).digest()
    return f"sha384-{base64.b64encode(h).decode()}", len(body)


# ─────────────────────────────────────────────────────────────────────────
# Edit this list when you want to recompute hashes for a different version,
# or add a new pinned CDN script.
# ─────────────────────────────────────────────────────────────────────────
SCRIPTS = [
    {
        "name":      "EmailJS",
        "spec":      "@emailjs/browser@4",   # major-only — script asks jsdelivr
                                              # what that resolves to today
        "path":      "dist/email.min.js",
    },
    {
        "name":      "Supabase JS",
        "spec":      "@supabase/supabase-js@2",
        "path":      "dist/umd/supabase.min.js",
    },
]


def main():
    print()
    for s in SCRIPTS:
        try:
            version = resolve_version(s["spec"])
        except Exception as e:
            print(f"!! Could not resolve {s['spec']}: {e}")
            continue

        # Build the pinned URL using the resolved version
        pkg = s["spec"].rsplit("@", 1)[0]    # strip the @major
        url = f"https://cdn.jsdelivr.net/npm/{pkg}@{version}/{s['path']}"

        try:
            sri, size = compute_sri(url)
        except Exception as e:
            print(f"!! Could not fetch {url}: {e}")
            continue

        print(f"{s['name']}  ({size:>7,} bytes)")
        print(f"  src:       {url}")
        print(f"  integrity: {sri}")
        print()
        print("  Paste into index.html as:")
        print(f'    <script')
        print(f'      src="{url}"')
        print(f'      integrity="{sri}"')
        print(f'      crossorigin="anonymous"')
        print(f'      referrerpolicy="no-referrer"></script>')
        print()
        print("─" * 78)
        print()


if __name__ == "__main__":
    main()
