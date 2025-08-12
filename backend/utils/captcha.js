const { getDatabase } = require('../database/db');

// Simple math captcha generator
const generateMathCaptcha = () => {
  const operations = ['+', '-', '*'];
  const operation = operations[Math.floor(Math.random() * operations.length)];
  
  let num1, num2, answer;
  
  switch (operation) {
    case '+':
      num1 = Math.floor(Math.random() * 50) + 1;
      num2 = Math.floor(Math.random() * 50) + 1;
      answer = num1 + num2;
      break;
    case '-':
      num1 = Math.floor(Math.random() * 50) + 25;
      num2 = Math.floor(Math.random() * 25) + 1;
      answer = num1 - num2;
      break;
    case '*':
      num1 = Math.floor(Math.random() * 10) + 1;
      num2 = Math.floor(Math.random() * 10) + 1;
      answer = num1 * num2;
      break;
  }
  
  return {
    challenge: `${num1} ${operation} ${num2} = ?`,
    answer: answer.toString(),
    image: generateCaptchaImage(`${num1} ${operation} ${num2} = ?`)
  };
};

// Simple text captcha generator
const generateTextCaptcha = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  
  for (let i = 0; i < 6; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  return {
    challenge: 'Enter the text shown in the image',
    answer: result,
    image: generateCaptchaImage(result)
  };
};

// Generate simple SVG captcha image
const generateCaptchaImage = (text) => {
  const width = 200;
  const height = 80;
  const fontSize = 24;
  
  // Add some noise and distortion
  const noiseLines = [];
  for (let i = 0; i < 5; i++) {
    const x1 = Math.random() * width;
    const y1 = Math.random() * height;
    const x2 = Math.random() * width;
    const y2 = Math.random() * height;
    noiseLines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ccc" stroke-width="1"/>`);
  }
  
  // Random colors for text
  const colors = ['#333', '#666', '#999', '#444', '#555'];
  const textColor = colors[Math.floor(Math.random() * colors.length)];
  
  // Add slight rotation and positioning variation
  const rotation = (Math.random() - 0.5) * 10; // -5 to 5 degrees
  const xOffset = 20 + Math.random() * 20;
  const yOffset = 45 + Math.random() * 10;
  
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f8f9fa"/>
      ${noiseLines.join('')}
      <text x="${xOffset}" y="${yOffset}" 
            font-family="monospace" 
            font-size="${fontSize}" 
            fill="${textColor}"
            transform="rotate(${rotation} ${xOffset} ${yOffset})">
        ${text}
      </text>
    </svg>
  `;
  
  // Convert SVG to base64 data URL
  const base64 = Buffer.from(svg).toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
};

// Main captcha generator
const generateCaptcha = () => {
  // Randomly choose between math and text captcha
  const captchaType = Math.random() > 0.5 ? 'math' : 'text';
  
  if (captchaType === 'math') {
    return generateMathCaptcha();
  } else {
    return generateTextCaptcha();
  }
};

// Verify captcha answer
const verifyCaptcha = (captchaId, userAnswer) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    db.get(
      'SELECT * FROM captcha_sessions WHERE id = ? AND expires_at > datetime("now")',
      [captchaId],
      (err, session) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (!session) {
          resolve(false);
          return;
        }
        
        const isCorrect = session.answer.toLowerCase() === userAnswer.toLowerCase().trim();
        
        if (isCorrect) {
          // Mark as verified
          db.run(
            'UPDATE captcha_sessions SET is_verified = 1 WHERE id = ?',
            [captchaId],
            (err) => {
              if (err) {
                reject(err);
              } else {
                resolve(true);
              }
            }
          );
        } else {
          resolve(false);
        }
      }
    );
  });
};

module.exports = {
  generateCaptcha,
  verifyCaptcha
};
