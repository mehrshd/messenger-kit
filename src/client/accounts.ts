interface AccountsClient {
    request(
        path: string,
        options?: {
            method?: string;
            body?: unknown;
            headers?: Record<string, string>;
        }
    ): Promise<unknown>;
}

const createAccountsApi = (client: AccountsClient) => {
    return {

        list() {
            return client.request("/accounts");
        },


        switch(userId: number) {
            return client.request("/accounts/switch", {
                method: "POST",
                body: { userId }
            });
        },


        logout(userId: number) {
            return client.request("/accounts/logout", {
                method: "POST",
                body: { userId }
            });
        }
    };
};

export { createAccountsApi };