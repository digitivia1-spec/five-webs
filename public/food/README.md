# Food photography

Drop six JPGs in this folder and the restaurant site uses them instead of the
procedural 3D plate. No code change, no rebuild config: the page probes for
`01.jpg` on load and switches automatically.

| file | dish |
|---|---|
| `01.jpg` | Charred flatbread |
| `02.jpg` | Burnt aubergine |
| `03.jpg` | Saffron rice |
| `04.jpg` | Lamb shoulder |
| `05.jpg` | Pickled turnip |
| `06.jpg` | Ashta and honey |

## What to shoot, or what to buy

The page masks each image to a circle and grades it toward the dish's own
colour, so the source should be:

- **Square-ish, subject centred.** It gets cropped to a circle at roughly
  1000x1000. Anything important in the corners is lost.
- **Dark or warm background.** The page is near-black; a white studio
  background will punch a hole in the layout. Wood, slate, dark ceramic.
- **Single light source, from one side.** The rest of the site is lit that way
  and mixed lighting directions read as a collage.
- **At least 1200px square**, JPEG quality 80. Bigger is wasted; the plate is
  never rendered above 520 CSS px.

## Licensing

These are served publicly, so they need a licence that covers commercial use on
a website. Own photographs, a commissioned shoot, or a stock licence. Free
sources exist (Unsplash, Pexels) whose licences permit commercial use, but they
are pictures of somebody else's food, which is a different problem from a legal
one if this is a real restaurant.
