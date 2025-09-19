# Genesis Ops Console

A production-quality React application showcasing Genesis Computing's ops console for monitoring and managing autonomous AI agents in enterprise data operations.

![Genesis Console](https://img.shields.io/badge/Built%20with-React%2018-61DAFB?style=flat-square&logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue?style=flat-square&logo=typescript) ![Vite](https://img.shields.io/badge/Vite-5+-646CFF?style=flat-square&logo=vite) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3+-38B2AC?style=flat-square&logo=tailwind-css)

## 🚀 Features

### Core Functionality

- **📋 Mission Management System** - Create, monitor, and manage data agent missions with real-time status tracking
- **📊 Live Log Streaming** - Real-time log visualization with filtering and search capabilities
- **🗃️ Data Catalog & Pipeline Visualization** - Interactive DAG visualization for data pipelines using React Flow
- **💬 Intelligent Chat Interface** - AI-powered chat with Genesis agent, featuring markdown support and slash commands

### Technical Highlights

- **🎨 Modern Design System** - Professional UI with dark mode support and smooth animations
- **⚡ Real-time Updates** - Live data simulation with WebSocket-style updates
- **🔄 State Management** - Efficient state handling with Zustand
- **🛡️ Error Handling** - Comprehensive error boundaries and loading states
- **📱 Responsive Design** - Fully responsive across all device sizes
- **🧪 Testing Suite** - Unit tests with Vitest and React Testing Library
- **🎯 TypeScript Strict Mode** - Full type safety and developer experience

## 🛠️ Tech Stack

### Frontend Framework

- **React 18** - Latest React with concurrent features
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool

### UI & Styling

- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Modern icon system
- **Framer Motion** - Smooth animations
- **React Flow** - Interactive pipeline visualization

### State & Data

- **Zustand** - Lightweight state management
- **React Query** - Server state management
- **MSW (Mock Service Worker)** - API mocking for development

### Development Tools

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Vitest** - Unit testing framework
- **React Testing Library** - Component testing utilities

## 🏁 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd genesis-ops-console
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start development server**

   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173`

## 📜 Available Scripts

| Command                 | Description              |
| ----------------------- | ------------------------ |
| `npm run dev`           | Start development server |
| `npm run build`         | Build for production     |
| `npm run preview`       | Preview production build |
| `npm run lint`          | Run ESLint               |
| `npm run test`          | Run tests in watch mode  |
| `npm run test:run`      | Run tests once           |
| `npm run test:coverage` | Run tests with coverage  |

## 🏗️ Project Structure

```
src/
├── components/           # React components
│   ├── shared/          # Reusable UI components
│   ├── missions/        # Mission management
│   ├── datasets/        # Data catalog
│   ├── pipeline/        # Pipeline visualization
│   └── chat/            # Chat interface
├── stores/              # Zustand state stores
├── types/               # TypeScript type definitions
├── mocks/               # MSW mock server setup
├── lib/                 # Utility functions
└── test/                # Test configuration
```

## 🎮 Usage Guide

### Mission Management

- **Create Missions**: Click "New Mission" to create data processing missions
- **Monitor Progress**: Track real-time mission status and progress bars
- **View Details**: Click on missions to see detailed information and logs

### Data Catalog

- **Browse Datasets**: Explore your data catalog with search and filtering
- **Health Monitoring**: Monitor data quality with health indicators
- **Export Data**: Export dataset information to CSV

### Pipeline Visualization

- **Interactive DAG**: Explore data pipeline dependencies
- **Node Details**: Click nodes to see detailed information
- **Status Indicators**: Visual status indicators for each pipeline component

### Chat Interface

- **Natural Language**: Chat naturally with the Genesis AI agent
- **Slash Commands**: Use `/status`, `/missions`, `/help` for quick actions
- **Markdown Support**: Rich text formatting in responses
- **Export Conversations**: Download chat history

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# API Configuration (for future backend integration)
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000

# Feature Flags
VITE_ENABLE_DEBUG=false
VITE_MOCK_DATA=true
```

### Customization

#### Theme Configuration

Modify `tailwind.config.js` to customize the design system:

```js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          // Custom primary colors
        },
      },
    },
  },
};
```

#### Mock Data

Customize mock data generation in `src/mocks/dataGenerator.ts`

## 🧪 Testing

The project includes comprehensive test coverage:

### Running Tests

```bash
# Watch mode
npm run test

# Single run
npm run test:run

# With coverage
npm run test:coverage
```

### Test Structure

- **Unit Tests**: Component and utility function tests
- **Integration Tests**: Store and mock server tests
- **Error Boundary Tests**: Error handling validation

### Writing Tests

Example component test:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it('renders correctly', () => {
    render(<StatusBadge status='running' />);
    expect(screen.getByText('Running')).toBeInTheDocument();
  });
});
```

## 🔄 State Management

The application uses Zustand for state management with the following stores:

- **missionStore**: Mission data and operations
- **datasetStore**: Dataset catalog management
- **pipelineStore**: Pipeline DAG state
- **chatStore**: Chat messages and AI interactions

Example store usage:

```tsx
import { useMissionStore } from './stores/missionStore';

function MissionComponent() {
  const { missions, fetchMissions, createMission } = useMissionStore();

  // Component logic
}
```

## 🎨 Design System

### Color Palette

The design system uses semantic color tokens:

- **Primary**: Blue tones for primary actions
- **Success**: Green for successful states
- **Warning**: Yellow for warnings
- **Error**: Red for errors
- **Gray**: Neutral tones for text and backgrounds

### Typography

- **Font Family**: System fonts (system-ui, sans-serif)
- **Scales**: xs, sm, base, lg, xl, 2xl, 3xl, 4xl
- **Weights**: normal (400), medium (500), semibold (600), bold (700)

### Components

All components follow consistent patterns:

- Proper TypeScript interfaces
- Accessible markup
- Responsive design
- Dark mode support

## 🚀 Deployment

### Production Build

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory.

### Deployment Options

1. **Static Hosting** (Recommended for demo)
   - Vercel: `vercel --prod`
   - Netlify: `netlify deploy --prod`
   - GitHub Pages: Build and deploy `dist/` folder

2. **Server Deployment**
   - Serve `dist/` folder with any static file server
   - Configure routing for SPA support

### Performance Optimization

The build includes:

- Code splitting
- Asset optimization
- Bundle analysis
- Tree shaking

## 🤝 Contributing

### Development Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests for new functionality
5. Run the test suite: `npm run test:run`
6. Commit your changes: `git commit -m 'Add amazing feature'`
7. Push to the branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

### Code Standards

- Follow TypeScript strict mode
- Use ESLint and Prettier configurations
- Write tests for new components
- Follow existing component patterns
- Update documentation for new features

## 📄 License

This project is built as a demonstration application for Genesis Computing. Please refer to the original requirements for usage guidelines.

## 🙏 Acknowledgments

- **Genesis Computing** - For the inspiring project requirements
- **React Team** - For the amazing framework
- **Tailwind CSS** - For the utility-first CSS framework
- **Vite Team** - For the incredible build tool
- **Open Source Community** - For all the amazing libraries used

---

**Built with ❤️ for Genesis Computing**

_Showcasing the future of autonomous AI agents for enterprise data operations_

### Chat Demo

Here’s a quick run-through you can use during the demo. The responses are deterministic for the slash commands, and the free-form prompts cycle through the remaining markdown variants (if you repeat a prompt you’ll quickly see the others):

/help – shows a bulleted “Available Commands” section.
/status – renders the “System Status” header with a bolded bullet summary.
/missions – lists recent missions as markdown bullets (mission name, status, agent).
Give me a quick mission insight – triggers the Quick Insight variant (markdown headline + italicized query + bullets).
Tell me about dataset freshness – hits the Dataset Pulse variant with bullet points.
Can you share a diagnostic query? – returns the Diagnostics variant containing a fenced SQL code block.
If you want to cycle through the non-slash variants again, rephrase or resend steps 4–6; the helper randomly rotates those three markdown snippets, so one or two repeats will surface any that didn’t appear on the first pass.
