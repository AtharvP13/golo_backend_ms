export interface CurrentUser { id: string; role: string; email?: string; name?: string; }
export interface SharedCurrentUser { id: string; role: string; email?: string; name?: string; }
export const CurrentUser = () => () => {};
