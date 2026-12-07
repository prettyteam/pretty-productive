# site/ : soft motion add-on for taffetadesign.com

The main website is built in Showit. One script tag in Showit loads `motion.js` from here:

    <script defer src="https://prettyteam.taffetadesign.com/site/motion.js"></script>

- `motion.js`: soft fades on every page, plus small touches on a few pages (holiday garland with her striped red bow, and tree, on the home page, lid lift on the facials page, extensions before and after on the services page, chandelier sway on the membership page).
- Gift Cards: GIFT CARDS word on the top menu (computer + phone menu) and a black Gift Cards button on every page, linking to the online gift card shop (added 12-07).
- `img/`: the photos it uses.
- Holiday items turn off by themselves on Jan 2 (`HOLIDAY_END`).
- To switch everything off fast, set `OFF = true` at the top of `motion.js`.
