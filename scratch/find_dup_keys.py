import re

with open('e:/Rail/frontend/src/utils/translations.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

in_ui = False
keys = {}
duplicates = []

for idx, line in enumerate(lines, 1):
    if 'export const translations:' in line:
        in_ui = True
        continue
    if in_ui and line.strip() == '};':
        in_ui = False
        break
    if in_ui:
        m = re.match(r'^\s*([a-zA-Z0-9_]+)\s*:\s*\{', line)
        if m:
            key = m.group(1)
            if key in keys:
                duplicates.append((key, keys[key], idx))
            else:
                keys[key] = idx

print(f"Total keys: {len(keys)}")
print(f"Duplicates count: {len(duplicates)}")
for k, orig, dup in duplicates:
    print(f"Key '{k}': original line {orig}, duplicate line {dup}")
