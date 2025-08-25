const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'emails.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS emails (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_name TEXT NOT NULL,
            sender_email TEXT NOT NULL,
            sender_avatar TEXT,
            subject TEXT NOT NULL,
            preview TEXT,
            content TEXT,
            time TEXT NOT NULL,
            source TEXT NOT NULL,
            unread BOOLEAN DEFAULT 1,
            priority TEXT DEFAULT 'medium',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS replies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email_id INTEGER,
            message TEXT NOT NULL,
            sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (email_id) REFERENCES emails (id)
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS integrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            status TEXT DEFAULT 'disconnected',
            api_key TEXT,
            last_sync DATETIME,
            settings JSON
        )
    `);

    const integrations = [
        { name: 'smartlead', status: 'connected' },
        { name: 'gohighlevel', status: 'connected' },
        { name: 'gmail', status: 'disconnected' }
    ];

    integrations.forEach(integration => {
        db.run(`
            INSERT OR IGNORE INTO integrations (name, status) 
            VALUES (?, ?)
        `, [integration.name, integration.status]);
    });

    const sampleEmails = [
        {
            sender_name: 'John Doe',
            sender_email: 'john@example.com',
            sender_avatar: 'JD',
            subject: 'RE: Your marketing proposal',
            preview: 'Thanks for the proposal! I\'m interested in discussing this further. Could we schedule a call for next week?',
            content: 'Hi there,\n\nThanks for the detailed proposal you sent over. I\'ve had a chance to review it with my team, and we\'re definitely interested in discussing this further.\n\nCould we schedule a call for next week to go over the specifics? I\'m available Tuesday through Thursday between 2-4 PM EST.\n\nLooking forward to hearing from you!\n\nBest,\nJohn',
            time: '2 minutes ago',
            source: 'smartlead',
            unread: 1,
            priority: 'high'
        },
        {
            sender_name: 'Sarah Miller',
            sender_email: 'sarah@example.com',
            sender_avatar: 'SM',
            subject: 'Question about pricing',
            preview: 'Hi there, I received your cold email about the software solution. Can you provide more details about the pricing structure?',
            content: 'Hi,\n\nI received your cold email about the software solution you\'re offering. It looks interesting, but I need more information before we can move forward.\n\nCan you provide more details about:\n- Pricing structure for different tiers\n- Implementation timeline\n- Support options\n- Trial period availability\n\nThanks!',
            time: '1 hour ago',
            source: 'ghl',
            unread: 0,
            priority: 'medium'
        },
        {
            sender_name: 'Michael Johnson',
            sender_email: 'michael@example.com',
            sender_avatar: 'MJ',
            subject: 'Not interested right now',
            preview: 'Thank you for reaching out. While this looks interesting, we\'re not ready to make any changes to our current setup...',
            content: 'Hi,\n\nThank you for reaching out about your solution. While this looks interesting and well-thought-out, we\'re not ready to make any changes to our current setup at this time.\n\nWe\'re in the middle of a major project rollout and won\'t be considering new tools until Q2 next year.\n\nFeel free to reach out again in a few months.\n\nBest regards,\nMichael',
            time: '3 hours ago',
            source: 'smartlead',
            unread: 1,
            priority: 'low'
        },
        {
            sender_name: 'Lisa Wong',
            sender_email: 'lisa@example.com',
            sender_avatar: 'LW',
            subject: 'Demo request',
            preview: 'Your email caught my attention. I\'d like to see a demo of your platform. When would be a good time?',
            content: 'Hello,\n\nYour email about the marketing automation platform really caught my attention. We\'ve been looking for a solution exactly like this.\n\nI\'d like to schedule a demo to see the platform in action. When would be a good time for you? I\'m generally available:\n\n- Mondays: 10 AM - 12 PM\n- Wednesdays: 2 PM - 5 PM  \n- Fridays: 9 AM - 11 AM\n\nAll times are PST.\n\nLooking forward to the demo!\n\nBest,\nLisa',
            time: '5 hours ago',
            source: 'gmail',
            unread: 0,
            priority: 'high'
        }
    ];

    sampleEmails.forEach(email => {
        db.run(`
            INSERT OR IGNORE INTO emails 
            (sender_name, sender_email, sender_avatar, subject, preview, content, time, source, unread, priority)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            email.sender_name,
            email.sender_email, 
            email.sender_avatar,
            email.subject,
            email.preview,
            email.content,
            email.time,
            email.source,
            email.unread,
            email.priority
        ]);
    });
});

const EmailDB = {
    getAllEmails: (callback) => {
        db.all('SELECT * FROM emails ORDER BY created_at DESC', callback);
    },

    getEmailById: (id, callback) => {
        db.get('SELECT * FROM emails WHERE id = ?', [id], callback);
    },

    updateEmailAsRead: (id, callback) => {
        db.run('UPDATE emails SET unread = 0 WHERE id = ?', [id], callback);
    },

    addReply: (emailId, message, callback) => {
        db.run('INSERT INTO replies (email_id, message) VALUES (?, ?)', [emailId, message], callback);
    },

    getEmailsByFilter: (filter, search, callback) => {
        let query = 'SELECT * FROM emails WHERE 1=1';
        let params = [];

        if (filter && filter !== 'all') {
            if (filter === 'unread') {
                query += ' AND unread = 1';
            } else if (filter === 'high') {
                query += ' AND priority = ?';
                params.push('high');
            } else {
                query += ' AND source = ?';
                params.push(filter);
            }
        }

        if (search) {
            query += ' AND (sender_name LIKE ? OR subject LIKE ? OR preview LIKE ?)';
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam);
        }

        query += ' ORDER BY created_at DESC';
        
        db.all(query, params, callback);
    },

    getStats: (callback) => {
        const stats = {};
        
        db.get('SELECT COUNT(*) as unread FROM emails WHERE unread = 1', (err, result) => {
            if (err) return callback(err);
            stats.unreadReplies = result.unread;
            
            db.get('SELECT COUNT(*) as total FROM emails', (err, result) => {
                if (err) return callback(err);
                stats.totalConversations = result.total;
                stats.responseRate = '89%';
                stats.avgResponseTime = '2.3h';
                
                callback(null, stats);
            });
        });
    },

    getIntegrationStatus: (callback) => {
        db.all('SELECT name, status FROM integrations', (err, rows) => {
            if (err) return callback(err);
            
            const status = {};
            rows.forEach(row => {
                status[row.name] = row.status;
            });
            
            callback(null, status);
        });
    }
};

module.exports = EmailDB;