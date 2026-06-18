const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'services');

const patchContent = `
  private initializeKafkaClient() {
    const enabled = this.configService.get<string>('ENABLE_KAFKA') === 'true';
    if (!enabled) {
      this.logger.log('Kafka is disabled via ENABLE_KAFKA=false');
      this.kafkaClient = null;
      return;
    }
    
    const brokersString = this.configService.get<string>('KAFKA_BROKERS') || 'localhost:9092';
    const brokers = brokersString.split(',').map(b => b.trim());
    const clientId = this.configService.get<string>('KAFKA_CLIENT_ID') || 'golo-backend';
    const groupId = this.configService.get<string>('KAFKA_GROUP_ID') || 'golo-consumer-group';

    if (!brokers || brokers.length === 0) {
      this.logger.error('Kafka is enabled but no brokers configured');
      this.kafkaClient = null;
      return;
    }
    const options: any = {
      client: {
        clientId: clientId,
        brokers: brokers,
        retry: { initialRetryTime: 300, retries: 8, maxRetryTime: 30000 },
        connectionTimeout: 5000,
        authenticationTimeout: 5000,
      },
      consumer: {
        groupId: groupId,
        allowAutoTopicCreation: true,
        sessionTimeout: 30000,
        rebalanceTimeout: 60000,
      },
      producer: {
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
      },
    };

    const saslUser = this.configService.get<string>('KAFKA_SASL_USERNAME');
    const saslPass = this.configService.get<string>('KAFKA_SASL_PASSWORD');
    if (saslUser && saslPass) {
      options.client.sasl = {
        mechanism: 'plain',
        username: saslUser,
        password: saslPass,
      };
      options.client.ssl = false;
    }
    this.kafkaClient = new ClientKafka(options);
  }
`;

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
      
      const startRegex = /private\s+initializeKafkaClient\(\)\s*\{/;
      const endMarker = '  }';
      
      const startMatch = startRegex.exec(content);
      if (startMatch) {
        const startIndex = startMatch.index;
        // Find the matching closing brace
        let openBraces = 0;
        let endIndex = -1;
        for (let i = startIndex; i < content.length; i++) {
          if (content[i] === '{') openBraces++;
          if (content[i] === '}') {
            openBraces--;
            if (openBraces === 0) {
              endIndex = i + 1;
              break;
            }
          }
        }
        
        if (endIndex !== -1) {
          content = content.substring(0, startIndex) + patchContent.trim() + content.substring(endIndex);
          fs.writeFileSync(fullPath, content);
          console.log(`Patched ${fullPath}`);
        }
      }
    }
  }
}

findAndPatch(servicesDir);
