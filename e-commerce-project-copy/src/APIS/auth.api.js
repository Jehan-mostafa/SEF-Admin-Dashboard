import api from "./axios";

export const login = (payload)=>api.post('/auto/login',payload);
export const logout = ()=>api.post('/auto/logout');
export const getme = ()=>api.get('/auto/me');



