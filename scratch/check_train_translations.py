import re

with open(r'e:\Rail\backend\app\services\train_service.py', 'r', encoding='utf-8') as f:
    backend_content = f.read()

train_matches = re.findall(r'"train_name":\s*"([^"]+)"', backend_content)
unique_trains = sorted(set(train_matches))
print(f'Total unique train names in backend: {len(unique_trains)}')

with open(r'e:\Rail\frontend\src\utils\translations.ts', 'r', encoding='utf-8') as f:
    trans_content = f.read()

dict_chunk = trans_content[trans_content.find('TRAIN_NAMES_HI'):trans_content.find('TRAIN_WORDS_HI')]
dict_matches = re.findall(r'"([^"]+)":\s*"([^"]+)"', dict_chunk)
trains_in_dict = dict(dict_matches)

for t in unique_trains:
    in_dict = t in trains_in_dict
    print(f'{t:35} -> In Dict: {in_dict} ({trains_in_dict.get(t, "NOT_IN_EXACT_DICT")})')
