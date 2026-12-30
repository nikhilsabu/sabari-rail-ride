# Check against the brief

Checked on 30 December 2026. "Tested" means a script ran it in a real browser engine without a graphics card. Nothing here was checked on a real UHD 630 or a real phone.

## Acceptance criteria (section 20)

| Criterion | Result |
| --- | --- |
| Preserve existing features | Yes. All earlier cameras, weather, light and controls are still there |
| Follow the mapped Sabari corridor | Yes. OpenStreetMap alignment, 108.6 km, Copernicus heights |
| Identify proposed and conceptual things | Yes. Under every station name, in the on-screen note and in this folder |
| Stop at every station | Yes. Tested at all 14; error under 0.15 m |
| Passengers board and get off | Yes. Tested; the head count balances and nobody uses a moving door |
| Accessible coach interiors | Yes. All six coaches can be walked. A1 is AC 2-tier and B1 AC 3-tier, with berths, side berths, tinted windows and curtains |
| Tea and snack sellers | Yes, on platforms and in coaches |
| Buying things | Yes, with play money, for you and for passengers |
| Kerala station environments | Yes. 14 different plans, all our own designs |
| Malayalam announcements | Partly. Written on screen everywhere. Read aloud only where the device has a Malayalam voice. No recordings yet |
| Several cameras | Yes. 15, including the driver's cab, tea stall, first and third person |
| Consistent passengers | Yes. Each keeps origin, destination, coach and seat |
| Desktop and mobile | Partly. Layout and touch tested in an emulated phone; no real phone |
| No floating or clipping, no errors | No console errors in the tests. Pictures were checked by eye at each phase, not every metre of the line |

## Not done

- Recorded voices for announcements and sellers (the lines to record are in VOICES.md)
- Passengers standing and holding handrails (there are always enough seats)
- Passengers on the second platform, and stops by the second train to pick them up
- Bridges for ordinary roads: the map data has none, so vehicles turn back before a river or the railway
- Going into station buildings, over the footbridge or on to platform 2
- Separate glTF people. The people are made and animated in code, which is why nothing has to be downloaded for them
- KTX2, Draco and Meshopt files. Textures and shapes are made in code, so there are no such files to compress
- A geographic route map. The straight line replaced the side map at the owner's request
- 30 frames a second on a UHD 630 is not confirmed

## Phase 12 added

Driver's cab with a working speed dial, tea stall camera, third-person view (V), journey details, porters with head loads, umbrellas outside the shelters in rain, birds by day, luggage, bottles, sockets, coach and safety plates, announcements read by the device's own voices.

## Added after phase 12: the air-conditioned coaches

`js/seats.js` holds the seats and aisle of every coach, so passengers, sellers, the visitor and the windows seen from outside agree. `js/acoach.js` builds A1 and B1: nine bays of eight (72 seats) that match the nine windows on the outside of these coaches. Test: 18 minutes of running through station stops with each coach watched, nobody inside a berth or wall and no seat shared; 40,000 random steps by the visitor, no wrong place. The berths are day seats only: nobody lies down.

## Added: quieter air-conditioned coaches and road traffic

Sound: in A1 and B1 the outside world, the wheels and the talking are softer, there is air-conditioning instead of ceiling fans, and it opens up a little with the doors. Measured from the same seat position with only the coach type changed, twice each: about 7 dB quieter when running, dry or in rain, and about 4 dB at a stop. Measured, not judged by ear.

Traffic (`js/traffic.js`): autos, motorbikes, cars, jeeps and buses keep left on the real mapped roads near the camera, and some use the approach road and yard of the ten larger stations. Four simulated minutes at each of seven stations, on Light and on High: none on the railway (nearest 27 m), none in a river, no sudden jumps. Two vehicles occasionally touch for a moment where one turns round. They stop for a visitor on foot. Small halts have traffic only where a mapped road is near. The number and choice of vehicles is invented, not a traffic count.

## Added: a second train

The line is a single track, so trains can only pass at the four stations with a second line (`js/other.js`). Angamaly: a train stands at platform 2. Kalady: a train comes from ahead and runs through at 50 km/h while ours stands. Muvattupuzha and Erumeli: a train waits for ours, then leaves down the line we came from. Interlock: ours is not sent out until the single line ahead is free, and the other is held at a signal until ours is standing. If the ride is set to pass every station, the Kalady train waits in the loop instead.

Test: 21 crossings (three stop settings, from far, from near and from standing), never both on the single line, no jumps, longest wait for us 20 s. Sound at Kalady: 5 to 6 dB above the background while passing, on the platform and in both kinds of coach. Cost at those four stations: up to 5% more drawing on Light, up to 17% on High. The second train reuses the shapes and paint of the first, recoloured in the shader. Its timetable is invented.
