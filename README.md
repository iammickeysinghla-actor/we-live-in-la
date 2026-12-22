# We Live in LA

Website for the short film *We Live in LA*, written and directed by Mickey Singh (Sunset III Films).

Plain HTML, CSS and JavaScript. No build step, no dependencies.

- `index.html` content
- `style.css` look
- `main.js` scroll behavior (order tracker, pinned route, reference wall)
- `img/` stills, `media/` looping clips

## Run it locally

    python3 -m http.server 8000

then open http://localhost:8000

## Host it free on GitHub Pages

Settings, Pages, deploy from the `main` branch, root folder. To use a custom domain, add a `CNAME` file with the domain on one line.

## Swapping in real film stills

The images and clips in `img/` and `media/` are visual reference from other films, commercials and music videos, not footage from this film. When you have your own frames, replace the matching file names (the four lead clips are `sid`, `ava-gif`, `frank-crop`, `the-parrots-maldito`) and update the `people` and `city` lists at the top of the wall section in `main.js`.
