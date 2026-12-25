# WORMWAKE

An original VR game for Quest 3S. You call a 300-meter worm out of the sand, hook on, and ride it across the dunes of a ringed world.
It runs on the headset itself, in the Quest browser. Your PC only hands over the files.

![A 300-meter worm bursts out of the sand, rears up and arcs overhead](docs/images/breach.gif)

| Ride | Fight | Fly |
|---|---|---|
| ![Steering the worm by lifting the scales on its back](docs/images/ride.gif) | ![A Stoker, a boiler-bodied machine, boards the worm and is cut down with a glass blade](docs/images/fight.gif) | ![Banking the Skyray over the desert](docs/images/fly.gif) |
| Lift a scale and the worm turns that way | Stokers climb aboard. Clear the deck | Your two arms are its two wings |

## Screenshots
| | |
|---|---|
| ![The worm crossing a dune toward a six-legged dredger](docs/images/worm-and-dredger.jpg) | ![The walled city of Kilnhold at sunset, its Great Lens on a tower](docs/images/kilnhold.jpg) |
| Closing in on a dredger | Kilnhold and the Great Lens |
| ![Two walking dredgers seen over the worm's scaled back](docs/images/dredgers.jpg) | ![The worm at night, its markings glowing beside a beam of light](docs/images/night.jpg) |
| The Cinder Combine's dredgers | Night in The Quiet Deep |
| ![A round map on a screen worn on the forearm](docs/images/wrist-map.jpg) | ![The Skyray gliding on broad wings with its pilot standing below](docs/images/skyray.jpg) |
| Map and stats live on your wrist | The Skyray |
| ![A sandstorm rolling in behind a raider's sail-skiff](docs/images/storm.jpg) | ![The map table where rides are chosen](docs/images/map-table.jpg) |
| A storm and a raider skiff | The map table, where every ride starts |

Recorded from the game running on a PC. The views from outside use a free camera; in play you see through the rider's eyes.

## First time from GitHub
You need [Node.js](https://nodejs.org) and [Git](https://git-scm.com). In Git Bash, inside the folder, run `bash tools/make_cert.sh` once.
It makes the certificate the headset needs for VR. The built game is included, so there is nothing else to install.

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
| Action | Quest | Keyboard |
|---|---|---|
| Take the ropes | Hold both grips | C |
| Steer | Lift one hand. That scale rises and the worm turns that way. Or left stick | A / D |
| Leap | Heave both hands up, or right stick up | Space |
| Breach | Press both hands down until it coils (about a second), then heave up | Hold S, then Space |
| Skim low, faster | Press both hands down, or right stick down | S |
| Hold your course | Touch your fists together, or click the right stick. Grip again to steer | C |
| Read your wrist | Raise your left forearm | Tab |
| Map, stats, radio, jump | Tap the wrist keys with your other finger | M map, T radio, J jump |
| Throw a hook | Grip at your hip, swing, let go | G |
| Pull the hook | Grip and pull, or trigger | Automatic |
| Surge | A | Shift |
| Spit swallowed wreckage | X | E |
| Fire caster | Trigger | Mouse |
| Throw a lance | Reach over your shoulder, grip, throw | F |
| Roar when charged | B or Y | R |
| Pause | Press the left stick | Esc |

**Breaching** goes higher than a leap and lands like a hammer: the shockwave tears plates off dredgers, throws raiders and cracks walls. Land beside things, not only on them.

## Fighting boarders
- **Draw:** grip at your chest. The worm holds its course while you fight. Let go to sheathe. (Keyboard: Q, then click.)
- **Slash:** a real swing counts, a slow poke does not. Three hits, or one if it is staggered.
- **Block:** put the blade between you and the cutter as it falls. That staggers it.
- **Dodge:** lean or duck out of the way.
- Every blow drives them back a step, and a block slows time for a moment. That is your opening.
- Leaping, breaching or roaring staggers everyone on deck.

## Flying the Skyray
Hold both grips. Your arms are the wings.
| Action | Quest | Keyboard |
|---|---|---|
| Turn | One hand up, one hand down | A / D |
| Climb or dive | Draw both hands back, or push them forward | S / W |
| Gain height and speed | Beat both arms down, or press A | Space |
| Fold and stoop | Bring your hands together | C |
| Drop fire | X. Five pots, and they refill | E |
| Fire caster | Trigger | Mouse |
| Back to the worm | Fly near it, then JUMP on your wrist | J |

The horizon always stays level, and the left stick works if you would rather not use your arms.

## What hooks do
- **On the worm's back:** you move there. The head turns fastest, the middle takes less damage, and the tail lashes when you steer hard.
- **On a dredger:** rips off armor, then the furnace behind it.
- **On a gun tower:** hauls it down.

## If it feels wrong
- Queasy: Settings, Comfort vignette, Strong. Steering, Gentle. Sitting down helps, and so does riding the middle of the back.
- Not smooth: the game lowers distant detail and particles by itself, and restores them when it can. If that is not enough: Settings, Sharpness, Fast, then leave VR and enter again.
- Smooth with room to spare: Sharpness, Sharp, or Refresh rate, 90 Hz.
- Left-handed: Settings, Wrist display, Right arm.

## Changing the game
Source is in `src/`. Run `npm install` once, then `bash build.sh` after each edit. `tools/make_dunes.py` regenerates the landscape.
`npm start` runs the same server as the .bat file. `cert/key.pem` is private to this PC, so don't share it.
`tools/test/` holds the autopilot (`bot.js`) and the emulated headset playthrough (`gest.js`). They need `node server.mjs --dev`.
