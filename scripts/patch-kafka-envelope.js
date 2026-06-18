const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'services');

function findAndPatch(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== 'dist') {
        findAndPatch(fullPath);
      }
    } else if (file === 'kafka.service.ts') {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const fixEnvelopeCode = `
      let envelope: EventEnvelope<any>;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        // Merge correlationId if missing
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      await this.kafkaClient.emit(topic, { value: envelope, headers }).toPromise();
`;

      // We need to replace the body of emit and send methods
      const emitRegex = /async emit<T extends string>\(topic: T, payload: any, correlationId\?: string\): Promise<void> \{\s*if \(!this\.kafkaClient\) return;\s*try \{([\s\S]*?)await this\.kafkaClient\.emit\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/m;
      if (emitRegex.test(content)) {
        content = content.replace(emitRegex, "async emit<T extends string>(topic: T, payload: any, correlationId?: string): Promise<void> {\n    if (!this.kafkaClient) return;\n    try {" + fixEnvelopeCode);
        fs.writeFileSync(fullPath, content);
        console.log(`Patched emit in ${fullPath}`);
      }

      const sendRegex = /async send<T extends string>\(topic: T, payload: any, correlationId\?: string\): Promise<any> \{\s*if \(!this\.kafkaClient\) return null;\s*try \{([\s\S]*?)return await this\.kafkaClient\.send\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/m;
      
      const fixSendCode = `
      let envelope: EventEnvelope<any>;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      return await this.kafkaClient.send(topic, { value: envelope, headers }).toPromise();
`;

      if (sendRegex.test(content)) {
         content = content.replace(sendRegex, "async send<T extends string>(topic: T, payload: any, correlationId?: string): Promise<any> {\n    if (!this.kafkaClient) return null;\n    try {" + fixSendCode);
         fs.writeFileSync(fullPath, content);
         console.log(`Patched send in ${fullPath}`);
      }

    }
  }
}

findAndPatch(servicesDir);

// Auth service kafka patch
const authKafka = path.join(servicesDir, 'auth-service', 'src', 'kafka.service.ts');
if (fs.existsSync(authKafka)) {
  let content = fs.readFileSync(authKafka, 'utf8');
  const fixEnvelopeCode = `
      let envelope: any;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      await this.kafkaClient.emit(topic, { value: envelope, headers }).toPromise();
`;
  const emitRegex = /async emit<T extends string>\(topic: T, payload: any, correlationId\?: string\): Promise<void> \{\s*if \(!this\.kafkaClient\) return;\s*try \{([\s\S]*?)await this\.kafkaClient\.emit\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/m;
  if (emitRegex.test(content)) {
    content = content.replace(emitRegex, "async emit<T extends string>(topic: T, payload: any, correlationId?: string): Promise<void> {\n    if (!this.kafkaClient) return;\n    try {" + fixEnvelopeCode);
  }
  const fixSendCode = `
      let envelope: any;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      return await this.kafkaClient.send(topic, { value: envelope, headers }).toPromise();
`;
  const sendRegex = /async send<T extends string>\(topic: T, payload: any, correlationId\?: string\): Promise<any> \{\s*if \(!this\.kafkaClient\) return null;\s*try \{([\s\S]*?)return await this\.kafkaClient\.send\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/m;
  if (sendRegex.test(content)) {
     content = content.replace(sendRegex, "async send<T extends string>(topic: T, payload: any, correlationId?: string): Promise<any> {\n    if (!this.kafkaClient) return null;\n    try {" + fixSendCode);
  }
  fs.writeFileSync(authKafka, content);
  console.log('Patched auth kafka service');
}

