# Whoiscekki.cz

Whoiscekki.cz is a modern, high-performance personal cloud dashboard designed for seamless file storage, collaboration, and secure account management.

## Features

- **Authentication**: Secure password login, register, and verification flows.
- **GitHub OAuth**: Full GitHub integration allowing sign-in, sign-up, automatic profile creation, and account linking.
- **Google OAuth**: Pre-configured placeholder support with elegant "Coming Soon" notifications.
- **Profiles**: Fully-featured public profile handles with badges, statistics, and friendship status controls.
- **Chat**: Real-time message exchange, file attachments, reactions, and direct message shortcuts.
- **Notifications**: Multi-channel notification delivery (chat, system alerts, updates) with customized preferences.
- **File System (FileAccess)**: Visual cloud storage file manager supporting sharing, uploads, downloads, public share tokens, and size allocations.
- **Reports**: Unified report reporting pipeline for users, files, or messages.
- **Admin Panel**: Dedicated admin management portal for users, system metrics, reports audit, and impersonation.
- **Help Center**: Centralized help documents and guides.

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- SQLite3

### Local Development Setup

1. **Clone the repository** and navigate to the project directory:
   ```bash
   cd whoiscekki.cz
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy the sample environment configuration and fill in the required values:
   ```bash
   cp .env.example .env
   ```
   See [Environment Variables](#environment-variables) below for details.

4. **Initialize the Database**:
   Run the Prisma migration tool or push the schema to construct the local SQLite database:
   ```bash
   npx prisma db push
   ```

5. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

---

## Environment Variables

The application requires the following environment variables. Ensure they are configured in your `.env` file for local development, and in your hosting provider's dashboard for production.

### Database Configuration
- `DATABASE_URL`: The SQLite connection URL (e.g., `file:./whoiscekki.db`).

### Authentication & Secrets
- `AUTH_SECRET`: A secure, cryptographically random 32-byte string used for signing cookies and user sessions. You can generate one via:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `SESSION_SECRET`: Session salt key used by session handlers.
- `JWT_SECRET`: Secret key used for JSON Web Token signing.

### Mailing Credentials
- `RESEND_API_KEY`: API key from [Resend](https://resend.com) for dispatching verification and reset emails.

### Application Settings
- `APP_URL`: The public-facing primary URL of the application (e.g., `http://localhost:3000` or `https://whoiscekki.cz`).
- `NEXT_PUBLIC_APP_URL`: Mirror of the main application URL used on client-side routines.

### Google OAuth Integration
- `GOOGLE_CLIENT_ID`: Google Client ID obtained from the [Google Cloud Console](https://console.cloud.google.com/).
- `GOOGLE_CLIENT_SECRET`: Google Client Secret from the Cloud Console.
- `GOOGLE_CALLBACK_URL`: Redirect URL registered in your credentials panel (e.g., `http://localhost:3000/api/auth/callback/google` in development).

### GitHub OAuth Integration
- `GITHUB_CLIENT_ID`: GitHub Client ID obtained by registering an OAuth app in [Developer Settings](https://github.com/settings/developers).
- `GITHUB_CLIENT_SECRET`: GitHub Client Secret from your registered OAuth app.
- `GITHUB_CALLBACK_URL`: Redirect URL registered in your app settings (e.g., `http://localhost:3000/api/auth/callback/github` in development).

---

## OAuth Credentials Setup

### Google Developer Console
1. Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Search for and open **APIs & Services** > **OAuth consent screen**. Set user type to External and fill out the details.
4. Go to **Credentials** > **Create Credentials** > **OAuth client ID**.
5. Select **Web application** as application type.
6. Under **Authorized redirect URIs**, add your callback URL:
   - Development: `http://localhost:3000/api/auth/callback/google`
   - Production: `https://your-domain.cz/api/auth/callback/google`
7. Copy the generated Client ID and Client Secret into your `.env` file.

### GitHub Developer Settings
1. Go to your GitHub profile settings and navigate to **Developer settings** > **OAuth Apps**.
2. Click **New OAuth App**.
3. Fill out the application name and homepage URL.
4. In the **Authorization callback URL** field, enter:
   - Development: `http://localhost:3000/api/auth/callback/github`
   - Production: `https://your-domain.cz/api/auth/callback/github`
5. Click **Register application**.
6. Generate a new Client Secret.
7. Copy both the Client ID and Client Secret into your `.env` file.

---

## Production Deployment

1. **Verify environment variables**: Ensure all secrets (`AUTH_SECRET`, client credentials, database connection) are configured securely in your hosting environment.
2. **Build the production bundle**:
   ```bash
   npm run build
   ```
3. **Run database migrations**: Ensure database is in sync with production:
   ```bash
   npx prisma db push
   ```
4. **Start the application**:
   ```bash
   npm run start
   ```
