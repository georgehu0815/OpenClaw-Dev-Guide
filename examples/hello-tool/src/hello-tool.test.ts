import { describe, expect, it } from "vitest";
import { createHelloTool } from "./hello-tool.js";

describe("hello_world tool", () => {
  it("greets by name", async () => {
    const tool = createHelloTool();
    const result = await tool.execute("call-1", { name: "Alice" });

    expect(result.content).toHaveLength(1);
    expect(result.content[0]?.type).toBe("text");
    expect(result.content[0]?.text).toBe("Hello, Alice!");
    expect(result.details.greeting).toBe("Hello, Alice!");
  });

  it("trims whitespace from name", async () => {
    const tool = createHelloTool();
    const result = await tool.execute("call-2", { name: "  Bob  " });

    expect(result.content[0]?.text).toBe("Hello, Bob!");
  });

  it("throws on empty name", async () => {
    const tool = createHelloTool();
    await expect(tool.execute("call-3", { name: "" })).rejects.toThrow(
      "name must be a non-empty string",
    );
  });

  it("exposes expected tool metadata", () => {
    const tool = createHelloTool();

    expect(tool.name).toBe("hello_world");
    expect(tool.label).toBe("Hello World");
    expect(typeof tool.description).toBe("string");
    expect(tool.parameters).toBeDefined();
  });
});
