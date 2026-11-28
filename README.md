# ⚔️ ARISE — The Solo Leveling Voice-First Gym System

**ARISE** is a Solo Leveling–themed, Hinglish voice-first AI gym coach for India. With earbuds in and phone pocketed, lifters log sets hands-free, get form cues, complete Desi diet & Daily Quests, clear Dungeon Raids, and level from **E-Rank** to **Shadow Monarch** for **₹99/month**.

## Live Features in This Prototype

- **Interactive System Voice Console (`index.html`):** Hinglish command parser supporting browser `SpeechRecognition`, `speechSynthesis`, Web Audio chimes, and quick command pills.
- **Hunter Status Window & Skills:** Persistent `localStorage` Hunter progression (`E → S` rank), 5 stats (`STR`, `AGI`, `VIT`, `INT`, `PER`), Job Class aura switcher, and activatable Hunter Skills.
- **Daily Quests & Penalty Zone:** 24-hour checklist with live countdown and interactive Penalty Zone modal warning.
- **Dungeons, Boss Trials & Desi Nutrition:** Timed workout runner with rest timer, Rank-Up Boss Trials (*Igris*, *Cerberus*), and budget Indian high-protein meal quests.
- **Shadow Army & Guild Raids:** Cooperative squad rep tracker and Shadow Extraction simulation.
- **Submission Pitch Deck (`deck.html` & `ARISE-Submission-Deck.pdf`):** 10-slide interactive presentation deck with keyboard navigation, speaker notes, and downloadable 16:9 PDF.

## Run Locally

```bash
python3 -m http.server 8765 --directory .
```

Then open `http://localhost:8765/` for the interactive app or `http://localhost:8765/deck.html` for the pitch deck.
