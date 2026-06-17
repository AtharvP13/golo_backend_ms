const fs = require('fs');
let c = fs.readFileSync('services/ads-service/src/ads/ads.service.ts', 'utf8');
c = c.replace(/private readonly auditLogsService: AuditLogsService,/g, '@Optional() @Inject("AuditLogsService") private readonly auditLogsService: any,');
if(!c.includes('Inject } from')) {
    c = c.replace(/import \{ Injectable, NotFoundException, Logger, Optional, HttpException, HttpStatus \} from '@nestjs\/common';/g, 'import { Injectable, NotFoundException, Logger, Optional, HttpException, HttpStatus, Inject } from "@nestjs/common";');
}
fs.writeFileSync('services/ads-service/src/ads/ads.service.ts', c);
