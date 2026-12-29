# Voices to record

The ride makes every other sound in code. Voices are the only thing missing. Until they are added, announcements appear as text after a chime, and the sellers' calls appear as labels.

**How to record:** a quiet room, a phone about 20 cm away, one file per line. Leave half a second of silence before and after. Speak naturally. MP3, M4A or WAV all work. Only use voices of people who have agreed to it.

Please have a fluent speaker check the Malayalam and Hindi lines before recording.

| File name | Who | Line |
| --- | --- | --- |
| `arrive-ml` | Announcer, calm | യാത്രക്കാരുടെ ശ്രദ്ധയ്ക്ക്, എരുമേലി ഭാഗത്തേക്കുള്ള ട്രെയിൻ ഉടൻ പ്ലാറ്റ്ഫോമിൽ എത്തിച്ചേരുന്നതാണ്. |
| `arrive-en` | Announcer | Your attention please. The train to Erumeli will shortly arrive at the platform. |
| `arrive-hi` | Announcer | यात्रीगण कृपया ध्यान दें, एरुमेली की ओर जाने वाली गाड़ी शीघ्र ही प्लेटफ़ॉर्म पर आ रही है। |
| `depart-ml` | Announcer | എരുമേലി ഭാഗത്തേക്കുള്ള ട്രെയിൻ പുറപ്പെടാൻ തയ്യാറായിരിക്കുന്നു. |
| `depart-en` | Announcer | The train to Erumeli is ready to depart. |
| `depart-hi` | Announcer | एरुमेली की ओर जाने वाली गाड़ी प्रस्थान के लिए तैयार है। |
| `tea-call` | Tea seller, calling out | ചായേ... ചായേ... ചൂട് ചായ! |
| `tea-ask` | Tea seller, close by | ചായ വേണോ? |
| `snack-call` | Snack seller, calling out | പഴംപൊരി, പരിപ്പുവട! |
| `snack-ask` | Snack seller, close by | പഴംപൊരി വേണോ? |

**To add them:** put the files in a `voice/` folder and list them in `VOICE` at the top of `js/sound.js`, for example `'tea-call':'voice/tea-call.mp3'`.
