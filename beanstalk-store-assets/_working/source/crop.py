# crop.py <in.png> <out.png> <top_px> <bottom_px> : drop the Android status and gesture bars from a capture.
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
top, bottom = int(sys.argv[3]), int(sys.argv[4])
im.crop((0, top, im.width, im.height - bottom)).save(sys.argv[2])
