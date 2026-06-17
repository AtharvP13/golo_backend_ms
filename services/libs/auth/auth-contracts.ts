export interface AuthContracts { validateToken?(token: string): Promise<any>; getCurrentUser?(req: any): Promise<any>; }
