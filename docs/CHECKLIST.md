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
| Accessible coach interiors | Partly. All six coaches can be walked, but A1 and B1 have the same seating as the others |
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
- Air-conditioned coaches with berths, curtains and closed windows
- Passengers standing and holding handrails (there are always enough seats)
- Moving road traffic, and other trains passing
- Going into station buildings, over the footbridge or on to platform 2
- Separate glTF people. The people are made and animated in code, which is why nothing has to be downloaded for them
- KTX2, Draco and Meshopt files. Textures and shapes are made in code, so there are no such files to compress
- A geographic route map. The straight line replaced the side map at the owner's request
- 30 frames a second on a UHD 630 is not confirmed

## Phase 12 added

Driver's cab with a working speed dial, tea stall camera, third-person view (V), journey details, porters with head loads, umbrellas outside the shelters in rain, birds by day, luggage, bottles, sockets, coach and safety plates, announcements read by the device's own voices.
