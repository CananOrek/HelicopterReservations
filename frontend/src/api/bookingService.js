import api from "./client";

export const bookingService = {
  getAll: async () => {
    const response = await api.get("/booking");
    return response.data;
  },

  getMyBookings: async () => {
    const response = await api.get("/booking/my-bookings");
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/booking", data);
    return response.data;
  },

  cancel: async (id) => {
    const response = await api.patch(`/booking/${id}/cancel`);
    return response.data;
  },
};