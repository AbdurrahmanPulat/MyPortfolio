# Portfolio of Abdurrahman Polat

A phone comes apart into its layers: screen, service, data. The screen says order 1048 was received. The record in the data layer says it is still waiting. A test runs through the layers and finds it. Scroll on, and each job brings forward the layer it was about.

Plain HTML, CSS and three.js. No tracking, and nothing is loaded from another server.

## Run it

    npm start            # http://localhost:4180
    npm ci && npm test   # Playwright, desktop and phone size

## What the tests cover

- The first screen shows the name, the role, the summary and both links at desktop and phone size.
- The 3D scene reaches the right pose at every part of the page.
- The faulty record is red where it should be, and fixed at the end.
- The test on the first screen finds the fault and can be run again.
- A Turkish browser gets the Turkish page, and the visitor's choice is kept.
- Switching to Turkish leaves no English sentence behind, and the numbers are the same in both languages.
- No width from 320 to 1920 px scrolls sideways.
- On ten screen sizes, no text on the first screen touches the phone or its neighbour.
- Without WebGL the page is still a complete CV.
- Any console error fails the test it happened in.

**One decision worth explaining.** Tests that wait for an animation are slow, and they fail on slow machines. With `?test=light` the page draws a lighter scene and can skip to where the animation would end. The scroll position still decides which pose that is, because that is the part that can break.

three.js is MIT licensed. The typefaces are Mona Sans and Martian Mono, both under the SIL Open Font License.
