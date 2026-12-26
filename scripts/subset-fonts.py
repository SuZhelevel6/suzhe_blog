"""Optional rebuild of the OFL web subset. Requires fonttools and brotli."""
from pathlib import Path
import sys

from fontTools import subset
from fontTools.ttLib import TTFont


root = Path(__file__).resolve().parents[1] / 'docs'
source = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / 'Library/Fonts'
characters = set(range(32, 127))
for file in root.rglob('*'):
    relative = file.relative_to(root)
    if relative.parts[0] == 'public' or relative.parts[:2] in {
        ('.vitepress', 'dist'), ('.vitepress', 'cache'), ('.vitepress', '.temp')
    }:
        continue
    if file.suffix in {'.md', '.vue', '.ts', '.mts', '.scss'}:
        characters.update(map(ord, file.stem + file.read_text(encoding='utf-8')))

for weight in ['Regular', 'Bold']:
    font = TTFont(source / f'MapleMonoNormal-NF-CN-{weight}.ttf', recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs += [13, 14]  # Keep the copyright and OFL in the font.
    options.hinting = False
    options.drop_tables += ['meta']
    builder = subset.Subsetter(options)
    builder.populate(unicodes=characters)
    builder.subset(font)
    # Subsets use their own family name. See docs/public/fonts/OFL.txt.
    names = {1: 'SuZhe Text', 2: weight, 3: f'SuZheText-{weight}',
             4: f'SuZhe Text {weight}', 6: f'SuZheText-{weight}'}
    for record in font['name'].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font.flavor = 'woff2'
    font.save(root / 'public/fonts' / f'suzhe-text-{weight.lower()}.woff2')
