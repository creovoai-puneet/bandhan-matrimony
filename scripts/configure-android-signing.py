"""Injects release signingConfig into android/app/build.gradle during CI builds."""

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
text = text.replace(target_debug_end, target_debug_end + "\n" + release_cfg, 1)
text = text.replace(
    "signingConfig signingConfigs.debug\n            def enableShrinkResources",
    "signingConfig file('keystore.properties').exists() ? signingConfigs.release : signingConfigs.debug\n            def enableShrinkResources",
    1,
)

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("Injected release signingConfig successfully.")
