import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fetchRandomCatUrl, parseCataasResponse, parseTheCatApiResponse } from "./index";

describe("parseTheCatApiResponse", () => {
    test("extracts url from valid array", () => {
        const input = [{ url: "https://cdn.example.com/cat.jpg" }];
        assert.equal(parseTheCatApiResponse(input), "https://cdn.example.com/cat.jpg");
    });

    test("returns null for empty array or invalid objects", () => {
        assert.equal(parseTheCatApiResponse([]), null);
        assert.equal(parseTheCatApiResponse(null), null);
        assert.equal(parseTheCatApiResponse([{}]), null);
        assert.equal(parseTheCatApiResponse([{ url: "" }]), null);
    });
});

describe("parseCataasResponse", () => {
    test("extracts full url from cataas object", () => {
        const input = { url: "https://cataas.com/cat/123" };
        assert.equal(parseCataasResponse(input), "https://cataas.com/cat/123");
    });

    test("prepends host if relative url", () => {
        const input = { url: "/cat/123" };
        assert.equal(parseCataasResponse(input), "https://cataas.com/cat/123");
    });

    test("constructs url from id if url missing", () => {
        const input = { id: "abc" };
        assert.equal(parseCataasResponse(input), "https://cataas.com/cat/abc");
    });

    test("returns null for invalid inputs", () => {
        assert.equal(parseCataasResponse(null), null);
        assert.equal(parseCataasResponse({}), null);
    });
});

describe("fetchRandomCatUrl", () => {
    test("fetches a valid URL from live APIs", async () => {
        const url = await fetchRandomCatUrl();
        assert.equal(typeof url, "string");
        assert.ok(url?.startsWith("http"));
    });
});
