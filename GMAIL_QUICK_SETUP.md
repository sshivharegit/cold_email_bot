# Gmail Integration - Quick Setup

## 🚀 Quick Setup (5 minutes)

### 1. Go to Google Cloud Console
- Visit: https://console.cloud.google.com/
- Sign in with your Google account

### 2. Create a New Project
- Click "Select a project" → "New Project"
- Name it: `Cold Email Bot` (or any name)
- Click "Create"

### 3. Enable Gmail API
- In your project, go to "APIs & Services" → "Library"
- Search for "Gmail API"
- Click on it and click "Enable"

### 4. Create OAuth 2.0 Credentials
- Go to "APIs & Services" → "Credentials"
- Click "Create Credentials" → "OAuth 2.0 Client IDs"
- Application type: "Web application"
- Name: `Cold Email Bot Web Client`
- Authorized redirect URIs: `http://localhost:8000/gmail/callback`
- Click "Create"

### 5. Copy Your Credentials
- Copy the **Client ID** and **Client Secret**
- Add them to your `.env` file:

```env
GMAIL_CLIENT_ID=your_client_id_here
GMAIL_CLIENT_SECRET=your_client_secret_here
```

### 6. Test the Integration
- Restart your backend server
- Go to the Review section in your app
- Click "Connect Gmail"
- Authorize the app in the popup window

## ✅ What This Gives You

- **Real Gmail Inbox**: Review actual emails from your Gmail account
- **Read-Only Access**: The app only reads emails (no sending/modifying)
- **Secure OAuth2**: Uses Google's secure authentication
- **Easy Disconnect**: You can disconnect anytime

## 🔒 Security Notes

- Only requests `gmail.readonly` scope
- No access to send, modify, or delete emails
- Tokens are stored in memory (not persistent)
- You can revoke access in your Google Account settings

## 🆘 Troubleshooting

**"Invalid redirect URI" error:**
- Make sure the redirect URI in Google Cloud Console exactly matches: `http://localhost:8001/gmail/callback`

**"Client ID not configured" error:**
- Check that `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET` are set in your `.env` file
- Restart your backend server after adding the credentials

**Connection times out:**
- Make sure you complete the Google authorization in the popup window
- Check that your backend is running on port 8001

## 🎯 Next Steps

Once connected, you can:
- Review real emails from your Gmail inbox
- Generate AI critiques for actual emails
- Switch between Gmail and mock data
- Disconnect Gmail anytime to return to mock data
