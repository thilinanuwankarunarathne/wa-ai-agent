export interface ProductItem {
    id: string;
    name: string;
    price: number;
    stock: number;
    deliveryInfo?: string;
}

export interface AgentReplyPayload {
    replyText: string;
    order?: {
        itemName: string;
        quantity: number;
        address: string;
    };
}