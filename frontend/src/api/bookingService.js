import api from "./client";

export const bookingService = {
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