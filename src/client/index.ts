import {
    createClient,
    type MessengerClientConfig
} from "./client.ts";

import { createAuthApi } from "./auth.ts";
import { createChatApi } from "./chat.ts";
import { createAccountsApi } from "./accounts.ts";

export function createMessengerClient(
    config: MessengerClientConfig
) {
    const client = createClient(config);

    return {
        auth: createAuthApi(client),
        chat: createChatApi(client),
        accounts: createAccountsApi(client)
    };
}

export {
    MessengerApiError
} from "./client.ts";

export type {
    MessengerClientConfig,
    RequestConfig,
    ApiErrorResponse
} from "./client.ts";

export type {
    CreateConversationData,
    SendMessageData,
    EditMessageData,
    GetMessagesOptions
} from "./chat.ts";