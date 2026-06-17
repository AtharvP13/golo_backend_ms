import { Injectable } from "@nestjs/common";
@Injectable()
export class KafkaService { async send(topic: string, payload: any) { return { success: true }; } async emit(topic: string, payload: any) { return; } }
