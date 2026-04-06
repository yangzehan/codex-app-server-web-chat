import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { JsonRpcClient } from "./jsonrpc-client";

const createClientPair = () => {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const client = new JsonRpcClient({ stdin, stdout });
  return { client, stdin, stdout };
};

describe("JsonRpcClient", () => {
  it("matches a response to its request id", async () => {
    const { client, stdin, stdout } = createClientPair();
    const requestPromise = client.request<{ success: true }>("foo", { sample: true });

    const requestChunk = await new Promise<Buffer>((resolve) => {
      stdin.once("data", resolve);
    });
    const { id } = JSON.parse(requestChunk.toString("utf8"));

    stdout.write(
      JSON.stringify({ jsonrpc: "2.0", id, result: { success: true } }) + "\n"
    );

    await expect(requestPromise).resolves.toEqual({ success: true });
  });

  it("emits notifications through registered listeners", async () => {
    const { client, stdout } = createClientPair();
    const notification = { jsonrpc: "2.0", method: "thread/started", params: { threadId: "thr" } };
    const promise = new Promise((resolve) => {
      client.onNotification((message) => resolve(message));
    });

    stdout.write(JSON.stringify(notification) + "\n");

    await expect(promise).resolves.toEqual(notification);
  });

  it("routes server requests to listeners", async () => {
    const { client, stdout } = createClientPair();
    const serverRequest = {
      jsonrpc: "2.0",
      id: 42,
      method: "thread/unsubscribe",
      params: { threadId: "thr" }
    };
    const seen = new Promise((resolve) => {
      client.onServerRequest((message) => resolve(message));
    });

    stdout.write(JSON.stringify(serverRequest) + "\n");

    await expect(seen).resolves.toEqual(serverRequest);
  });

  it("rejects a request when an error response arrives", async () => {
    const { client, stdin, stdout } = createClientPair();
    const requestPromise = client.request("foo", null);
    const requestChunk = await new Promise<Buffer>((resolve) => {
      stdin.once("data", resolve);
    });
    const { id } = JSON.parse(requestChunk.toString("utf8"));

    stdout.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: 13, message: "boom" }
      }) + "\n"
    );

    await expect(requestPromise).rejects.toThrow("boom");
  });
});
