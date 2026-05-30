# MoodMusic AI — AI Mood-Based Music Platform

A stunning, Spotify-style dark glassmorphism music discovery and player platform that dynamically recommends audio playlists based on human emotional signals, typing behavior, weather conditions, and simulated pulse rates.

---

## 🎨 Creative Emotion Engines
- **Webcam Expression Scanner**: Simulated high-fidelity facial emotion detector mapping camera visuals directly into musical feelings (Joy, Calm, Energy, Melancholy).
- **Typing Sentiment & Speed**: Dynamic keystroke-cadence analysis which measures typing speed, text complexity, and emotional vocabulary.
- **Weather Widget API**: Looks up local temperatures and sky statuses to inject sunny warmth or rainy jazz straight into your player list.
- **Simulated Pulse Rate**: A pulsing cardiovascular sensor overlay tracking heart-rate cues to align beats-per-minute with your metabolic state.

---

## 💻 Tech Stack
- **Frontend**: React (Vite), Tailwind CSS (Rose/Violet glassmorphic spotify-theme), Axios, Lucide Icons.
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT authentication.
- **Media**: Configured with real, high-quality audio streaming URLs from SoundHelix.

---

## 🛠️ Port Setup
- **Frontend URL**: `http://localhost:3001`
- **Backend URL**: `http://localhost:5001`

---

## ⚙️ Environment Configuration

### Frontend Config (`MoodMusicAI_Project/.env`)
```env
VITE_API_URL=http://localhost:5001/api
```

### Backend Config (`MoodMusicAI_Project/backend/.env`)
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/moodmusic_db
JWT_SECRET=moodmusic_jwt_secret_key_2024
```

---

## 🏁 How to Get Started

### Prerequisites
- Node.js installed locally.
- MongoDB service running at `mongodb://127.0.0.1:27017`.

### Setup & Run Commands

1. **Backend Server Setup**
   ```bash
   cd MoodMusicAI_Project/backend
   npm install
   npm run dev
   ```

2. **Frontend Setup**
   ```bash
   cd MoodMusicAI_Project
   npm install
   npm run dev
   ```

---

## 🔑 Demo Account
- **Sign Up**: Instantly register any custom user via the Register page to test the emotional playlists!
