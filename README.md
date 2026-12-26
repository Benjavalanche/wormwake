# WORMWAKE

An original VR game for Quest 3S that also plays on a PC. You call a 300 metre worm out of the sand, hook on, and ride it across the dunes of a ringed world.
In VR it runs on the headset itself, in the Quest browser; your PC only hands over the files. On a PC, use a mouse and keyboard or a controller.

![A 300 metre worm bursts out of the sand, rears up and arcs overhead](docs/images/breach.gif)

| Ride | Fight | Fly |
|---|---|---|
| ![Steering the worm by lifting the scales on its back](docs/images/ride.gif) | ![A Stoker, a boiler-bodied machine, boards the worm and is cut down with a glass blade](docs/images/fight.gif) | ![Banking the Skyray over the desert](docs/images/fly.gif) |
| Lift a scale and the worm turns that way | Stokers climb aboard. Clear the deck | Your two arms are its two wings |

## Screenshots
| | |
|---|---|
| ![The worm crossing a dune towards a six-legged dredger](docs/images/worm-and-dredger.jpg) | ![The walled city of Kilnhold at sunset, its Great Lens on a tower](docs/images/kilnhold.jpg) |
| Closing in on a dredger | Kilnhold and the Great Lens |
| ![Two walking dredgers seen over the worm's scaled back](docs/images/dredgers.jpg) | ![The worm at night, its markings glowing beside a beam of light](docs/images/night.jpg) |
| The Cinder Combine's dredgers | Night in The Quiet Deep |
| ![A round map on a screen worn on the forearm](docs/images/wrist-map.jpg) | ![The Skyray gliding on broad wings with its pilot standing below](docs/images/skyray.jpg) |
| Map and stats live on your wrist | The Skyray |
| ![A sandstorm rolling in behind a raider's sail-skiff](docs/images/storm.jpg) | ![The map table where rides are chosen](docs/images/map-table.jpg) |
| A storm and a raider skiff | The map table, where every ride starts |

Recorded from the game running on a PC. The views from outside use a free camera; in play you see through the rider's eyes, and on a PC you can switch to a camera behind the rider.

## First time from GitHub
You need [Node.js](https://nodejs.org) and [Git](https://git-scm.com). In Git Bash, inside the folder, run `bash tools/make_cert.sh` once.
It makes the certificate the headset needs for VR; to play only on a PC, skip it. The built game is included, so there is nothing else to install.

## Play on a PC
Double-click `Play on PC.bat`, then press **Play**. No headset needed.

- The game opens in its own window, in Chrome or Edge, and fills the screen. Closing it also stops the small server behind it.
- Use a mouse and keyboard, or plug in a controller. The hints on screen follow whichever you touched last.
- **V** switches between the rider's eyes and a camera behind the worm.
- Wide screens show more desert without stretching it. Detail adjusts itself to keep 60 frames a second.
- Settings has detail, width of view, look speed, flipped look, aiming dot, screen shake, rumble and sound.

![The worm seen from behind on a PC, with its rider standing on its back](docs/images/pc-outside.jpg)

## Play on the Quest
1. On the PC, double-click `Play Wormwake.bat`. If Windows asks about the firewall, allow **private networks**.
2. Put the headset on the same Wi-Fi and open the **https://** address the window shows in the Quest browser.
3. The first time, choose **Advanced**, then **Proceed**. The warning appears because your PC made its own certificate.
4. Press **Enter VR**, then touch a ride on the map table.

If the page never loads, a VPN on the PC is the usual cause. Allow local network access in it, or pause it.

## The Rising: the main game
1. **Call it.** Plant the songstake. It rings three times, then something hears it. Glide clear to the green light.
2. **Hook it.** When the worm circles you, grip for a hook, swing it at its side and let go. Pull in, hand over hand.
3. **Hang on.** Hold both grips. The worm rolls, carries you up its flank, and you come out on top.
4. **Ride.** Wreck the Cinder Combine's walking dredgers. Pass a camp's amber light and Bellfolk hook on to fight beside you.
5. **Fight.** Stokers jump aboard from their boats. Draw your blade and clear the deck.
6. **Fly.** After three dredgers your wrist shows RADIO. Call the Skyray, jump off the worm and climb in.
7. **Raze Kilnhold.** Break the walls, silence the guns, destroy the foundries, bring down the Great Lens. Use the worm, the Skyray or both.

To go straight to riding, set Settings, Calling the worm, Skip it.

## Other rides
| Ride | What happens |
|---|---|
| The Long Ride | Eight trials in a row, ending with the Ashmother |
| The Quiet Deep | High night dunes. The great ship overhead drops pods to crack open |
| The Glass Fields | Dredgers and raiders |
| Kilnhold | Straight to the city |
| Gate Run | Forty gates against your own ghost |
| Siege | Endless raiders and boarders |
| Free Ride | No damage, and the Skyray is ready from the start |

## Riding
| Action | Quest | Keyboard and mouse | Controller |
|---|---|---|---|
| Look around | Your head | Mouse | Right stick |
| Steer | Hold both grips, lift one hand. That scale rises and the worm turns that way. Or left stick | A, D | Left stick |
| Leap | Heave both hands up, or right stick up | Space | A |
| Breach | Press both hands down until it coils (about a second), then heave up | Hold S, then Space | Hold B, then A |
| Skim low, faster | Press both hands down, or right stick down | S | B |
| Surge | A | W or Shift | LB |
| Hold your course | Touch your fists together, or click the right stick. Grip again to steer | Let go of A and D | Let go of the stick |
| Read your wrist | Raise your left forearm | Tab | D-pad up |
| Wrist pages | Tap the wrist keys with your other finger | M | D-pad left |
| Radio, jump | Tap the wrist key | T | D-pad right |
| Throw a hook | Grip at your hip, swing, let go. Then grip and pull | G or middle click | RB |
| Fire caster | Trigger | Left click | RT |
| Throw a lance | Reach over your shoulder, grip, throw | F | Click right stick |
| Spit swallowed wreckage | X | E | X |
| Roar when charged | B or Y | R | Y |
| See it from outside | | V, and the wheel to zoom | View |
| Pause | Press the left stick | Esc | Menu |

**Breaching** goes higher than a leap and lands like a hammer: the shockwave tears plates off dredgers, throws raiders and cracks walls. Land beside things, not only on them.

## Fighting boarders
- **Draw:** grip at your chest. The worm holds its course while you fight. Let go to sheathe. On a PC, click when one is close, or press Q (D-pad down).
- **Slash:** a real swing counts, a slow poke does not. Three hits, or one if it is staggered.
- **Block:** put the blade between you and the cutter as it falls. That staggers it. On a PC, hold right click (LT) to block, or press it just as the cutter falls to stagger them.
- **Dodge:** lean or duck out of the way. On a PC, C ducks (click the left stick).
- Every blow drives them back a step, and a block slows time for a moment. That is your opening.
- Leaping, breaching or roaring staggers everyone on deck.
- Glowing orbs can be batted back: swat them with your hand, or right click (LT) as they reach you.

## Flying the Skyray
Hold both grips. Your arms are the wings.
| Action | Quest | Keyboard and mouse | Controller |
|---|---|---|---|
| Turn | One hand up, one hand down | A, D | Left stick |
| Climb or dive | Draw both hands back, or push them forward | S, W | Left stick back, forward |
| Gain height and speed | Beat both arms down, or press A | Space | A |
| Fold and stoop | Bring your hands together | C | B |
| Drop fire | X. Five pots, and they refill | E | X |
| Fire caster | Trigger | Left click | RT |
| Back to the worm | Fly near it, then JUMP on your wrist | T | D-pad right |

The horizon always stays level. In the headset, the left stick works if you would rather not use your arms.

## What hooks do
- **On the worm's back:** you move there. The head turns fastest, the middle takes less damage, and the tail lashes when you steer hard.
- **On a dredger:** rips off armour, then the furnace behind it.
- **On a gun tower:** hauls it down.

## If it feels wrong
- Queasy: Settings, Comfort vignette, Strong. Steering, Gentle. Sitting down helps, and so does riding the middle of the back.
- Not smooth: the game lowers distant detail and particles by itself, and restores them when it can. If that is not enough: Settings, Sharpness, Fast, then leave VR and enter again.
- Smooth with room to spare: Sharpness, Sharp, or Refresh rate, 90 Hz.
- Left-handed: Settings, Wrist display, Right arm.
- On a PC, not smooth: Settings, Detail, Low. Look too fast or slow: Look speed.

## Changing the game
Source is in `src/`. Run `npm install` once, then `bash build.sh` after each edit. `tools/make_dunes.py` regenerates the landscape.
`npm start` runs the same server as `Play Wormwake.bat`, and `node server.mjs --pc` the same as `Play on PC.bat`. `cert/key.pem` is private to this PC, so don't share it.
`tools/test/` holds the autopilot (`bot.js`) and the emulated headset playthrough (`gest.js`). They need `node server.mjs --dev`.
