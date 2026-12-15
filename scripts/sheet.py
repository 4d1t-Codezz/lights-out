# Tiles shots/<name>-N.png into one sheet: python scripts/sheet.py name count
import sys; from PIL import Image
name, n = sys.argv[1], int(sys.argv[2]); s = Image.new('RGB', (2240, 630 * ((n + 1) // 2)))
for i in range(n): s.paste(Image.open(f'shots/{name}-{i}.png').convert('RGB').resize((1120, 630)), ((i % 2) * 1120, (i // 2) * 630))
s.save(f'shots/{name}.png')
