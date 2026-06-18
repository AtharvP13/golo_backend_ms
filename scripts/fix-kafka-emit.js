/**
 * Fix: NestJS ClientKafka.emit(topic, data) — data IS the Kafka message value.
 * Wrapping in { value: envelope, headers } makes the consumer @Payload() receive
 * { value: {...}, headers: {...} } instead of the actual envelope.
 *
 * Fix: emit(topic, envelope) — pass envelope directly.
 * Headers are not needed for fire-and-forget events; correlationId is in the envelope body.
 */

const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'services');
let fixed = 0;

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Fix emit: { value: envelope, headers } -> envelope
  const emitBefore = /await this\.kafkaClient\.emit\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/g;
  const emitAfter = `await this.kafkaClient.emit(topic, envelope).toPromise();`;
  if (emitBefore.test(content)) {
    content = content.replace(emitBefore, emitAfter);
    changed = true;
  }

  // Fix send: { value: envelope, headers } -> envelope
  const sendBefore = /return await this\.kafkaClient\.send\(topic, \{ value: envelope, headers \}\)\.toPromise\(\);/g;
  const sendAfter = `return await this.kafkaClient.send(topic, envelope).toPromise();`;
  if (sendBefore.test(content)) {
    content = content.replace(sendBefore, sendAfter);
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Fixed: ${filePath}`);
    fixed++;
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      walk(full);
    } else if (entry === 'kafka.service.ts') {
      fixFile(full);
    }
  }
}

walk(servicesDir);
console.log(`\nDone. Fixed ${fixed} file(s).`);
