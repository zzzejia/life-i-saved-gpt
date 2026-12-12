import { readFiles, parseText } from "./parser.js";
import { sample } from "./data.js";
self.onmessage = async ({ data }) => {
  try {
    const rows = data
      ? await readFiles(data)
      : parseText(JSON.stringify(sample()));
    self.postMessage({ rows });
  } catch (e) {
    self.postMessage({ error: e.message === "size" ? "size" : "format" });
  }
};
