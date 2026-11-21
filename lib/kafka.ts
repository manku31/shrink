import "server-only";
import { Kafka, type Producer } from "kafkajs";

export type ClickEvent = {
  eventId: string;
  linkId: string;
  at: string;
};

const g = globalThis as unknown as { kafkaProducer?: Promise<Producer> };

// Producer singleton
function getProducer(): Promise<Producer> {
  if (!g.kafkaProducer) {
    const kafka = new Kafka({
      clientId: "shrink-web",
      brokers: process.env.KAFKA_BROKERS!.split(","),
      connectionTimeout: 3000,
      requestTimeout: 3000,
      retry: { retries: 1 }, // fail fast: the redirect must never wait on Kafka
    });

    const producer = kafka.producer({ allowAutoTopicCreation: false });
    g.kafkaProducer = producer.connect().then(() => producer);
    g.kafkaProducer.catch((err) => {
      console.error("Failed to connect to Kafka:", err);
      g.kafkaProducer = undefined;
    });
  }
  return g.kafkaProducer;
}

// publish click event to kafka
export async function publishClick(event: ClickEvent): Promise<boolean> {
  try {
    const producer = await getProducer();
    await producer.send({
      topic: "link.clicks",
      messages: [{ key: event.linkId, value: JSON.stringify(event) }],
    });
    return true;
  } catch (err) {
    console.error("Failed to publish click event to Kafka:", err);
    return false;
  }
}
