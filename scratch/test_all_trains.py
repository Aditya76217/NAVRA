import re

with open(r'e:\Rail\backend\app\services\train_service.py', 'r', encoding='utf-8') as f:
    backend_content = f.read()

train_matches = re.findall(r'"train_name":\s*"([^"]+)"', backend_content)
unique_trains = sorted(set(train_matches))

with open(r'e:\Rail\frontend\src\utils\translations.ts', 'r', encoding='utf-8') as f:
    trans_content = f.read()

dict_chunk = trans_content[trans_content.find('TRAIN_NAMES_HI'):trans_content.find('STATION_NAMES_HI')]
dict_matches = re.findall(r"'([^']+)':\s*'([^']+)'", dict_chunk)
trains_in_dict = dict(dict_matches)

print(f'Total unique train names: {len(unique_trains)}')
all_found = True
for t in unique_trains:
    val = trains_in_dict.get(t)
    if not val:
        print(f'MISSING: {t}')
        all_found = False
    else:
        print(f'{t:35} -> {val}')

print(f'All 34 in dictionary? {all_found}')
