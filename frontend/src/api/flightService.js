import api from "./client";

export const flightService = {
  getAll: async () => {
    const response = await api.get("/flight");
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/flight/${id}`);
    return response.data;
  },
};