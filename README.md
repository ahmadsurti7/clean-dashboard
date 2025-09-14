# Clean Dashboard - Personal Finance Management Platform

A modern, secure personal finance dashboard built with Next.js, featuring AI-powered financial insights, comprehensive data management, and privacy-first design.

## 🌟 Features

### 🤖 AI Financial Assistant
- **Powered by Google Gemini AI** - Get personalized financial advice and insights
- **Context-aware responses** - AI understands your financial profile and permissions
- **Privacy-focused** - Only accesses data you explicitly allow
- **Real-time chat interface** - Interactive financial guidance

### 💰 Financial Data Management
- **Comprehensive tracking** - Assets, liabilities, investments, EPF, credit score
- **Mock data generation** - Generate realistic sample data for testing
- **Data templates** - Pre-built financial profiles (Conservative, Balanced, Aggressive)
- **Real-time calculations** - Automatic net worth and financial ratio calculations

### 🔐 Security & Privacy
- **Clerk Authentication** - Enterprise-grade user authentication
- **Granular permissions** - Control exactly what data the AI can access
- **Secure API endpoints** - All routes protected with authentication middleware
- **Data encryption** - Sensitive financial data properly secured

### 📊 Dashboard & Analytics
- **Interactive charts** - Visual representation of financial data using Recharts
- **Financial reports** - Comprehensive overview of your financial health
- **Responsive design** - Works seamlessly on desktop and mobile
- **Dark/Light mode** - Customizable theme preferences

### 🧪 Testing & Quality
- **Comprehensive test suite** - Unit and integration tests with Vitest
- **API testing** - Automated endpoint testing
- **Error handling** - Robust error boundaries and fallback mechanisms
- **Type safety** - Full TypeScript implementation

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Clerk account for authentication
- Google Gemini API key

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd clean-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:
   ```env
   # Clerk Authentication
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key
   
   # Clerk URLs
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/
   
   # Google Gemini AI
   GEMINI_API_KEY=your_gemini_api_key
   
   # Development
   NODE_ENV=development
   NEXT_PUBLIC_API_URL=http://localhost:3000
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗️ Project Structure

```
clean-dashboard/
├── app/                          # Next.js App Router
│   ├── api/                      # API routes
│   │   ├── ai-chat/             # AI assistant endpoint
│   │   ├── auth/                # Authentication endpoints
│   │   ├── financial-data/      # Financial data management
│   │   └── permissions/         # User permissions
│   ├── financial-data/          # Financial data pages
│   ├── assistant/               # AI assistant page
│   ├── permissions/             # Privacy settings
│   └── sign-in/[[...sign-in]]/  # Authentication pages
├── components/                   # React components
│   ├── ui/                      # Reusable UI components
│   ├── __tests__/               # Component tests
│   ├── ai-assistant.tsx         # AI chat interface
│   ├── dashboard-home.tsx       # Main dashboard
│   └── reports-page.tsx         # Financial reports
├── hooks/                       # Custom React hooks
├── lib/                         # Utility functions
├── .kiro/                       # Kiro IDE specifications
└── docs/                        # Documentation
```

## 🔧 Configuration

### Clerk Authentication Setup
1. Create a Clerk account at [clerk.com](https://clerk.com)
2. Create a new application
3. Copy your publishable key and secret key to `.env.local`
4. Configure sign-in/sign-up URLs in your Clerk dashboard

### Google Gemini AI Setup
1. Get a Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Add the API key to your `.env.local` file
3. The AI assistant will automatically use the `gemini-2.0-flash-exp` model

## 📱 Usage

### Getting Started
1. **Sign up/Sign in** - Create an account or log in with existing credentials
2. **Generate sample data** - Use the "Generate Financial Data" feature to create mock data
3. **Set permissions** - Configure what data the AI assistant can access
4. **Chat with AI** - Ask questions about your finances and get personalized advice

### Key Features
- **Dashboard**: Overview of your financial health with charts and metrics
- **Financial Data**: Manage your assets, liabilities, investments, and more
- **AI Assistant**: Get personalized financial advice and insights
- **Permissions**: Control your data privacy and AI access
- **Reports**: Detailed financial analysis and recommendations

## 🧪 Testing

Run the test suite:
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui
```

## 🚀 Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically on push

### Other Platforms
The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- Heroku
- AWS Amplify

## 🛠️ Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run test suite

### Key Technologies
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **Clerk** - Authentication and user management
- **Google Gemini AI** - AI-powered financial insights
- **Recharts** - Data visualization
- **Vitest** - Testing framework
- **Radix UI** - Accessible UI components

## 🔒 Security Features

- **Authentication middleware** - All API routes protected
- **Data permissions** - Granular control over AI data access
- **Input validation** - Comprehensive request validation
- **Error boundaries** - Graceful error handling
- **Secure headers** - Security-first configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the [documentation](docs/)
2. Search existing [issues](../../issues)
3. Create a new issue with detailed information

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React framework for production
- [Clerk](https://clerk.com/) - Authentication made simple
- [Google Gemini AI](https://ai.google.dev/) - Powerful AI capabilities
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Radix UI](https://www.radix-ui.com/) - Low-level UI primitives

---

**Built with ❤️ using modern web technologies**
