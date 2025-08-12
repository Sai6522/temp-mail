const crypto = require('crypto');

class DomainConfig {
    constructor() {
        this.domains = [
            'tempmail.local',
            'temp-email.local',
            'disposable.local',
            'throwaway.local'
        ];
        
        // Generate random subdomains for better email distribution
        this.subdomains = this.generateSubdomains();
    }

    generateSubdomains() {
        const subdomains = [];
        for (let i = 0; i < 5; i++) {
            const randomString = crypto.randomBytes(4).toString('hex');
            subdomains.push(`mail${randomString}`);
        }
        return subdomains;
    }

    getRandomDomain() {
        const domain = this.domains[Math.floor(Math.random() * this.domains.length)];
        const subdomain = this.subdomains[Math.floor(Math.random() * this.subdomains.length)];
        return `${subdomain}.${domain}`;
    }

    getAllDomains() {
        const allDomains = [];
        this.domains.forEach(domain => {
            this.subdomains.forEach(subdomain => {
                allDomains.push(`${subdomain}.${domain}`);
            });
        });
        return allDomains;
    }

    isValidDomain(email) {
        const emailDomain = email.split('@')[1];
        if (!emailDomain) return false;
        
        return this.getAllDomains().includes(emailDomain) || 
               this.domains.includes(emailDomain);
    }
}

module.exports = DomainConfig;
