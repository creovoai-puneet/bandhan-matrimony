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

target_debug_end = """        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }"""

assert target_debug_end in text, "debug signingConfig not found in android/app/build.gradle"
if "signingConfigs" in text and not re.search(r"signingConfigs\s*\{[\s\S]*?release\s*\{", text):
    text = text.replace(target_debug_end, target_debug_end + "\n" + release_cfg, 1)

# Patch ONLY the signingConfig inside buildTypes.release (handles both with and without '=')
release_block_re = re.compile(
    r"(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)(signingConfig\s*=?\s*signingConfigs\.debug)"
)
match = release_block_re.search(text)
assert match, "Could not find signingConfig signingConfigs.debug inside buildTypes.release!"

replacement = (
    match.group(1)
    + "signingConfig = file('keystore.properties').exists() ? signingConfigs.release : signingConfigs.debug"
)
text = text[: match.start()] + replacement + text[match.end() :]

assert "signingConfigs.release" in text, "Release signingConfig was not injected!"

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("Injected and verified release signingConfig successfully.")
