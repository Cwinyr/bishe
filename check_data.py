import json

with open(r'C:\Users\Administrator\Desktop\bishe\cad_data_full.json', 'r') as f:
    data = json.load(f)

segments = data['segments']
print(f'线段总数: {len(segments)}')

all_x = []
all_y = []
for seg in segments:
    all_x.extend([seg[0], seg[2]])
    all_y.extend([seg[1], seg[3]])

print(f'X范围: {min(all_x):.2f} ~ {max(all_x):.2f}')
print(f'Y范围: {min(all_y):.2f} ~ {max(all_y):.2f}')

lengths = [seg[4] for seg in segments]
print(f'长度范围: {min(lengths):.2f} ~ {max(lengths):.2f}')
print(f'平均长度: {sum(lengths)/len(lengths):.2f}')

print('\n前5条线段:')
for i, seg in enumerate(segments[:5]):
    print(f'  {i}: ({seg[0]:.2f},{seg[1]:.2f}) -> ({seg[2]:.2f},{seg[3]:.2f}) len={seg[4]:.2f}')
