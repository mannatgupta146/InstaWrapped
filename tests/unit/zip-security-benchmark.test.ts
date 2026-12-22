import test from "node:test";
import assert from "node:assert/strict";
import { BlobWriter, TextReader, Uint8ArrayReader, ZipWriter } from "@zip.js/zip.js";
import { parseInstagramZip } from "../../src/lib/parsers/zipParser";
import { POST as postReels } from "../../src/app/api/reels/route";

/**
 * Builds a valid ZIP64 archive Blob containing large STORE-mode (uncompressed)
 * media entries by reusing a single chunk reference, plus real Instagram JSONs.
 */
async function buildSyntheticLargeZipBlob(mediaSizeBytes: number): Promise<Blob> {
  const chunkSize = 16 * 1024 * 1024; // 16 MB reusable zero buffer
  const reusableChunk = new Uint8Array(chunkSize);
  const mediaFileCount = Math.max(1, Math.ceil(mediaSizeBytes / (256 * 1024 * 1024)));
  const perFileBytes = Math.floor(mediaSizeBytes / mediaFileCount);

  const outputChunks: BlobPart[] = [];
  const writable = new WritableStream<Uint8Array>({
    write(chunk) {
      outputChunks.push(new Uint8Array(chunk));
    },
  });

  const writer = new ZipWriter(writable, { zip64: true, level: 0 });

  // Add realistic Instagram JSON activity files
  const followersJson = JSON.stringify([
    { string_list_data: [{ value: "alice", timestamp: 1770000000 }] },
    { string_list_data: [{ value: "bob", timestamp: 1770000100 }] },
  ]);
  const followingJson = JSON.stringify({
    relationships_following: [
      { string_list_data: [{ value: "alice", timestamp: 1770000000 }] },
      { string_list_data: [{ value: "charlie", timestamp: 1770000200 }] },
    ],
  });
  const likesJson = JSON.stringify({
    likes_media_likes: [
      {
        title: "natgeo",
        string_list_data: [{ value: "Liked", timestamp: 1770000300 }],
      },
      {
        title: "mkbhd",
        string_list_data: [{ value: "Liked", timestamp: 1770000400 }],
      },
    ],
  });

  await writer.add("connections/followers_and_following/followers_1.json", new TextReader(followersJson));
  await writer.add("connections/followers_and_following/following.json", new TextReader(followingJson));
  await writer.add("your_instagram_activity/likes/liked_posts.json", new TextReader(likesJson));

  // Add large STORE-mode media files via ReadableStream reusing the single 16 MB buffer
  for (let f = 0; f < mediaFileCount; f++) {
    let remaining = perFileBytes;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (remaining <= 0) {
          controller.close();
          return;
        }
        const take = Math.min(chunkSize, remaining);
        remaining -= take;
        controller.enqueue(take === chunkSize ? reusableChunk : reusableChunk.subarray(0, take));
      },
    });
    await writer.add(`media/posts/2026/video_${f}.mp4`, stream, {
      level: 0,
      zip64: true,
    });
  }

  await writer.close();
  return new Blob(outputChunks, { type: "application/zip" });
}

test("ZIP security: rejects ZIP bomb exceeding per-entry decompressed limit", async () => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  const bigJson = JSON.stringify({
    likes_media_likes: Array.from({ length: 12000 }, (_, i) => ({
      title: `creator_${i}`,
      string_list_data: [{ value: "Liked", timestamp: 1770000000 }],
    })),
  });
  await writer.add("your_instagram_activity/likes/liked_posts.json", new TextReader(bigJson));
  const blob = await writer.close();

  await assert.rejects(
    () =>
      parseInstagramZip(blob, undefined, "2026", {
        limits: { maxEntryDecompressedBytes: 64 * 1024 },
      }),
    /safety limit/i
  );
});

test("ZIP security: rejects archive exceeding total decompressed limit", async () => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  const payload = "x".repeat(40 * 1024);
  await writer.add("a.json", new TextReader(JSON.stringify({ payload })));
  await writer.add("b.json", new TextReader(JSON.stringify({ payload })));
  const blob = await writer.close();

  await assert.rejects(
    () =>
      parseInstagramZip(blob, undefined, "2026", {
        limits: { maxTotalDecompressedBytes: 50 * 1024 },
      }),
    /safety limit/i
  );
});

test("ZIP security: rejects archive exceeding maxEntries", async () => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  for (let i = 0; i < 6; i++) {
    await writer.add(`file_${i}.json`, new TextReader("{}"));
  }
  const blob = await writer.close();

  await assert.rejects(
    () =>
      parseInstagramZip(blob, undefined, "2026", {
        limits: { maxEntries: 5 },
      }),
    /too many files/i
  );
});

test("ZIP security: rejects encrypted ZIP archive gracefully", async () => {
  const writer = new ZipWriter(new BlobWriter("application/zip"), {
    password: "secret",
  });
  await writer.add("secret.json", new TextReader('{"hello":"world"}'));
  const blob = await writer.close();

  await assert.rejects(
    () => parseInstagramZip(blob, undefined, "2026"),
    /encrypted|password-protected/i
  );
});

test("ZIP security: rejects malformed/corrupt ZIP archive gracefully", async () => {
  const corrupt = new Blob([new Uint8ArrayReader(new Uint8Array([1, 2, 3, 4, 5, 6])) ? new Uint8Array([1, 2, 3, 4, 5, 6]) : new Uint8Array()], {
    type: "application/zip",
  });
  await assert.rejects(() => parseInstagramZip(corrupt, undefined, "2026"));
});

test("ZIP cancellation: AbortSignal stops parsing with AbortError", async () => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  await writer.add("a.json", new TextReader("{}"));
  const blob = await writer.close();

  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    () => parseInstagramZip(blob, undefined, "2026", { signal: controller.signal }),
    (err: unknown) => err instanceof DOMException && err.name === "AbortError"
  );
});

test("API security: /api/reels enforces payload size, Zod schema, and rate limit", async () => {
  const uniqueIp = `198.51.100.${Math.floor(Math.random() * 200) + 10}`;

  // 1. Oversized payload (> 256 KB) -> 413
  const hugeRes = await postReels(
    new Request("http://localhost:3000/api/reels", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": uniqueIp },
      body: JSON.stringify({ padding: "a".repeat(270 * 1024) }),
    })
  );
  assert.equal(hugeRes.status, 413);

  // 2. Invalid Zod payload -> 400
  const badRes = await postReels(
    new Request("http://localhost:3000/api/reels", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": uniqueIp },
      body: JSON.stringify({ designId: "invalid-theme", report: { followersCount: -5 } }),
    })
  );
  assert.equal(badRes.status, 400);

  // 3. Duplicate username prevention -> second publish returns 409
  const dupUser = `dup_user_${Date.now()}`;
  const validPayload = {
    designId: "abyss",
    report: {
      username: dupUser,
      followersCount: 100,
      likesCount: 200,
      persona: { title: "The Night Owl", description: "Active late." },
    },
  };
  const firstRes = await postReels(
    new Request("http://localhost:3000/api/reels", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200) + 10}`,
      },
      body: JSON.stringify(validPayload),
    })
  );
  assert.equal(firstRes.status, 201);

  const secondRes = await postReels(
    new Request("http://localhost:3000/api/reels", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200) + 10}`,
      },
      body: JSON.stringify({
        ...validPayload,
        report: { ...validPayload.report, username: `@${dupUser.toUpperCase()}` },
      }),
    })
  );
  assert.equal(secondRes.status, 409);

  // 4. Rate limit after 5 requests (the two above counted toward the IP window; 4 more -> 6th returns 429)
  let hit429 = false;
  for (let i = 0; i < 6; i++) {
    const r = await postReels(
      new Request("http://localhost:3000/api/reels", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": uniqueIp },
        body: JSON.stringify({ designId: "abyss", report: {} }),
      })
    );
    if (r.status === 429) {
      hit429 = true;
      break;
    }
  }
  assert.equal(hit429, true);
});

test("Year filter: 2025 vs 2026 vs all-time produces distinct accurate counts", async () => {
  const ts2025 = Math.floor(new Date("2025-06-15T12:00:00Z").getTime() / 1000);
  const ts2026 = Math.floor(new Date("2026-06-15T12:00:00Z").getTime() / 1000);

  const writer = new ZipWriter(new BlobWriter("application/zip"));
  await writer.add(
    "your_instagram_activity/likes/liked_posts.json",
    new TextReader(
      JSON.stringify({
        likes_media_likes: [
          { title: "a", string_list_data: [{ value: "Liked", timestamp: ts2025 }] },
          { title: "b", string_list_data: [{ value: "Liked", timestamp: ts2025 }] },
          { title: "c", string_list_data: [{ value: "Liked", timestamp: ts2026 }] },
          { title: "d", string_list_data: [{ value: "Liked" }] }, // no timestamp
        ],
      })
    )
  );
  await writer.add(
    "your_instagram_activity/story_interactions/story_likes.json",
    new TextReader(
      JSON.stringify({
        story_activities_story_likes: [
          { title: "x", string_list_data: [{ timestamp: ts2025 }] },
          { title: "y", string_list_data: [{ timestamp: ts2026 }] },
          { title: "z", string_list_data: [{ timestamp: ts2026 }] },
        ],
      })
    )
  );
  const blob = await writer.close();

  const r2025 = await parseInstagramZip(blob, undefined, "2025");
  const r2026 = await parseInstagramZip(blob, undefined, "2026");
  const rAll = await parseInstagramZip(blob, undefined, "all");

  assert.equal(r2025.likesCount, 2);
  assert.equal(r2025.storyInteractionsCount, 1);
  assert.equal(r2026.likesCount, 1);
  assert.equal(r2026.storyInteractionsCount, 2);
  assert.equal(rAll.likesCount, 4);
  assert.equal(rAll.storyInteractionsCount, 3);
});

for (const sizeMb of [500, 1024, 3072]) {
  test(`Large ZIP benchmark (${sizeMb} MB synthetic ZIP64): skips media & extracts accurate stats`, async () => {
    const tBuild0 = performance.now();
    const blob = await buildSyntheticLargeZipBlob(sizeMb * 1024 * 1024);
    const buildMs = Math.round(performance.now() - tBuild0);

    const tParse0 = performance.now();
    const report = await parseInstagramZip(blob, undefined, "2026");
    const parseMs = Math.round(performance.now() - tParse0);
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));

    console.log(
      `[Benchmark ${sizeMb} MB] actualBlob=${Math.round(blob.size / (1024 * 1024))} MB, build=${buildMs}ms, parse=${parseMs}ms, rss=${memMb} MB, skippedMedia=${report.mediaSkipped}`
    );

    assert.equal(report.followersCount, 2);
    assert.equal(report.followingCount, 2);
    assert.equal(report.mutualsCount, 1);
    assert.equal(report.likesCount, 2);
    assert.equal(report.filesParsed, 3);
    assert.ok(report.mediaSkipped >= 1);
  });
}
