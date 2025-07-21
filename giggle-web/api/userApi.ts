import api from './api';

export const userApi = {
  searchUsers: async (q: string, skip = 0, take = 20) => {
    const response = await api.get(`/users/search?q=${encodeURIComponent(q)}&skip=${skip}&take=${take}`);
    return response.data;
  },
};
