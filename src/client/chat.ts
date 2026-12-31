
import { createClient } from "./client.ts";

type Client = ReturnType<typeof createClient>;

export interface GetMessagesOptions {
    limit?: number;
    before?: string;
}

export interface SendMessageData {
    body: string;
    replyTo?: string | null;
}

export interface EditMessageData {
    body: string;
}

export interface CreateConversationData {
    targetUserId: number;
}

export function createChatApi(client: Client) {
    return {
        createConversation(data: CreateConversationData) {
            return client.request("/conversations", {
                method: "POST",
                body: data
            });
        },

        getConversations() {
            return client.request("/conversations");
        },

        sendMessage(
            conversationId: number,
            data: SendMessageData
        ) {
            return client.request(
                `/conversations/${encodeURIComponent(conversationId)}/messages`,
                {
                    method: "POST",
                    body: data
                }
            );
        },

        getMessages(
            conversationId: number,
            options: GetMessagesOptions = {}
        ) {
            const query = new URLSearchParams();

            if (options.limit !== undefined) {
                query.set("limit", String(options.limit));
            }

            if (options.before !== undefined) {
                query.set("before", options.before);
            }

            const queryString = query.toString();

            return client.request(
                `/conversations/${encodeURIComponent(conversationId)}/messages${queryString ? `?${queryString}` : ""}`
            );
        },

        editMessage(
            conversationId: number,
            messageId: string,
            data: EditMessageData
        ) {
            return client.request(
                `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
                {
                    method: "PATCH",
                    body: data
                }
            );
        },

        deleteMessage(
            conversationId: number,
            messageId: string
        ) {
            return client.request(
                `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
                {
                    method: "DELETE"
                }
            );
        }
    };
}