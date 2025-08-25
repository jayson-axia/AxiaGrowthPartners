# Unified Email Dashboard

A comprehensive Node.js application that provides a unified interface for managing email conversations from multiple platforms including Smartlead, GoHighLevel, and Gmail.

## Features

- **Unified Email Management**: View and manage emails from multiple platforms in one dashboard
- **Real-time Sync**: Automatic synchronization with Smartlead and GoHighLevel
- **Quick Reply System**: Send replies directly from the dashboard
- **Smart Filtering**: Filter emails by source, read status, and priority
- **Advanced Search**: Search through conversations by sender, subject, or content
- **Integration Actions**: Mark leads as interested, schedule follow-ups, add to sequences
- **Statistics Dashboard**: Track response rates, conversation counts, and performance metrics

## Supported Platforms

- ✅ **Smartlead**: Full integration with campaigns, leads, and replies
- ✅ **GoHighLevel**: Contact management, conversations, and workflow automation
- 🚧 **Gmail**: Basic support (expandable)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd AxiaGrowth
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit the `.env` file with your API keys and configuration:
```env
PORT=3000
SMARTLEAD_API_KEY=your_smartlead_api_key_here
GOHIGHLEVEL_API_KEY=your_gohighlevel_api_key_here
```

4. Start the application:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

5. Open your browser and navigate to `http://localhost:3000`

## API Endpoints

### Email Management
- `GET /` - Main dashboard
- `GET /api/emails` - Get filtered emails
- `GET /api/email/:id` - Get specific email details
- `POST /api/reply` - Send email reply

### Actions
- `POST /api/action/mark-interested` - Mark contact as interested
- `POST /api/action/schedule-followup` - Schedule follow-up task
- `POST /api/action/add-to-sequence` - Add to nurture sequence
- `POST /api/action/add-to-ghl` - Add contact to GoHighLevel

### Statistics
- `GET /api/stats` - Get dashboard statistics
- `GET /api/integration-status` - Get integration connection status

## Database Schema

The application uses SQLite with the following main tables:

### emails
- `id` (Primary Key)
- `sender_name`, `sender_email`, `sender_avatar`
- `subject`, `preview`, `content`
- `time`, `source`, `unread`, `priority`
- `created_at`, `updated_at`

### replies
- `id` (Primary Key)
- `email_id` (Foreign Key)
- `message`, `sent_at`

### integrations
- `id` (Primary Key)
- `name`, `status`, `api_key`, `last_sync`, `settings`

## Integration Details

### Smartlead Integration

The Smartlead integration provides:
- Campaign management
- Lead tracking
- Email reply handling
- Sequence management
- Lead status updates

Key methods:
```javascript
const smartlead = new SmartleadAPI(apiKey);
await smartlead.getCampaigns();
await smartlead.sendReply(campaignId, leadId, message, subject);
await smartlead.markLeadAsInterested(campaignId, leadId);
```

### GoHighLevel Integration

The GoHighLevel integration provides:
- Contact management
- Conversation handling
- Task creation
- Workflow automation
- Opportunity management

Key methods:
```javascript
const ghl = new GoHighLevelAPI(apiKey);
await ghl.createContact(contactData);
await ghl.scheduleFollowUp(contactId, emailData, followUpDate);
await ghl.markAsInterested(contactId, emailData, pipelineId, stageId);
```

## Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)
- `SMARTLEAD_API_KEY`: Your Smartlead API key
- `GOHIGHLEVEL_API_KEY`: Your GoHighLevel API key
- `DATABASE_PATH`: SQLite database file path
- `SYNC_INTERVAL_MINUTES`: How often to sync with external APIs
- `MAX_EMAILS_PER_SYNC`: Maximum emails to fetch per sync

### Dashboard Customization

The dashboard supports various customization options:
- Filter by email source (Smartlead, GoHighLevel, Gmail)
- Filter by read status (Read, Unread)
- Filter by priority (High, Medium, Low)
- Real-time search functionality
- Responsive design for mobile and desktop

## Development

### Project Structure
```
AxiaGrowth/
├── server.js              # Main Express server
├── database.js            # SQLite database operations
├── views/
│   └── dashboard.ejs      # Main dashboard template
├── integrations/
│   ├── smartlead.js       # Smartlead API integration
│   └── gohighlevel.js     # GoHighLevel API integration
├── package.json           # Dependencies and scripts
└── README.md             # This file
```

### Adding New Integrations

To add a new email platform integration:

1. Create a new file in `integrations/` directory
2. Implement the required methods:
   - `formatEmailForDashboard()`
   - `sendReply()`
   - `syncEmailsToDatabase()`
3. Update the server to use the new integration
4. Add configuration options to `.env`

### API Response Format

All API endpoints return JSON in the following format:

Success:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {...}
}
```

Error:
```json
{
  "success": false,
  "error": "Error message here"
}
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure the database file has proper permissions
   - Check the `DATABASE_PATH` environment variable

2. **API Integration Failures**
   - Verify API keys are correct and active
   - Check API rate limits
   - Ensure proper network connectivity

3. **Port Already in Use**
   - Change the `PORT` environment variable
   - Stop other applications using the same port

### Logs

The application logs important events to the console:
- Email sync operations
- API request errors
- Database operations
- Integration status changes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the GitHub repository
- Check the documentation for API-specific questions
- Review the troubleshooting section for common issues