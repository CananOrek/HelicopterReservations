import api from "./client";

export const locationService = {
  getAll: async () => {
    const response = await api.get("/location");
    return response.data;
  },
};