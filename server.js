const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const EmailDB = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get('/', (req, res) => {
    EmailDB.getAllEmails((err, emails) => {
        if (err) {
            console.error('Error fetching emails:', err);
            return res.status(500).send('Internal Server Error');
        }

        const formattedEmails = emails.map(email => ({
            id: email.id,
            sender: {
                name: email.sender_name,
                email: email.sender_email,
                avatar: email.sender_avatar
            },
            subject: email.subject,
            preview: email.preview,
            time: email.time,
            source: email.source,
            unread: email.unread === 1,
            priority: email.priority
        }));

        EmailDB.getStats((err, stats) => {
            if (err) {
                console.error('Error fetching stats:', err);
                return res.status(500).send('Internal Server Error');
            }

            EmailDB.getIntegrationStatus((err, integrationStatus) => {
                if (err) {
                    console.error('Error fetching integration status:', err);
                    return res.status(500).send('Internal Server Error');
                }

                res.render('dashboard', {
                    emails: formattedEmails,
                    stats: stats,
                    integrationStatus: integrationStatus
                });
            });
        });
    });
});

app.get('/api/emails', (req, res) => {
    const { filter, search } = req.query;
    
    EmailDB.getEmailsByFilter(filter, search, (err, emails) => {
        if (err) {
            console.error('Error fetching filtered emails:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        const formattedEmails = emails.map(email => ({
            id: email.id,
            sender: {
                name: email.sender_name,
                email: email.sender_email,
                avatar: email.sender_avatar
            },
            subject: email.subject,
            preview: email.preview,
            time: email.time,
            source: email.source,
            unread: email.unread === 1,
            priority: email.priority
        }));

        res.json(formattedEmails);
    });
});

app.get('/api/email/:id', (req, res) => {
    const emailId = parseInt(req.params.id);
    
    EmailDB.getEmailById(emailId, (err, email) => {
        if (err) {
            console.error('Error fetching email:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        if (!email) {
            return res.status(404).json({ error: 'Email not found' });
        }

        const formattedEmail = {
            id: email.id,
            sender: {
                name: email.sender_name,
                email: email.sender_email,
                avatar: email.sender_avatar
            },
            subject: email.subject,
            preview: email.preview,
            content: email.content,
            time: email.time,
            source: email.source,
            unread: email.unread === 1,
            priority: email.priority
        };

        res.json(formattedEmail);
    });
});

app.post('/api/reply', (req, res) => {
    const { emailId, message, subject } = req.body;
    
    if (!emailId || !message) {
        return res.status(400).json({ error: 'Email ID and message are required' });
    }

    EmailDB.getEmailById(parseInt(emailId), (err, email) => {
        if (err) {
            console.error('Error fetching email:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        if (!email) {
            return res.status(404).json({ error: 'Email not found' });
        }

        EmailDB.addReply(emailId, message, (err) => {
            if (err) {
                console.error('Error saving reply:', err);
                return res.status(500).json({ error: 'Internal Server Error' });
            }

            EmailDB.updateEmailAsRead(emailId, (err) => {
                if (err) {
                    console.error('Error marking email as read:', err);
                }

                console.log(`Sending reply to ${email.sender_email}: ${message}`);
                
                res.json({ 
                    success: true, 
                    message: 'Reply sent successfully',
                    emailId: emailId
                });
            });
        });
    });
});

app.post('/api/action/:action', (req, res) => {
    const { action } = req.params;
    const { emailId } = req.body;
    
    EmailDB.getEmailById(parseInt(emailId), (err, email) => {
        if (err) {
            console.error('Error fetching email:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        if (!email) {
            return res.status(404).json({ error: 'Email not found' });
        }

        switch (action) {
            case 'mark-interested':
                console.log(`Marked ${email.sender_name} as interested`);
                break;
            case 'schedule-followup':
                console.log(`Scheduled follow-up for ${email.sender_name}`);
                break;
            case 'add-to-sequence':
                console.log(`Added ${email.sender_name} to nurture sequence`);
                break;
            case 'add-to-ghl':
                console.log(`Added ${email.sender_name} to GoHighLevel`);
                break;
            default:
                return res.status(400).json({ error: 'Invalid action' });
        }

        res.json({ 
            success: true, 
            message: `${action} completed successfully`,
            emailId: emailId
        });
    });
});

app.get('/api/stats', (req, res) => {
    EmailDB.getStats((err, stats) => {
        if (err) {
            console.error('Error fetching stats:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.json(stats);
    });
});

app.get('/api/integration-status', (req, res) => {
    EmailDB.getIntegrationStatus((err, integrationStatus) => {
        if (err) {
            console.error('Error fetching integration status:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.json(integrationStatus);
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Unified Email Dashboard server running on http://localhost:${PORT}`);
    console.log('📧 Access your dashboard at http://localhost:3000');
});