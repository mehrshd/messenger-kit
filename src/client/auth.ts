
import { createClient } from "./client.ts";

type Client = ReturnType<typeof createClient>;

export function createAuthApi(client: Client) {
    return {
        register(data: unknown) {
            return client.request("/register", {
                method: "POST",
                body: data
            });
        },

        login(data: unknown) {
            return client.request("/login", {
                method: "POST",
                body: data
            });
        },

        verifyLogin(data: unknown) {
            return client.request("/verifyCode/login", {
                method: "POST",
                body: data
            });
        },

        verifyRegister(data: unknown) {
            return client.request("/verifyCode/register", {
                method: "POST",
                body: data
            });
        },

        getProfile() {
            return client.request("/profile");
        },

        updateTwoFactor(data: unknown) {
            return client.request("/two-factor", {
                method: "PATCH",
                body: data
            });
        },

        updatePassword(data: unknown) {
            return client.request("/updatepassword", {
                method: "POST",
                body: data
            });
        },

        forgotPassword(data: unknown) {
            return client.request("/forgotPassword/sendemail", {
                method: "POST",
                body: data
            });
        },

        sendRecoveryCode() {
            return client.request("/forgotPassword/sendcode", {
                method: "POST"
            });
        },

        verifyRecoveryCode(data: unknown) {
            return client.request("/verifyCode/forgotpassword", {
                method: "POST",
                body: data
            });
        },

        resetPassword(data: unknown) {
            return client.request("/forgotPassword/sendnewpassword", {
                method: "POST",
                body: data
            });
        },

        updateEmail(data: unknown) {
            return client.request("/update_email", {
                method: "POST",
                body: data
            });
        },

        verifyUpdateEmail(data: unknown) {
            return client.request("/verifyCode/update_email", {
                method: "POST",
                body: data
            });
        },

        updateProfile(data: FormData) {
            return client.request("/updateProfile", {
                method: "PATCH",
                body: data
            });
        },

        deleteAccount() {
            return client.request("/delete_account", {
                method: "DELETE"
            });
        },
        getUsers(){
            return client.request("/users")
        }
    };
}
