# 机关手工 Cardboard machines

A small website with four moving machines you can make from a cardboard box:

- **Crank-powered bird 木鸢**: a cam lifts the bird as you turn a crank.
- **Secret-lock box 机关盒**: a sliding coin moves a hidden pin and frees the lid.
- **Well lever 桔槔**: a clay counterweight lifts a bucket of real water.
- **Walking ox cart 木牛流马**: pins in the wheels carry the legs, so the ox walks when you push it.

Each page has a 3D model you can play with, a shopping list, assembly steps in 3D and full-size templates to print.

The designs were tested in simulation but have not been checked against a real cardboard build yet.

## Run it on your computer

The pages load JavaScript modules, so open them through a local server instead of double-clicking the files:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it online

It is a plain static site with no build step. On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | Home page |
| `bird.html`, `lockbox.html`, `well.html`, `ox.html` | One page for each machine |
| `templates.html` | Printable templates, chosen with `?craft=bird`, `lockbox`, `well` or `ox` |
| `js/crafts/` | Sizes, materials and steps for each machine |
| `js/viewer.js` | Draws and moves the 3D models |
| `js/templates.js` | Lays the same parts out on paper |

The 3D models and the templates are both drawn from the sizes in `js/crafts/`, in millimetres.

## Credits

3D drawing uses [three.js](https://threejs.org) (MIT). The fonts are Besley, Figtree and ZCOOL XiaoWei (SIL Open Font License). Their licenses are in `vendor/` and `fonts/`.
