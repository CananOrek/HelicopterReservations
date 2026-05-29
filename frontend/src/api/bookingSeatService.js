import api from "./client";

export const bookingSeatService = {
  getAvailableSeats: async (flightId) => {
    const response = await api.get(`/bookingseat/flight/${flightId}/available`);
    return response.data;
  },
};