import re

with open(r'e:\Rail\backend\app\services\train_service.py', 'r', encoding='utf-8') as f:
    backend_content = f.read()

stations = set()
for match in re.finditer(r'"station_name":\s*"([^"]+)"', backend_content):
    stations.add(match.group(1))

for match in re.finditer(r'"source_station":\s*"([^"]+)"', backend_content):
    stations.add(match.group(1))

for match in re.finditer(r'"destination_station":\s*"([^"]+)"', backend_content):
    stations.add(match.group(1))

with open(r'e:\Rail\frontend\src\utils\translations.ts', 'r', encoding='utf-8') as f:
    trans_content = f.read()

stn_chunk = trans_content[trans_content.find('STATION_NAMES_HI'):trans_content.find('TRAIN_WORDS_HI')]
stn_matches = re.findall(r"'([^']+)':\s*'([^']+)'", stn_chunk)
dict_stations = {k.lower(): v for k, v in stn_matches}

missing_stns = []
for s in sorted(stations):
    clean = re.sub(r'\(.*?\)', '', s).strip().lower()
    if clean not in dict_stations and s.lower() not in dict_stations:
        missing_stns.append(s)

print(f'Total backend stations: {len(stations)}')
print(f'Missing stations count: {len(missing_stns)}')
for s in missing_stns:
    print(f'  - {s}')
