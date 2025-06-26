# Giggle - Real-Time Chat Application

Giggle is a modern, feature-rich real-time chat application with a robust backend, built using React Native and NestJS. It features instant messaging, group chats, media sharing, push notifications, and a beautiful user interface for seamless communication.

## 🚀 Features

### Frontend (Mobile App)
- Real-time one-on-one and group messaging
- Media sharing (images, files, etc.)
- Push notifications using Firebase Cloud Messaging (FCM)
- Secure authentication and data storage
- Offline support
- Modern UI with smooth animations
- Cross-platform (iOS & Android) support

### Backend (Server)
- RESTful API built with NestJS
- Real-time communication using WebSocket (Socket Gateway)
- JWT-based authentication
- Redis for caching and queue management
- PostgreSQL database with Prisma ORM
- Email notifications
- Background job processing with Bull
- Cloudinary integration for media uploads
- Docker support for easy deployment

## 📋 Prerequisites

### Frontend
- Node.js >= 18
- React Native development environment set up
- Xcode (for iOS development)
- Android Studio (for Android development)
- Firebase project setup

### Backend
- Node.js >= 18
- Docker and Docker Compose
- PostgreSQL
- Redis
- SMTP server for email notifications
- Cloudinary account for media storage

## 🛠 Installation

### 1. Clone the Repository
```bash
git clone [your-repository-url]
cd dynamic-Chat
```

### 2. Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the server directory:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/giggle?schema=public"

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=24h

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Email
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_email
SMTP_PASS=your_password

# Firebase Admin
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CLIENT_EMAIL=your_client_email

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

4. Set up the database:
```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev
```

5. Start the development server:
```bash
npm run start:dev
```

### 3. Frontend Setup

1. Navigate to the Giggle directory:
```bash
cd Giggle
```

2. Install dependencies:
```bash
npm install
```

3. iOS specific setup:
```bash
cd ios
pod install
cd ..
```

4. Set up environment variables:
Create a `.env` file in the Giggle directory:
```env
API_URL=http://localhost:3000
FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_auth_domain
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_storage_bucket
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
```

## 🏃‍♂️ Running the Application

### Backend
```bash
# Development
cd server
npm run start:dev

# Production
npm run build
npm run start:prod
```

### Frontend

#### iOS
```bash
cd Giggle
npm run ios
```

#### Android
```bash
cd Giggle
npm run android
```

## 🏗 Project Structure

```
dynamic-Chat/
├── server/                      # Backend NestJS application
│   ├── src/
│   │   ├── app.module.ts        # Main app module
│   │   ├── auth/                # Authentication module
│   │   ├── user/                # User management
│   │   ├── chat/                # Chat, conversation, and WebSocket gateway
│   │   │   └── chat/
│   │   │       └── chat.gateway.ts  # WebSocket (Socket) gateway
│   │   ├── contacts/            # Contacts management
│   │   ├── notification/        # Notifications module
│   │   ├── cloudinary/          # Cloudinary integration for media uploads
│   │   ├── imagekit/            # (If used) ImageKit integration
│   │   ├── mailer/              # Email notifications
│   │   ├── redis/               # Redis integration
│   │   ├── utils/               # Shared utilities
│   │   └── types/               # TypeScript types
│   ├── prisma/                  # Database schema and migrations
│   └── test/                    # Backend tests
│
└── Giggle/                      # Frontend React Native application
    ├── src/
    │   ├── components/          # Reusable UI components
    │   ├── screens/             # Screen components
    │   ├── navigation/          # Navigation configuration
    │   ├── redux/               # Redux store setup
    │   ├── api/                 # API and other services
    │   ├── utils/               # Utility functions
    │   └── types/               # TypeScript type definitions
    ├── ios/                     # iOS specific files
    └── android/                 # Android specific files
```

## 🛠 Tech Stack

### Frontend
- React Native 0.79.3
- TypeScript
- Redux Toolkit for state management
- React Navigation for routing
- Firebase for backend services
- React Native Paper for UI components
- React Native Reanimated for animations
- Axios for API calls
- AsyncStorage for local storage

### Backend
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis
- Bull for job queues
- JWT for authentication
- WebSocket (Socket Gateway) for real-time communication
- Cloudinary for media storage
- Docker for containerization

## 📱 Features in Detail

### Authentication
- Secure user authentication with JWT
- Biometric authentication support
- Session management
- Password reset functionality

### Messaging
- Real-time chat functionality (one-on-one and group)
- Message history
- Media sharing (images, files, etc.) via Cloudinary
- Push notifications
- Message encryption

### Backend Services
- RESTful API endpoints
- WebSocket (Socket Gateway) for real-time chat
- Background job processing
- Email notifications
- File upload handling (Cloudinary)
- Rate limiting
- Caching

### UI/UX
- Modern and intuitive interface
- Smooth animations and transitions
- Responsive design
- Dark/Light theme support

## 🔧 Development

### Code Style
Both frontend and backend use ESLint and Prettier for code formatting.

#### Backend
```bash
cd server
npm run lint
npm run format
```

#### Frontend
```bash
cd Giggle
npm run lint
```

### Testing

#### Backend
```bash
cd server
npm run test          # Unit tests
npm run test:e2e      # End-to-end tests
npm run test:cov      # Test coverage
```

#### Frontend
```bash
cd Giggle
npm test
```

## 📦 Building for Production

### Backend
1. Build the application:
```bash
cd server
npm run build
```

2. Using Docker:
```bash
docker-compose up --build
```

### Frontend

#### iOS
1. Update version in `ios/Giggle.xcodeproj/project.pbxproj`
2. Archive the app in Xcode
3. Submit to App Store

#### Android
1. Update version in `android/app/build.gradle`
2. Generate release build:
```bash
cd android
./gradlew assembleRelease
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
