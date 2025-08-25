const axios = require('axios');

class SmartleadAPI {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseURL = 'https://server.smartlead.ai/api/v1';
        this.client = axios.create({
            baseURL: this.baseURL,
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });
    }

    async getCampaigns() {
        try {
            const response = await this.client.get('/campaigns');
            return response.data;
        } catch (error) {
            console.error('Error fetching Smartlead campaigns:', error.message);
            throw error;
        }
    }

    async getCampaignLeads(campaignId) {
        try {
            const response = await this.client.get(`/campaigns/${campaignId}/leads`);
            return response.data;
        } catch (error) {
            console.error('Error fetching campaign leads:', error.message);
            throw error;
        }
    }

    async getEmailReplies(campaignId, leadId = null) {
        try {
            let endpoint = `/campaigns/${campaignId}/replies`;
            if (leadId) {
                endpoint += `?lead_id=${leadId}`;
            }
            
            const response = await this.client.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('Error fetching email replies:', error.message);
            throw error;
        }
    }

    async sendReply(campaignId, leadId, message, subject) {
        try {
            const payload = {
                lead_id: leadId,
                message: message,
                subject: subject
            };

            const response = await this.client.post(`/campaigns/${campaignId}/reply`, payload);
            return response.data;
        } catch (error) {
            console.error('Error sending reply via Smartlead:', error.message);
            throw error;
        }
    }

    async markLeadAsInterested(campaignId, leadId) {
        try {
            const payload = {
                lead_id: leadId,
                status: 'interested'
            };

            const response = await this.client.put(`/campaigns/${campaignId}/leads/${leadId}/status`, payload);
            return response.data;
        } catch (error) {
            console.error('Error marking lead as interested:', error.message);
            throw error;
        }
    }

    async addLeadToSequence(campaignId, leadId, sequenceId) {
        try {
            const payload = {
                lead_id: leadId,
                sequence_id: sequenceId
            };

            const response = await this.client.post(`/campaigns/${campaignId}/sequences/${sequenceId}/leads`, payload);
            return response.data;
        } catch (error) {
            console.error('Error adding lead to sequence:', error.message);
            throw error;
        }
    }

    async scheduleFollowUp(campaignId, leadId, followUpDate, message) {
        try {
            const payload = {
                lead_id: leadId,
                scheduled_date: followUpDate,
                message: message
            };

            const response = await this.client.post(`/campaigns/${campaignId}/schedule-followup`, payload);
            return response.data;
        } catch (error) {
            console.error('Error scheduling follow-up:', error.message);
            throw error;
        }
    }

    formatEmailForDashboard(smartleadEmail) {
        return {
            id: smartleadEmail.id,
            sender: {
                name: smartleadEmail.lead_name || 'Unknown',
                email: smartleadEmail.lead_email,
                avatar: this.generateAvatar(smartleadEmail.lead_name || smartleadEmail.lead_email)
            },
            subject: smartleadEmail.subject || 'No Subject',
            preview: this.truncateText(smartleadEmail.message || '', 150),
            content: smartleadEmail.message || '',
            time: this.formatTime(smartleadEmail.created_at),
            source: 'smartlead',
            unread: !smartleadEmail.is_read,
            priority: this.determinePriority(smartleadEmail),
            campaignId: smartleadEmail.campaign_id,
            leadId: smartleadEmail.lead_id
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

    determinePriority(email) {
        if (email.message && email.message.toLowerCase().includes('urgent')) return 'high';
        if (email.message && (
            email.message.toLowerCase().includes('interested') ||
            email.message.toLowerCase().includes('demo') ||
            email.message.toLowerCase().includes('call')
        )) return 'high';
        if (email.message && email.message.toLowerCase().includes('not interested')) return 'low';
        return 'medium';
    }

    async syncEmailsToDatabase(EmailDB) {
        try {
            const campaigns = await this.getCampaigns();
            let allEmails = [];

            for (const campaign of campaigns.data || []) {
                const replies = await this.getEmailReplies(campaign.id);
                
                if (replies.data) {
                    const formattedEmails = replies.data.map(email => 
                        this.formatEmailForDashboard(email)
                    );
                    allEmails = allEmails.concat(formattedEmails);
                }
            }

            for (const email of allEmails) {
                EmailDB.addEmail(email, (err) => {
                    if (err) console.error('Error adding Smartlead email to DB:', err);
                });
            }

            console.log(`Synced ${allEmails.length} emails from Smartlead`);
            return allEmails.length;
        } catch (error) {
            console.error('Error syncing Smartlead emails:', error.message);
            throw error;
        }
    }
}

module.exports = SmartleadAPI;