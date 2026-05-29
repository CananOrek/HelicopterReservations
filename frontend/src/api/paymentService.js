import api from "./client";

export const paymentService = {
  create: async (data) => {
    const response = await api.post("/payment", data);
    return response.data;
  },
};