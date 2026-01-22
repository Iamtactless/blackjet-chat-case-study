# Push Notification Testing Guide

This guide explains how to test push notifications for the chat system using the demo HTML file.

## Overview

The chat system supports Firebase Cloud Messaging (FCM) push notifications for both users and admins. This demo allows you to test:

- **User Push Notifications**: When an admin sends a message to a user
- **Admin Push Notifications**: When a user sends a message to assigned admins

## Prerequisites

### 1. Firebase Setup

Ensure Firebase is properly configured in your environment:

```bash
# Check if push notifications are enabled
ENABLE_PUSH_NOTIFICATIONS=true

# Firebase service account configuration
# Either via file path:
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json

# Or via environment variables:
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
```

### 2. Service Account File

Place your Firebase service account JSON file at:
```
apps/chat-api/firebase-service-account.json
```

The service account must have Firebase Cloud Messaging permissions.

### 3. Browser Support

- **Chrome/Edge**: Full support
- **Firefox**: Service worker support required
- **Safari**: Limited support (requires HTTPS)
- **Mobile browsers**: Supported (Chrome Mobile, Safari Mobile)

## Setup Instructions

### 1. Start the Chat API

```bash
# Start the chat API in development mode
pnpm run dev:chat

# Or start all services
pnpm run dev
```

The API will be available at `http://localhost:3002` (chat API default port).

### 2. Configure Environment

Create/update `.env` file in `apps/chat-api/`:

```env
# Enable push notifications
ENABLE_PUSH_NOTIFICATIONS=true

# Firebase configuration
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json

# Database configuration (ensure both databases are running)
DATABASE_URL=postgresql://postgres:password@localhost:5432/blackjet_main
PAYMENT_DATABASE_URL=postgresql://postgres:password@localhost:5432/blackjet_payment
```

### 3. Start Local Database (if needed)

```bash
# Start PostgreSQL containers
./scripts/start-local-db.sh

# Run database migrations
pnpm run db:migrate
```

## Testing Scenarios

### Scenario 1: User to Admin Notifications

1. **Open Admin Connection**
   - Navigate to `http://localhost:3002/demo/test-push-notifications.html`
   - Set **Connection Type** to "Admin"
   - Enter Admin ID (e.g., "admin-123")
   - Click "Connect"

2. **Open User Connection**
   - Open a new browser tab/window
   - Navigate to the same URL
   - Set **Connection Type** to "User"
   - Enter User ID (e.g., "user-123")
   - Click "Connect"

3. **Enable Push Notifications**
   - In both tabs, click "Enable Push Notifications"
   - Allow browser notifications when prompted
   - Check for successful FCM token registration in logs

4. **Test Message Flow**
   - In the User tab, send a message: "Hello admin!"
   - **Expected**: Admin should receive a push notification
   - Check browser notification in Admin tab
   - Check console logs for delivery confirmation

### Scenario 2: Admin to User Notifications

1. **Setup Connections**
   - Follow steps 1-3 from Scenario 1 to establish connections
   - Ensure both have push notifications enabled

2. **Test Message Flow**
   - In the Admin tab, send a message: "Hello user!"
   - **Expected**: User should receive a push notification
   - Check browser notification in User tab
   - Check console logs for delivery confirmation

### Scenario 3: Multiple Admins

1. **Setup Multiple Admins**
   - Open multiple admin connections with different Admin IDs
   - Assign them to the same session
   - Enable push notifications for all admins

2. **Test Broadcast**
   - Send a message from the user
   - **Expected**: All assigned admins should receive notifications

## Understanding the Logs

### Connection Logs

```
[Socket.IO] Connected to server
[Socket.IO] Connection type: admin
[Socket.IO] Admin ID: admin-123
[Socket.IO] Firebase FCM token: fcm_token_abc123...
```

### Message Delivery Logs

```
[Push Notification] Sending push notification
[Push Notification] Recipient: admin-123 (admin)
[Push Notification] Payload: {
  title: "Message from User",
  body: "Hello admin!",
  sessionId: "session-456",
  messageId: "msg-789"
}
[Push Notification] FCM message sent successfully
[Push Notification] Message ID: fcm-msg-123456
```

### Success Indicators

- ✅ "Push notification sent successfully"
- ✅ "FCM message sent successfully"
- ✅ Browser notification appears
- ✅ Message ID is logged

### Error Indicators

- ❌ "No Firebase token available"
- ❌ "Invalid Firebase token"
- ❌ "Firebase Messaging not initialized"
- ❌ "Failed to send push notification"

## Troubleshooting

### Common Issues

#### 1. No Push Notifications Received

**Check List:**
- [ ] `ENABLE_PUSH_NOTIFICATIONS=true` in environment
- [ ] Firebase service account file exists and is valid
- [ ] Browser notifications are allowed
- [ ] FCM token is registered (check logs)
- [ ] Admin and user are in the same session

**Debug Steps:**
```bash
# Check API logs
pnpm run dev:chat

# Look for these messages:
# - "Firebase Messaging initialized successfully"
# - "Push notification sent successfully"
# - "FCM message sent successfully"
```

#### 2. "No Firebase token available"

**Causes:**
- User hasn't allowed browser notifications
- Service worker failed to register
- Firebase SDK initialization failed

**Solutions:**
- Allow notifications in browser settings
- Check browser console for JavaScript errors
- Verify Firebase configuration
- Refresh the page and try again

#### 3. "Firebase Messaging not initialized"

**Causes:**
- Missing or invalid service account file
- Firebase configuration issues
- Server-side initialization failure

**Solutions:**
- Verify service account file path and content
- Check environment variables
- Restart the chat API server

#### 4. Admin notifications not working

**Root Cause**: This was the main issue that was recently fixed. The system now correctly routes admin notifications through the `admin_chat_status` repository instead of the `user_logged_information` repository.

**Verification**: After the fix, admin notifications should work correctly. Check logs for:
```
[Push Notification] Recipient: admin-123 (admin)
[Push Notification] Using admin repository for token retrieval
```

### Browser-Specific Issues

#### Chrome/Edge
- Ensure notifications are allowed in browser settings
- Check for blocked content in the address bar
- Verify the site is not in incognito mode

#### Firefox
- Ensure push notifications are enabled in about:config
- Check service worker registration
- Verify site permissions

#### Safari
- Requires HTTPS connection
- Check notification preferences in System Preferences
- Ensure the website is added to Home Screen for full functionality

## Advanced Testing

### Testing with Real Devices

1. **Mobile Testing**
   - Access the demo from mobile browser
   - Test push notifications on mobile devices
   - Verify background notification delivery

2. **Cross-Browser Testing**
   - Test in different browsers simultaneously
   - Verify notification behavior varies by platform

### Testing Failure Scenarios

1. **Invalid Tokens**
   - Clear browser data to invalidate tokens
   - Verify token invalidation handling
   - Check that tokens are marked as invalid in database

2. **Network Issues**
   - Test with slow/intermittent connectivity
   - Verify message queuing behavior
   - Check retry mechanisms

3. **Firebase Service Outage**
   - Mock Firebase service failures
   - Verify graceful degradation
   - Check error logging and user feedback

## Monitoring and Debugging

### Database Monitoring

Check push notification status in the database:

```sql
-- Check admin chat status with Firebase tokens
SELECT admin_id, firebase_device_token, is_token_valid
FROM admin_chat_status
WHERE firebase_device_token IS NOT NULL;

-- Check user logged information with Firebase tokens
SELECT user_id, firebase_device_token, is_token_valid
FROM user_logged_information
WHERE firebase_device_token IS NOT NULL;
```

### Log Analysis

Monitor these log patterns:

```
# Successful initialization
[FirebaseMessagingService] Firebase Messaging initialized successfully

# Token registration
[PushNotificationService] Firebase token registered for user-123

# Message sending
[SendPushNotificationUseCase] Sending push notification to admin-123

# Delivery success
[PushNotificationService] Push notification sent successfully
```

## Performance Considerations

- **Batch Notifications**: System supports batch sending to multiple recipients
- **Token Validation**: Automatic token validation before sending
- **Rate Limiting**: Firebase has rate limits (monitor for "too many messages" errors)
- **Background Processing**: Push notifications are non-blocking to main chat flow

## Security Notes

- Firebase service account contains sensitive credentials
- Store service account file securely, never commit to version control
- Use environment-specific configurations
- Monitor for unauthorized FCM token usage

## Support

If issues persist:

1. Check the chat API logs: `pnpm run dev:chat`
2. Verify Firebase console configuration
3. Test with the official Firebase messaging demo
4. Check browser developer console for JavaScript errors
5. Verify network connectivity to Firebase servers

For the most recent updates and debugging information, refer to the main application logs and Firebase documentation.