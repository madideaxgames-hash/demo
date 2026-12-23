# Aphelion: two towers in the browser

A 3D district with two towers of 25 and 20 floors on a common podium, by a lake. Tap any floor to open it, then an apartment: its card shows the plan, the place on the tower and the view from the balcony. Enter walks into the apartment: its rooms, and the choice of floors, walls and fabrics. There is day, sunset, night, rain and three seasons. The page speaks English, Russian and Kazakh: the three lines at the top left, or `?lang=ru` in the address.

This is a finished static page: put the folder on any web hosting and open `index.html` at the address of the site. It does not start from the disk with a double click.

The complex is an idea and not a real offer: plans, areas and what is sold are only an example. Status and price of every apartment are in `projects/aphelion/assets/flats.json`; a link like `?flat=1-1201` opens tower 1, apartment 1201.

## Data

- Outlines of the houses, roads and water around: © OpenStreetMap contributors, Overture Maps (ODbL). The credits in the corner of the page must stay.
- Towers, houses, furniture, cars, people and plants are modelled for this project.
- The engine draws with three.js, MIT license (`vendor/three.LICENSE`).
