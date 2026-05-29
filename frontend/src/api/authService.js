import api from "./client";

export const authService = {
    login: async (email, password) => {
        const response = await api.post("/auth/login", {
            email,
            password
        });

        return response.data;
    },

    register: async (fullName, email, phone, password) => {
        const response = await api.post("/auth/register", {
            fullName,
            email,
            phone,
            password
        });

        return response.data;
    }
};