#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const harakaConfigDir = path.join(__dirname, '..', 'haraka-config');

console.log('🚀 Setting up Haraka SMTP server...');

// Create Haraka configuration directory
if (!fs.existsSync(harakaConfigDir)) {
    fs.mkdirSync(harakaConfigDir, { recursive: true });
    console.log('✅ Created Haraka config directory');
}

// Create basic Haraka configuration files
const configs = {
    // Main SMTP configuration
    'smtp.ini': `
; SMTP Server Configuration
listen=[::0]:2525,0.0.0.0:2525
; For production, use port 25: listen=[::0]:25,0.0.0.0:25

; Connection settings
max_connections=1000
max_connections_per_ip=50

; Timeout settings
timeout=30

; Enable STARTTLS (optional)
; tls_key=/path/to/private.key
; tls_cert=/path/to/certificate.crt
`,

    // Plugin configuration
    'plugins': `
# Core plugins for basic SMTP functionality
connect.geoip
connect.fcrdns
connect.p0f
mail_from.is_resolvable
rcpt_to.in_host_list
data.headers
data.uribl
spf
dkim_verify
attachment
clamd
karma
access
helo.checks
mail_from.checks
rcpt_to.checks
data.checks
queue/tempmail_queue
`,

    // Host list for accepted domains
    'host_list': `
tempmail.local
temp-email.local
disposable.local
throwaway.local
mail.tempmail.local
`,

    // Logging configuration
    'log.ini': `
[main]
level=INFO
timestamps=true

[file]
enabled=true
filename=/tmp/haraka.log

[console]
enabled=true
`,

    // Access control
    'access.ini': `
[white]
# Allow all for temporary email service

[black]
# Block known spam sources

[grey]
# Greylist settings
`,

    // Data checks
    'data.checks.ini': `
[main]
max_size=10485760
max_lines=1000
max_recipients=100
`,

    // Connection settings
    'connect.ini': `
[main]
max_connections=1000
max_connections_per_ip=50
`,

    // DKIM settings
    'dkim_verify.ini': `
[main]
timeout=30
`,

    // SPF settings
    'spf.ini': `
[main]
timeout=30
`,

    // Karma settings
    'karma.ini': `
[main]
tarpit_delay=0
`,

    // HELO checks
    'helo.checks.ini': `
[main]
check_match_re=true
check_bare_ip=true
check_dynamic=true
check_big_company=true
check_literal_mismatch=true
check_no_dot=true
`,

    // Mail from checks
    'mail_from.checks.ini': `
[main]
allow_long_tld=true
`,

    // RCPT to checks
    'rcpt_to.checks.ini': `
[main]
max_recipients=100
`
};

// Write configuration files
Object.entries(configs).forEach(([filename, content]) => {
    const filePath = path.join(harakaConfigDir, filename);
    fs.writeFileSync(filePath, content.trim());
    console.log(`✅ Created ${filename}`);
});

// Create plugins directory
const pluginsDir = path.join(harakaConfigDir, 'plugins');
if (!fs.existsSync(pluginsDir)) {
    fs.mkdirSync(pluginsDir, { recursive: true });
    console.log('✅ Created plugins directory');
}

console.log('🎉 Haraka configuration setup complete!');
console.log('📁 Configuration directory:', harakaConfigDir);
console.log('🚀 Run "npm run haraka" to start the SMTP server');
