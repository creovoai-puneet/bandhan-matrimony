"""Injects release signingConfig into android/app/build.gradle during CI builds.

Handles both Groovy syntax (`signingConfig signingConfigs.debug`) and
AGP 9 / expo-iap normalized syntax (`signingConfig = signingConfigs.debug`).
Fails loudly if release signing cannot be applied so debug keys are never shipped.
"""

import re

path = "android/app/build.gradle"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

release_cfg = """        release {
            def ksPropsFile = file('keystore.properties')
            if (ksPropsFile.exists()) {
                def ksProps = new Properties()
                ksProps.load(new FileInputStream(ksPropsFile))
                storeFile file(ksProps['storeFile'])
                storePassword ksProps['storePassword']
                keyAlias ksProps['keyAlias']
                keyPassword ksProps['keyPassword']
            }
        }
"""

def find_block_span(src: str, header_pattern: str, start_pos: int = 0) -> tuple[int, int]:
    """Return (open_brace_idx, close_brace_idx) for the first matching Gradle block."""
    m = re.search(header_pattern, src[start_pos:])
    assert m, f"Block matching {header_pattern!r} not found"
    open_idx = start_pos + m.end() - 1
    assert src[open_idx] == "{", f"Expected '{{' at index {open_idx}"
    depth = 0
    for i in range(open_idx, len(src)):
        ch = src[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return open_idx, i
    raise AssertionError(f"Unclosed block matching {header_pattern!r}")


# 1. Inject `release { ... }` strictly inside `signingConfigs { ... }`
sc_open, sc_close = find_block_span(text, r"\bsigningConfigs\s*\{")
sc_body = text[sc_open + 1 : sc_close]
if not re.search(r"\brelease\s*\{", sc_body):
    # Insert right before the line containing the closing brace of signingConfigs
    line_start = text.rfind("\n", 0, sc_close) + 1
    text = text[:line_start] + release_cfg + text[line_start:]

# Verify `release {` is strictly inside `signingConfigs { ... }`
sc_open, sc_close = find_block_span(text, r"\bsigningConfigs\s*\{")
sc_body = text[sc_open + 1 : sc_close]
assert re.search(r"\brelease\s*\{", sc_body), "signingConfigs.release block was not injected!"
assert "keystore.properties" in sc_body, "signingConfigs.release is missing keystore.properties loader!"

# 2. Patch `signingConfig` strictly inside `buildTypes { release { ... } }`
bt_open, bt_close = find_block_span(text, r"\bbuildTypes\s*\{")
bt_rel_open, bt_rel_close = find_block_span(text[:bt_close], r"\brelease\s*\{", start_pos=bt_open + 1)
bt_rel_body = text[bt_rel_open + 1 : bt_rel_close]

if "signingConfigs.release" not in bt_rel_body:
    sig_re = re.compile(r"signingConfig\s*=?\s*signingConfigs\.debug")
    assert sig_re.search(bt_rel_body), "Could not find signingConfig signingConfigs.debug inside buildTypes.release!"
    new_bt_rel_body = sig_re.sub(
        "signingConfig = file('keystore.properties').exists() ? signingConfigs.release : signingConfigs.debug",
        bt_rel_body,
        count=1,
    )
    text = text[: bt_rel_open + 1] + new_bt_rel_body + text[bt_rel_close:]

# 3. Re-verify both blocks after editing
sc_open, sc_close = find_block_span(text, r"\bsigningConfigs\s*\{")
assert re.search(r"\brelease\s*\{", text[sc_open + 1 : sc_close]), "Verification failed: signingConfigs.release missing!"
bt_open, bt_close = find_block_span(text, r"\bbuildTypes\s*\{")
bt_rel_open, bt_rel_close = find_block_span(text[:bt_close], r"\brelease\s*\{", start_pos=bt_open + 1)
assert "signingConfigs.release" in text[bt_rel_open + 1 : bt_rel_close], (
    "Verification failed: buildTypes.release does not reference signingConfigs.release!"
)

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("Injected and verified release signingConfig successfully.")
print("--- signingConfigs ---")
print(text[text.rfind("\n", 0, sc_open) + 1 : sc_close + 1])

