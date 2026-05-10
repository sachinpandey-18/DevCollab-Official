# 🚀 DevCollab: Build Your Dreams Together

**Because great code isn't written alone—it's built through collaboration, connection, and shared passion.**

DevCollab is a real-time platform for developers to find teammates, collaborate on projects, and grow together. Whether you're a fresher looking for your first partner or an experienced developer building a team, DevCollab simplifies the journey from "idea" to "execution."

---

## ✨ Core Features

- **🔍 Project Discovery** — Find exciting projects and developers looking for collaborators.
- **📹 Video Calling** — Built-in WebRTC video and audio calls with screen sharing for seamless communication.
- **💬 Real-time Messaging** — Instant group and personal chats with file sharing and emojis.
- **👥 Smart Collaboration** — Manage your team, track tasks with a shared roadmap, and share code snippets.
- **🐙 GitHub Showcasing** — Link your GitHub profile to display your repositories and contribution graphs.
- **🔔 Interactive Notifications** — Stay updated on collaboration requests and project news.

---

## 🛠️ The Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React + Vite |
| **Styling** | Vanilla CSS & Tailwind |
| **Real-time** | Socket.IO & WebRTC |
| **Backend** | Node.js & Express |
| **Database** | MongoDB Atlas |
| **Identity** | Clerk (Authentication) |

---

## 🚀 Installation & Setup

Follow these steps to get your local environment running.

### 1. Backend Setup
Go to the backend directory:
```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` folder and add:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLERK_SECRET_KEY=your_clerk_secret_key
# GITHUB_TOKEN=your_token (Optional)
```

**Start the Backend:**
```bash
node server.js
```

---

### 2. Frontend Setup
Go to the frontend directory:
```bash
cd frontend
npm install
```

Create a `.env` file in the `frontend/` folder and add:
```env
VITE_API_URL=http://localhost:5000
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

**Start the Frontend:**
```bash
npm run dev
```

---

## 📂 Project Structure

- **`frontend/src/pages`**: Contains the Portfolio, Discover, and Messaging screens.
- **`backend/controllers`**: Handles the core logic for projects, groups, and notifications.
- **`real-time`**: Powered by Socket.io and WebRTC for instant connectivity.

---

## 💡 Our Vision

Every developer has a unique set of skills. DevCollab is here to help you find others who want to build the future alongside you.

**Let's build something incredible together.**

---

## 📄 License
MIT © 2025 DevCollab - Built for the Developer Community.
