import os
import re

frontend_src = r'e:\Rail\frontend\src'
translations_file = os.path.join(frontend_src, 'utils', 'translations.ts')

with open(translations_file, 'r', encoding='utf-8') as f:
    trans_content = f.read()

# find all keys defined in translations.ts inside UI_TRANSLATIONS
defined_keys = set(re.findall(r'^\s*([a-zA-Z0-9_]+)\s*:\s*\{', trans_content, re.MULTILINE))
print(f'Total keys defined in translations.ts: {len(defined_keys)}')

# find all t('key', 'default'?) used in frontend/src
call_pattern = re.compile(r"""(?:[^a-zA-Z0-9_]|^)t\s*\(\s*['"]([a-zA-Z0-9_]+)['"]""")

used = {}
for root, dirs, files in os.walk(frontend_src):
    for file in files:
        if file.endswith(('.ts', '.tsx')) and file != 'translations.ts':
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            matches = call_pattern.findall(content)
            if 'Layout' in file:
                print(f'Matches in {file}: {matches}')
            for key in matches:
                if key not in used:
                    used[key] = []
                used[key].append(file)

print(f'Total keys called in frontend components: {len(used)}')
missing = {k: v for k, v in used.items() if k not in defined_keys}
print(f'Missing keys count: {len(missing)}')
for k, files in sorted(missing.items()):
    unique_files = list(set(files))
    print(f'{k} -> files: {unique_files}')
