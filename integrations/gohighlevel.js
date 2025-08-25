const axios = require('axios');

class GoHighLevelAPI {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseURL = 'https://rest.gohighlevel.com/v1';
        this.client = axios.create({
            baseURL: this.baseURL,
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });
    }

    async getContacts(limit = 100, skip = 0) {
        try {
            const response = await this.client.get('/contacts', {
                params: { limit, skip }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching GHL contacts:', error.message);
            throw error;
        }
    }

    async getContact(contactId) {
        try {
            const response = await this.client.get(`/contacts/${contactId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching GHL contact:', error.message);
            throw error;
        }
    }

    async createContact(contactData) {
        try {
            const payload = {
                firstName: contactData.firstName,
                lastName: contactData.lastName,
                email: contactData.email,
                phone: contactData.phone,
                source: contactData.source || 'unified-email-dashboard',
                tags: contactData.tags || []
            };

            const response = await this.client.post('/contacts', payload);
            return response.data;
        } catch (error) {
            console.error('Error creating GHL contact:', error.message);
            throw error;
        }
    }

    async updateContact(contactId, updateData) {
        try {
            const response = await this.client.put(`/contacts/${contactId}`, updateData);
            return response.data;
        } catch (error) {
            console.error('Error updating GHL contact:', error.message);
            throw error;
        }
    }

    async getConversations(contactId = null) {
        try {
            let endpoint = '/conversations';
            if (contactId) {
                endpoint += `?contactId=${contactId}`;
            }

            const response = await this.client.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('Error fetching GHL conversations:', error.message);
            throw error;
        }
    }

    async sendMessage(conversationId, message, type = 'SMS') {
        try {
            const payload = {
                message: message,
                type: type
            };

            const response = await this.client.post(`/conversations/${conversationId}/messages`, payload);
            return response.data;
        } catch (error) {
            console.error('Error sending message via GHL:', error.message);
            throw error;
        }
    }

    async createTask(contactId, title, description, dueDate = null) {
        try {
            const payload = {
                title: title,
                body: description,
                contactId: contactId,
                dueDate: dueDate
            };

            const response = await this.client.post('/tasks', payload);
            return response.data;
        } catch (error) {
            console.error('Error creating GHL task:', error.message);
            throw error;
        }
    }

    async addContactToWorkflow(contactId, workflowId) {
        try {
            const payload = {
                contactId: contactId,
                workflowId: workflowId
            };

            const response = await this.client.post('/workflows/contacts', payload);
            return response.data;
        } catch (error) {
            console.error('Error adding contact to workflow:', error.message);
            throw error;
        }
    }

    async createOpportunity(contactId, pipelineId, stageId, title, monetaryValue = null) {
        try {
            const payload = {
                contactId: contactId,
                pipelineId: pipelineId,
                stageId: stageId,
                title: title,
                monetaryValue: monetaryValue
            };

            const response = await this.client.post('/opportunities', payload);
            return response.data;
        } catch (error) {
            console.error('Error creating GHL opportunity:', error.message);
            throw error;
        }
    }

    async addContactFromEmail(emailData) {
        try {
            const nameParts = emailData.sender.name.split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';

            const contactData = {
                firstName: firstName,
                lastName: lastName,
                email: emailData.sender.email,
                source: `unified-dashboard-${emailData.source}`,
                tags: ['email-lead', emailData.source, emailData.priority + '-priority']
            };

            const contact = await this.createContact(contactData);
            console.log(`Created GHL contact: ${emailData.sender.name}`);
            return contact;
        } catch (error) {
            console.error('Error adding contact from email:', error.message);
            throw error;
        }
    }

    async scheduleFollowUp(contactId, emailData, followUpDate) {
        try {
            const title = `Follow up with ${emailData.sender.name}`;
            const description = `Follow up on email: "${emailData.subject}"\n\nOriginal message preview: ${emailData.preview}`;
            
            const task = await this.createTask(contactId, title, description, followUpDate);
            console.log(`Scheduled follow-up task for ${emailData.sender.name}`);
            return task;
        } catch (error) {
            console.error('Error scheduling follow-up:', error.message);
            throw error;
        }
    }

    async markAsInterested(contactId, emailData, pipelineId, stageId) {
        try {
            const existingContact = await this.getContact(contactId);
            
            await this.updateContact(contactId, {
                tags: [...(existingContact.tags || []), 'interested', 'hot-lead']
            });

            if (pipelineId && stageId) {
                await this.createOpportunity(
                    contactId,
                    pipelineId,
                    stageId,
                    `Opportunity - ${emailData.sender.name}`,
                    null
                );
            }

            console.log(`Marked ${emailData.sender.name} as interested in GHL`);
            return { success: true };
        } catch (error) {
            console.error('Error marking as interested:', error.message);
            throw error;
        }
    }

    formatMessageForDashboard(ghlMessage) {
        return {
            id: `ghl_${ghlMessage.id}`,
            sender: {
                name: ghlMessage.contactName || 'Unknown',
                email: ghlMessage.contactEmail || '',
                avatar: this.generateAvatar(ghlMessage.contactName)
            },
            subject: `GHL Message - ${ghlMessage.type}`,
            preview: this.truncateText(ghlMessage.body || ghlMessage.message || '', 150),
            content: ghlMessage.body || ghlMessage.message || '',
            time: this.formatTime(ghlMessage.dateAdded || ghlMessage.createdAt),
            source: 'ghl',
            unread: ghlMessage.status !== 'read',
            priority: this.determinePriority(ghlMessage),
            conversationId: ghlMessage.conversationId,
            contactId: ghlMessage.contactId
        };
    }

    generateAvatar(name) {
        if (!name) return '??';
        const parts = name.split(' ');
        return parts.length > 1 
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : `${parts[0][0]}${parts[0][1] || ''}`.toUpperCase();
    }

    truncateText(text, length) {
        return text.length > length ? text.substring(0, length) + '...' : text;
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 60) {
            return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        } else {
            return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        }
    }

    determinePriority(message) {
        const text = (message.body || message.message || '').toLowerCase();
        if (text.includes('urgent') || text.includes('asap')) return 'high';
        if (text.includes('interested') || text.includes('demo') || text.includes('call')) return 'high';
        if (text.includes('not interested') || text.includes('stop')) return 'low';
        return 'medium';
    }

    async syncMessagesToDatabase(EmailDB) {
        try {
            const conversations = await this.getConversations();
            let allMessages = [];

            for (const conversation of conversations.conversations || []) {
                const messages = conversation.messages || [];
                const formattedMessages = messages
                    .filter(msg => msg.direction === 'inbound')
                    .map(msg => this.formatMessageForDashboard(msg));
                
                allMessages = allMessages.concat(formattedMessages);
            }

            for (const message of allMessages) {
                EmailDB.addEmail(message, (err) => {
                    if (err) console.error('Error adding GHL message to DB:', err);
                });
            }

            console.log(`Synced ${allMessages.length} messages from GoHighLevel`);
            return allMessages.length;
        } catch (error) {
            console.error('Error syncing GHL messages:', error.message);
            throw error;
        }
    }
}

module.exports = GoHighLevelAPI;