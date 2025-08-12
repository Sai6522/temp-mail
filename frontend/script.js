class TempMailApp {
    constructor() {
        this.apiUrl = 'http://localhost:3000/api';
        this.currentEmail = null;
        this.currentCaptcha = null;
        this.refreshInterval = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.generateCaptcha();
    }

    bindEvents() {
        // Captcha events
        document.getElementById('refresh-captcha').addEventListener('click', () => this.generateCaptcha());
        document.getElementById('verify-captcha').addEventListener('click', () => this.verifyCaptcha());
        document.getElementById('captcha-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.verifyCaptcha();
        });

        // Email events
        document.getElementById('copy-email').addEventListener('click', () => this.copyEmail());
        document.getElementById('extend-email').addEventListener('click', () => this.extendEmail());
        document.getElementById('delete-email').addEventListener('click', () => this.deleteEmail());
        document.getElementById('refresh-messages').addEventListener('click', () => this.refreshMessages());
        document.getElementById('simulate-email').addEventListener('click', () => this.simulateTestEmail());
        document.getElementById('generate-new').addEventListener('click', () => this.generateNewEmail());

        // Modal events
        document.getElementById('close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('message-modal').addEventListener('click', (e) => {
            if (e.target.id === 'message-modal') this.closeModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    async generateCaptcha() {
        try {
            this.showLoading();
            const response = await fetch(`${this.apiUrl}/captcha/generate`);
            const data = await response.json();

            if (response.ok) {
                this.currentCaptcha = data;
                document.getElementById('captcha-image').src = data.image;
                document.getElementById('captcha-answer').value = '';
                document.getElementById('captcha-error').textContent = '';
            } else {
                this.showToast('Failed to generate captcha', 'error');
            }
        } catch (error) {
            console.error('Error generating captcha:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async verifyCaptcha() {
        const answer = document.getElementById('captcha-answer').value.trim();
        
        if (!answer) {
            document.getElementById('captcha-error').textContent = 'Please enter the captcha answer';
            return;
        }

        if (!this.currentCaptcha) {
            this.showToast('Please refresh the captcha', 'error');
            return;
        }

        try {
            this.showLoading();
            
            // Generate email with captcha verification
            const response = await fetch(`${this.apiUrl}/email/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    captchaId: this.currentCaptcha.captchaId,
                    captchaAnswer: answer
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentEmail = data;
                this.showEmailSection();
                this.startRefreshInterval();
                this.showToast('Email generated successfully!', 'success');
            } else {
                document.getElementById('captcha-error').textContent = data.error || 'Verification failed';
                if (data.error.includes('captcha')) {
                    this.generateCaptcha(); // Refresh captcha on failure
                }
            }
        } catch (error) {
            console.error('Error verifying captcha:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    showEmailSection() {
        document.getElementById('captcha-section').style.display = 'none';
        document.getElementById('email-section').style.display = 'block';
        document.getElementById('new-email-section').style.display = 'block';

        // Show test button in development (when running on localhost)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            document.getElementById('simulate-email').style.display = 'inline-flex';
        }

        // Update email display
        document.getElementById('temp-email').value = this.currentEmail.email;
        this.updateExpirationTime();
        this.refreshMessages();
    }

    updateExpirationTime() {
        const expiresAt = new Date(this.currentEmail.expiresAt);
        const now = new Date();
        const timeLeft = expiresAt - now;

        if (timeLeft > 0) {
            const minutes = Math.floor(timeLeft / (1000 * 60));
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;

            let timeText = '';
            if (hours > 0) {
                timeText = `Expires in ${hours}h ${remainingMinutes}m`;
            } else {
                timeText = `Expires in ${remainingMinutes}m`;
            }

            document.getElementById('expires-at').textContent = timeText;
        } else {
            document.getElementById('expires-at').textContent = 'Expired';
            this.showToast('Your email has expired', 'warning');
        }
    }

    async copyEmail() {
        try {
            await navigator.clipboard.writeText(this.currentEmail.email);
            this.showToast('Email copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            const input = document.getElementById('temp-email');
            input.select();
            document.execCommand('copy');
            this.showToast('Email copied to clipboard!', 'success');
        }
    }

    async extendEmail() {
        if (!this.currentEmail) return;

        try {
            this.showLoading();
            const response = await fetch(`${this.apiUrl}/email/${this.currentEmail.id}/extend`, {
                method: 'PATCH'
            });

            const data = await response.json();

            if (response.ok) {
                this.currentEmail.expiresAt = data.newExpiresAt;
                this.updateExpirationTime();
                this.showToast('Email extended by 1 hour!', 'success');
            } else {
                this.showToast(data.error || 'Failed to extend email', 'error');
            }
        } catch (error) {
            console.error('Error extending email:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async deleteEmail() {
        if (!this.currentEmail) return;

        if (!confirm('Are you sure you want to delete this email? All messages will be lost.')) {
            return;
        }

        try {
            this.showLoading();
            const response = await fetch(`${this.apiUrl}/email/${this.currentEmail.id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.resetApp();
                this.showToast('Email deleted successfully', 'success');
            } else {
                const data = await response.json();
                this.showToast(data.error || 'Failed to delete email', 'error');
            }
        } catch (error) {
            console.error('Error deleting email:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async refreshMessages() {
        if (!this.currentEmail) return;

        try {
            const response = await fetch(`${this.apiUrl}/email/${this.currentEmail.id}/messages`);
            const data = await response.json();

            if (response.ok) {
                this.displayMessages(data.messages);
                // Update expiration time in case it changed
                if (data.expiresAt) {
                    this.currentEmail.expiresAt = data.expiresAt;
                    this.updateExpirationTime();
                }
            } else {
                if (response.status === 404) {
                    this.showToast('Email expired or not found', 'warning');
                    this.resetApp();
                } else {
                    console.error('Error fetching messages:', data.error);
                }
            }
        } catch (error) {
            console.error('Error refreshing messages:', error);
        }
    }

    displayMessages(messages) {
        const container = document.getElementById('messages-container');
        
        if (!messages || messages.length === 0) {
            container.innerHTML = `
                <div class="no-messages">
                    <i class="fas fa-inbox"></i>
                    <p>No messages yet. Your temporary email is ready to receive emails!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = messages.map(message => `
            <div class="message-item ${message.is_read ? '' : 'unread'}" onclick="tempMailApp.openMessage(${message.id})">
                <div class="message-header">
                    <div class="message-sender">${this.escapeHtml(message.sender)}</div>
                    <div class="message-date">${this.formatDate(message.received_at)}</div>
                </div>
                <div class="message-subject">${this.escapeHtml(message.subject || 'No Subject')}</div>
                <div class="message-preview">${this.escapeHtml(this.truncateText(message.body || '', 100))}</div>
            </div>
        `).join('');
    }

    async openMessage(messageId) {
        try {
            // Find the message in current messages
            const response = await fetch(`${this.apiUrl}/email/${this.currentEmail.id}/messages`);
            const data = await response.json();
            
            if (response.ok) {
                const message = data.messages.find(m => m.id === messageId);
                if (message) {
                    this.showMessageModal(message);
                    
                    // Mark as read if unread
                    if (!message.is_read) {
                        this.markMessageAsRead(messageId);
                    }
                }
            }
        } catch (error) {
            console.error('Error opening message:', error);
            this.showToast('Failed to open message', 'error');
        }
    }

    async markMessageAsRead(messageId) {
        try {
            await fetch(`${this.apiUrl}/email/message/${messageId}/read`, {
                method: 'PATCH'
            });
            // Refresh messages to update read status
            setTimeout(() => this.refreshMessages(), 500);
        } catch (error) {
            console.error('Error marking message as read:', error);
        }
    }

    showMessageModal(message) {
        document.getElementById('modal-subject').textContent = message.subject || 'No Subject';
        document.getElementById('modal-sender').textContent = message.sender;
        document.getElementById('modal-date').textContent = this.formatDate(message.received_at);
        
        // Display HTML content if available, otherwise plain text
        const bodyContent = message.html_body || this.escapeHtml(message.body || '').replace(/\n/g, '<br>');
        document.getElementById('modal-body-content').innerHTML = bodyContent;
        
        document.getElementById('message-modal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('message-modal').style.display = 'none';
    }

    generateNewEmail() {
        this.resetApp();
    }

    resetApp() {
        this.currentEmail = null;
        this.currentCaptcha = null;
        this.stopRefreshInterval();
        
        document.getElementById('captcha-section').style.display = 'block';
        document.getElementById('email-section').style.display = 'none';
        document.getElementById('new-email-section').style.display = 'none';
        
        this.generateCaptcha();
    }

    startRefreshInterval() {
        this.stopRefreshInterval();
        // Refresh messages every 10 seconds
        this.refreshInterval = setInterval(() => {
            this.refreshMessages();
            this.updateExpirationTime();
        }, 10000);
    }

    stopRefreshInterval() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    showLoading() {
        document.getElementById('loading-overlay').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loading-overlay').style.display = 'none';
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.getElementById('toast-container').appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    // Add test email simulation method for development
    async simulateTestEmail() {
        if (!this.currentEmail) {
            this.showToast('No active email to simulate for', 'error');
            return;
        }

        try {
            const response = await fetch(`${this.apiUrl}/test/simulate-email/${this.currentEmail.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.showToast('Test email simulated!', 'success');
                // Refresh messages after a short delay
                setTimeout(() => this.refreshMessages(), 1000);
            } else {
                const data = await response.json();
                this.showToast(data.error || 'Failed to simulate email', 'error');
            }
        } catch (error) {
            console.error('Error simulating email:', error);
            this.showToast('Failed to simulate test email', 'error');
        }
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return date.toLocaleDateString();
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.tempMailApp = new TempMailApp();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.tempMailApp) {
        window.tempMailApp.stopRefreshInterval();
    }
});
