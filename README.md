# GrowEasy AI-Powered CSV Importer

A modern, robust, and highly scalable AI-powered CSV importer built for the GrowEasy CRM. It uses Google Gemini 2.5 Flash to automatically interpret messy CSV data, map columns dynamically, and extract structured records following strict data quality rules.

## ✨ Features

- **Dark Glassmorphism UI**: A premium, responsive interface built with Tailwind CSS v4 and Framer-like animations.
- **Two-Phase AI Processing**: 
  1. **Phase 1**: Intelligently analyzes headers and sample data to map unknown CSV columns to CRM fields.
  2. **Phase 2**: Extracts records in batches with strict prompt engineering for data quality (status inference, formatting).
- **SSE Streaming**: Real-time progress updates and batch-by-batch data delivery via Server-Sent Events.
- **Virtualized Tables**: Capable of smoothly rendering 100k+ rows on the client-side without lagging using `@tanstack/react-virtual`.
- **Fault-Tolerant Batch Processing**: Exponential backoff and retries ensure robust AI API communication.

## 🏗️ Architecture

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS v4, PapaParse
- **Backend**: Express.js, TypeScript, Multer, @google/genai
- **AI**: Google Gemini 2.5 Flash (`responseSchema` integration)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose (optional)
- A Google Gemini API Key

### Local Development Setup

1. **Clone the repository**
2. **Environment Variables**:
   Create a `.env.local` file in the `backend/` directory:
   ```env
   PORT=3001
   FRONTEND_URL=http://localhost:3000
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *(A `.env.example` file is provided)*

3. **Install Dependencies**:
   ```bash
   cd frontend && npm install
   cd ../backend && npm install
   ```

4. **Run the Development Servers**:
   In two separate terminals:
   ```bash
   # Terminal 1: Backend
   cd backend
   npm run dev

   # Terminal 2: Frontend
   cd frontend
   npm run dev
   ```

5. **Open the App**:
   Navigate to `http://localhost:3000` in your browser.

### Docker Deployment

To run the entire stack using Docker Compose:

1. Ensure your `backend/.env.local` is configured with your `GEMINI_API_KEY`.
2. Run from the root directory:
   ```bash
   docker-compose up --build
   ```
3. The app will be available at `http://localhost:3000`.

## 🧪 Testing

A `sample.csv` file with various edge cases (messy data, missing fields, multiple contacts) is provided at the root of the project to test the AI's extraction capabilities.

You can run backend build checks with:
```bash
cd backend
npm run build
```

## 📝 Design Decisions

- **Why Gemini 2.5 Flash?** Incredible speed and massive context window, perfect for processing batches of tabular data quickly and cheaply.
- **Why SSE over WebSockets?** SSE is a simpler, unidirectional protocol that perfectly fits the use case of long-running import tasks sending progress updates to the client. It avoids the overhead of bidirectional WebSocket connections.
- **Why Virtualized Tables?** CSVs can easily contain thousands of rows. Standard DOM rendering would freeze the browser. Virtualization only renders the rows visible on the screen, keeping the UI at 60fps.
